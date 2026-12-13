// Stress test for Level 1's hints (a developer check, not part of the game).
//
// Builds many messy layouts the way a player could reach them, with the game's history and the
// recorded way each move went (game.paths), asks planHint for a way to a solve from each, then
// plays every plan back, every step checked, and checks it ends solved. Hints must always lead
// to a solve (spec: docs/puzzles/level-01-free-the-arrow.md, "Hints").
//
//   npm run check:hints -- [cases] [timeLimitMs] [mode] [seed]
//   (or: node tools/checkArrowEscapeHints.mjs [cases] [timeLimitMs] [mode] [seed])
//
// - cases: how many layouts (default 200)
// - timeLimitMs: the planner's time limit per hint (default 2500, as in the game)
// - mode: "random" = a saved layout plus 3–8 random drags (some too small to count as moves);
//         "mid" = stopped partway through one or two of the saved "turn together" drags
// - seed: makes the run repeatable (default 11)
//
// Prints one line per slow or failed case, then a summary. Exit code 1 if any case failed.

import { readFileSync } from 'node:fs'
import { rules, copyLayout, lerpPose } from '../src/puzzles/arrowEscape/arrowEscapeLogic.js'
import { dragTile, simplifyPath } from '../src/puzzles/arrowEscape/arrowEscapeDrag.js'
import { planHint } from '../src/puzzles/arrowEscape/arrowEscapeHints.js'
import { createRng } from '../src/puzzles/arrowEscape/arrowEscapePlanner.js'
import { TILES, MOVE_MIN_MM, MOVE_MIN_DEG } from '../src/puzzles/arrowEscape/arrowEscapeConfig.js'

const solution = JSON.parse(readFileSync(new URL('../src/puzzles/arrowEscape/solution.json', import.meta.url), 'utf8'))
const CASES = +(process.argv[2] ?? 200)
const LIMIT = +(process.argv[3] ?? 2500)
const MODE = process.argv[4] ?? 'random'
const rng = createRng(+(process.argv[5] ?? 11))
const tileIndex = (id) => TILES.findIndex((t) => t.id === id)

// One finger drag of tile i towards `target`, as the game does it: the pose it ends at and the
// recorded path (simplified, as useTileInput.js stores it).
function drag(L, i, target) {
  const r = dragTile(rules, L, i, target)
  return { pose: r.pose, path: { tile: i, poses: simplifyPath(rules, L, i, L[i], r.trail) } }
}

// Partway (fraction f) along saved drag k, from layout L.
function partway(L, k, f) {
  const d = solution.drags[k]
  const i = tileIndex(d.tile)
  const poses = [L[i], ...d.poses]
  const seg = []
  let total = 0
  for (let s = 1; s < poses.length; s++) {
    const len = Math.hypot(poses[s][0] - poses[s - 1][0], poses[s][1] - poses[s - 1][1]) + Math.abs(poses[s][2] - poses[s - 1][2]) * 0.6
    seg.push(len)
    total += len
  }
  let t = f * total
  for (let s = 1; s < poses.length; s++) {
    if (t <= seg[s - 1] || s === poses.length - 1) {
      const q = lerpPose(poses[s - 1], poses[s], seg[s - 1] ? Math.min(1, t / seg[s - 1]) : 1)
      const r = drag(L, i, q)
      const out = copyLayout(L)
      out[i] = r.pose
      return { layout: out, path: r.path }
    }
    t -= seg[s - 1]
  }
}

const counts = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > MOVE_MIN_MM || Math.abs(a[2] - b[2]) > MOVE_MIN_DEG

let ok = 0
let failed = 0
const times = []
const byVia = {}
for (let c = 0; c < CASES; c++) {
  // The game's history (the layout before each counted move) and paths (the way each move went).
  const history = []
  const paths = []
  const saved = (j) => {
    history.push(copyLayout(solution.layouts[j]))
    paths.push({ tile: tileIndex(solution.drags[j].tile), poses: solution.drags[j].poses.map((p) => p.slice()) })
  }
  let L
  let label
  if (MODE === 'mid') {
    const k = 1 + Math.floor(rng() * 11)
    for (let j = 0; j < k; j++) saved(j)
    let r = partway(copyLayout(solution.layouts[k]), k, 0.2 + rng() * 0.6)
    history.push(copyLayout(solution.layouts[k]))
    paths.push(r.path)
    L = r.layout
    if (rng() < 0.7 && k + 1 < solution.drags.length) {
      const before = copyLayout(L)
      r = partway(L, k + 1, 0.2 + rng() * 0.6)
      history.push(before)
      paths.push(r.path)
      L = r.layout
    }
    label = `partway through saved drag ${k + 1}`
  } else {
    const k = Math.floor(rng() * solution.drags.length)
    for (let j = 0; j < k; j++) saved(j)
    L = copyLayout(solution.layouts[k])
    const n = 3 + Math.floor(rng() * 6)
    for (let m = 0; m < n; m++) {
      const i = Math.floor(rng() * TILES.length)
      const p = L[i]
      const before = copyLayout(L)
      const r = drag(L, i, [p[0] + (rng() - 0.5) * 70, p[1] + (rng() - 0.5) * 70, p[2] + (rng() - 0.5) * 180])
      L[i] = r.pose
      if (counts(before[i], L[i])) {
        history.push(before)
        paths.push(r.path)
      }
    }
    label = `saved layout ${k} + ${n} random drags`
  }

  const t0 = Date.now()
  const plan = planHint(rules, L, solution, { history, paths, timeLimitMs: LIMIT })
  const ms = Date.now() - t0
  times.push(ms)
  if (!plan) {
    failed++
    console.log(`case ${c} (${label}): NO PLAN after ${ms} ms`)
    continue
  }
  let cur = copyLayout(L)
  let valid = true
  for (const d of plan.drags) {
    if (!rules.pathValid(cur, d.tile, d.poses)) {
      valid = false
      break
    }
    cur = copyLayout(cur)
    cur[d.tile] = d.poses.at(-1).slice()
  }
  if (!valid || !rules.isSolved(cur)) {
    failed++
    console.log(`case ${c} (${label}): BAD PLAN via ${plan.via}`)
    continue
  }
  ok++
  byVia[plan.via] = (byVia[plan.via] ?? 0) + 1
  if (ms > 500) console.log(`case ${c} (${label}): via ${plan.via}, ${plan.drags.length} drags, ${ms} ms`)
}
times.sort((a, b) => a - b)
console.log(
  `\n[${MODE}] ${ok}/${CASES} solved, ${failed} failed. Via ${JSON.stringify(byVia)}. ` +
    `Time: median ${times[Math.floor(times.length / 2)]} ms, 90% ${times[Math.floor(times.length * 0.9)]} ms, max ${times.at(-1)} ms`,
)
process.exitCode = failed ? 1 : 0
