#!/usr/bin/env node
// Offline solver for Level 1 "Free the Arrow". It is not shipped in the game.
//
//   npm run solve                         solve at the game's sizes, write solution.json
//   npm run solve -- --check-only         solve, but don't write anything
//   npm run solve -- --tray 100 --gap 0.2 --radius 2.0 --check-only
//
// It finds routes to both endings the real puzzle allows:
//   - the video's ending: orange, orange, arrow, orange, all upright (40_FINAL_LAYOUT)
//   - "orange on top": the base orange lies flat across the top, above the upright arrow
// Each route is a list of single-tile drags, every step checked by the game's own rules.
//
// How a route is built (spec: docs/puzzles/level-01-free-the-arrow.md, "The solver"):
//   1. The video's waypoints: start → base orange to the bottom-right corner → pinwheel →
//      final layout (or "orange on top") → arrow out through the slot.
//   2. One tile moving: RRT-Connect for that tile, the others held still.
//   3. Two tiles moving together (pinwheel, then arrow + base orange): plan both jointly, then
//      split the joint path into alternating single-tile drags, each going as far as it can.
//   4. Shorten: merge drags of the same tile wherever the drags in between still work.
// solution.json follows the video's route (hints teach that one). Target = the shortest route
// found, whichever ending it reaches.

import { writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve } from 'node:path'
import { createRules, copyLayout, stepCount, lerpPose } from '../src/puzzles/arrowEscape/arrowEscapeLogic.js'
import { createRng, createSpace, rrtConnect, shortcut, densify, reachPose as reach } from '../src/puzzles/arrowEscape/arrowEscapePlanner.js'
import { TILES, TRAY, ARROW, GAP, CORNER_RADIUS } from '../src/puzzles/arrowEscape/arrowEscapeConfig.js'

const O1 = 1
const O2 = 2
const O3 = 3
const LEN = TILES[O1].length
const WID = TILES[O1].width
const ID = TILES.map((t) => t.id)

export let VERBOSE = false
export function setVerbose(v) {
  VERBOSE = v
}
const log = (...a) => VERBOSE && console.error(...a)

// ---------------------------------------------------------------------------------------------
// Waypoints (from the video frames)

export function buildWaypoints(rules) {
  const S = rules.traySize
  const g = rules.gap
  const floorY = S - g - LEN / 2 // an upright tile standing on the floor
  const slotX = (TRAY.slot.x0 + TRAY.slot.x1) / 2
  const start = rules.startLayout()
  const corner = copyLayout(start) // 11_step1: base orange slid to the bottom-right corner
  corner[O3] = [S - g - LEN / 2, S - g - WID / 2, 0]
  const pinwheel = copyLayout(corner) // 25_PINWHEEL
  pinwheel[O2] = [S - g - WID / 2, g + LEN / 2, -90] // top-right, upright
  pinwheel[O1] = [g + WID / 2, floorY, -90] // bottom-left, upright
  const final = copyLayout(pinwheel) // 40_FINAL_LAYOUT: orange, orange, arrow, orange
  final[O3] = [2 * g + WID + WID / 2, floorY, 90]
  final[ARROW] = [slotX, floorY, 90]
  // "Orange on top": the base orange flat across the top (clear of the top-right orange), the arrow
  // upright over the slot under it.
  const onTop = copyLayout(pinwheel)
  const xMin = g + LEN / 2
  const xMax = pinwheel[O2][0] - WID / 2 - g - g - LEN / 2
  onTop[O3] = [(xMin + xMax) / 2, g + WID / 2, 0]
  onTop[ARROW] = [slotX, floorY, 90]
  const exitPose = [slotX, S + TRAY.wall + LEN / 2 + 0.5, 90]
  for (const [name, L] of Object.entries({ start, corner, pinwheel, final, onTop })) {
    if (!rules.layoutValid(L)) throw new Error(`waypoint ${name} is not a valid layout`)
  }
  return { start, corner, pinwheel, final, onTop, exitPose, slotX, floorY }
}

// ---------------------------------------------------------------------------------------------
// Route helpers. A route is a list of drags { tile, poses: [pose, ...] } (poses exclude the start).

export function replay(rules, layout0, drags) {
  const layouts = [copyLayout(layout0)]
  let L = copyLayout(layout0)
  for (const d of drags) {
    if (!rules.pathValid(L, d.tile, d.poses)) return null
    L = copyLayout(L)
    L[d.tile] = d.poses[d.poses.length - 1].slice()
    layouts.push(L)
  }
  return layouts
}

function mergeConsecutive(drags) {
  const out = []
  for (const d of drags) {
    const last = out[out.length - 1]
    if (last && last.tile === d.tile) out[out.length - 1] = { ...last, poses: [...last.poses, ...d.poses] }
    else out.push({ ...d, poses: d.poses.map((p) => p.slice()) })
  }
  return out
}

/** Plan two tiles moving together (both at once), then shorten the joint path. */
function planJoint(rules, layout, pair, goal, { seeds, angleRanges, together, maxNodes = 60000 }) {
  const S = rules.traySize
  const start = pair.map((i) => layout[i].slice())
  const space = createSpace(rules, layout, pair)
  const paths = []
  for (const seed of seeds) {
    const rng = createRng(seed)
    // "Turn together": half the samples tie the two angles to the same progress (± 8°).
    const sampler = together
      ? (r, sample) => {
          const q = sample()
          if (r() < 0.5) {
            const t = (q[0][2] - start[0][2]) / (goal[0][2] - start[0][2])
            q[1][2] = start[1][2] + t * (goal[1][2] - start[1][2]) + (r() - 0.5) * 16
          }
          return q
        }
      : null
    const t0 = Date.now()
    const path = rrtConnect(space, start, goal, {
      rng,
      maxNodes,
      step: 3,
      angleRanges,
      xRange: [5, S - 5],
      yRange: [5, S - 5],
      sampler,
    })
    log(`    joint ${pair.map((i) => ID[i]).join('+')} seed ${seed}: ${path ? 'found' : 'none'} (${Date.now() - t0} ms)`)
    if (path) paths.push(shortcut(space, path, { rng, rounds: 800 }))
  }
  return paths
}

// ---------------------------------------------------------------------------------------------
// Two tiles that move together, one tile per drag (the way a player has to do it)
//
// The joint path says roughly where each tile goes; its share of the path is that tile's
// "track". A beam search then builds the drags: from each candidate layout, the tile whose turn
// it is explores everywhere it can reach with the other tiles held still (a small random tree,
// most samples aimed just ahead along its track), and the layouts that got furthest along both
// tracks go on to the next drag. Unlike cutting the joint path into pieces, a tile is free to
// leave its track to make room, which is what the tight "turn together" channels need.

const TRACK_SPACING = 0.5
const DEG_WEIGHT = 0.6 // as in the planner: turning 1° counts like moving 0.6 mm

function poseDist(p, q) {
  const dx = p[0] - q[0]
  const dy = p[1] - q[1]
  const da = (p[2] - q[2]) * DEG_WEIGHT
  return Math.sqrt(dx * dx + dy * dy + da * da)
}

/** How far along its track a pose is: the furthest track point (nearly) as close as the closest. */
function project(track, pose) {
  let bestD = Infinity
  const ds = new Float64Array(track.length)
  for (let s = 0; s < track.length; s++) {
    ds[s] = poseDist(pose, track[s])
    if (ds[s] < bestD) bestD = ds[s]
  }
  for (let s = track.length - 1; s >= 0; s--) if (ds[s] <= bestD + 0.25) return { s, d: bestD }
  return { s: 0, d: bestD }
}

/** Everywhere tile T can get to with the other tiles held still: a random tree from its pose. */
function explore(rules, layout, T, track, sNow, rng, { nodes = 400, step = 2.5, ahead = 80 } = {}) {
  const S = rules.traySize
  const N = track.length - 1
  const pose = [layout[T].slice()]
  const parent = [-1]
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(rng(), 1e-12))) * Math.cos(2 * Math.PI * rng())
  let lo = Infinity
  let hi = -Infinity
  for (const p of track) {
    lo = Math.min(lo, p[2])
    hi = Math.max(hi, p[2])
  }
  lo -= 30
  hi += 30
  for (let it = 0; it < nodes * 4 && pose.length < nodes; it++) {
    const r = rng()
    let q
    if (r < 0.6) {
      const b = track[Math.min(N, sNow + Math.floor(rng() * (ahead + 1)))]
      q = [b[0] + gauss() * 2, b[1] + gauss() * 2, b[2] + gauss() * 4]
    } else if (r < 0.85) {
      const b = pose[Math.floor(rng() * pose.length)]
      q = [b[0] + gauss() * 3, b[1] + gauss() * 3, b[2] + gauss() * 5]
    } else {
      q = [5 + rng() * (S - 10), 5 + rng() * (S - 10), lo + rng() * (hi - lo)]
    }
    let best = 0
    let bestD = Infinity
    for (let n = 0; n < pose.length; n++) {
      const d = poseDist(pose[n], q)
      if (d < bestD) {
        bestD = d
        best = n
      }
    }
    if (bestD < 1e-9) continue
    const to = bestD <= step ? q : lerpPose(pose[best], q, step / bestD)
    if (!rules.moveValid(layout, T, pose[best], to)) continue
    pose.push(to)
    parent.push(best)
  }
  return { pose, parent }
}

function branch(tree, n) {
  const out = []
  for (; n > 0; n = tree.parent[n]) out.push(tree.pose[n])
  return out.reverse()
}

/** The tree's best poses: furthest along the track, near it, and not too alike. */
function pickPoses(tree, track, sNow, { tube = 8, count = 4 } = {}) {
  const scored = []
  for (let n = 1; n < tree.pose.length; n++) {
    const c = project(track, tree.pose[n])
    if (c.d <= tube && c.s > sNow) scored.push({ n, ...c })
  }
  scored.sort((a, b) => b.s - a.s || a.d - b.d)
  const picked = []
  for (const c of scored) {
    if (picked.some((p) => Math.abs(p.s - c.s) < 6)) continue
    picked.push(c)
    if (picked.length >= count) break
  }
  return picked
}

/** Drags (one tile each, alternating) taking tiles `pair` from `layout0` to `goal`. */
export function alternate(rules, layout0, pair, goal, joint, rng, opts = {}) {
  const { beam = 8, count = 4, maxDrags = 24, nodes = 400, tube = 8 } = opts
  const dense = densify(joint, TRACK_SPACING)
  const tracks = [dense.map((q) => q[0]), dense.map((q) => q[1])]
  const N = dense.length - 1
  const score = (st) => (st.s[0] + st.s[1]) * TRACK_SPACING - 0.5 * (st.d[0] + st.d[1])
  let states = [{ layout: copyLayout(layout0), s: [0, 0], d: [0, 0], drags: [], last: -1 }]
  for (let depth = 0; depth < maxDrags; depth++) {
    const next = []
    let done = null
    const finish = (drags) => {
      if (!done || drags.length < done.length) done = drags
    }
    for (const st of states) {
      for (const m of st.last === -1 ? [0, 1] : [1 - st.last]) {
        const T = pair[m]
        const O = pair[1 - m]
        if (poseDist(st.layout[T], goal[m]) < 1e-9) continue
        // Can this tile go to its goal now (and the other one then follow)?
        const toGoal = reach(rules, st.layout, T, goal[m], rng, st.s[m] >= N - 60 ? 800 : 0)
        if (toGoal) {
          const L = copyLayout(st.layout)
          L[T] = goal[m].slice()
          const drags = [...st.drags, { tile: T, poses: toGoal }]
          if (poseDist(L[O], goal[1 - m]) < 1e-9) {
            finish(drags)
            continue
          }
          const then = reach(rules, L, O, goal[1 - m], rng, 800)
          if (then) {
            finish([...drags, { tile: O, poses: then }])
            continue
          }
          const s = st.s.slice()
          const d = st.d.slice()
          s[m] = N
          d[m] = 0
          next.push({ layout: L, s, d, drags, last: m })
          continue
        }
        const tree = explore(rules, st.layout, T, tracks[m], st.s[m], rng, { nodes })
        for (const c of pickPoses(tree, tracks[m], st.s[m], { tube, count })) {
          const L = copyLayout(st.layout)
          L[T] = tree.pose[c.n].slice()
          const s = st.s.slice()
          const d = st.d.slice()
          s[m] = c.s
          d[m] = c.d
          next.push({ layout: L, s, d, drags: [...st.drags, { tile: T, poses: branch(tree, c.n) }], last: m })
        }
      }
    }
    if (done) return done
    next.sort((a, b) => score(b) - score(a))
    states = []
    for (const st of next) {
      const alike = states.some((k) => poseDist(k.layout[pair[0]], st.layout[pair[0]]) + poseDist(k.layout[pair[1]], st.layout[pair[1]]) < 1.5)
      if (alike) continue
      states.push(st)
      if (states.length >= beam) break
    }
    log(`      drag ${depth + 1}: ${states.length} layouts, best ${states.length ? `${((100 * states[0].s[0]) / N).toFixed(0)}% / ${((100 * states[0].s[1]) / N).toFixed(0)}%` : '—'}`)
    if (!states.length) return null
  }
  return null
}

/** Shorten a route: merge drags of the same tile whenever the drags in between still work. */
function compress(rules, layout0, drags, rng) {
  let cur = mergeConsecutive(drags)
  let improved = true
  while (improved) {
    improved = false
    const layouts = replay(rules, layout0, cur)
    if (!layouts) throw new Error('compress: route stopped replaying')
    outer: for (let i = 0; i < cur.length; i++) {
      const T = cur[i].tile
      const j = cur.findIndex((d, k) => k > i && d.tile === T)
      if (j < 0) continue
      const between = cur.slice(i + 1, j)
      const endPose = cur[j].poses[cur[j].poses.length - 1]
      // Early: tile T goes straight to where drag j leaves it, at drag i's turn.
      const early = reach(rules, layouts[i], T, endPose, rng)
      if (early) {
        const next = [...cur.slice(0, i), { tile: T, step: cur[i].step, poses: early }, ...between, ...cur.slice(j + 1)]
        if (replay(rules, layout0, next)) {
          cur = mergeConsecutive(next)
          improved = true
          break outer
        }
      }
      // Late: tile T stays put until drag j's turn, then goes there in one drag.
      const stay = replay(rules, layouts[i], between)
      if (stay) {
        const at = stay[stay.length - 1]
        const late = reach(rules, at, T, endPose, rng)
        if (late) {
          const next = [...cur.slice(0, i), ...between, { tile: T, step: cur[j].step, poses: late }, ...cur.slice(j + 1)]
          if (replay(rules, layout0, next)) {
            cur = mergeConsecutive(next)
            improved = true
            break outer
          }
        }
      }
    }
  }
  return cur
}

/** Make every drag's path as short and direct as possible (others held still). */
function smooth(rules, layout0, drags, rng) {
  const out = []
  let L = copyLayout(layout0)
  for (const d of drags) {
    const space = createSpace(rules, L, [d.tile])
    const path = [[L[d.tile].slice()], ...d.poses.map((p) => [p.slice()])]
    const short = shortcut(space, path, { rng, rounds: 300 }).slice(1).map((q) => q[0])
    out.push({ ...d, poses: short.length && rules.pathValid(L, d.tile, short) ? short : d.poses })
    L = copyLayout(L)
    L[d.tile] = d.poses[d.poses.length - 1].slice()
  }
  return out
}

// ---------------------------------------------------------------------------------------------
// The two routes

function single(rules, layout, tile, target, seeds) {
  for (const seed of seeds) {
    const path = reach(rules, layout, tile, target, createRng(seed), 20000)
    if (path) return [{ tile, poses: path }]
  }
  return null
}

/** Two tiles moving together: a joint plan per seed, each turned into one-tile drags. */
export function pair(rules, layout, tiles, goalPoses, opts) {
  let best = null
  const joints = planJoint(rules, layout, tiles, goalPoses, opts)
  joints.forEach((joint, k) => {
    const t0 = Date.now()
    const drags = alternate(rules, layout, tiles, goalPoses, joint, createRng(opts.seeds[k] + 1000), opts.beam)
    log(`    drags from joint path ${k + 1}: ${drags ? drags.length : 'none'} (${Date.now() - t0} ms)`)
    if (drags && (!best || drags.length < best.length)) best = drags
  })
  return best
}

function apply(layout, drags) {
  const L = copyLayout(layout)
  for (const d of drags) L[d.tile] = d.poses[d.poses.length - 1].slice()
  return L
}

export function solveRoutes(rules, { seed = 1, tries = 3 } = {}) {
  const W = buildWaypoints(rules)
  const seeds = Array.from({ length: tries }, (_, k) => seed * 100 + k)
  const steps = []
  // Step 1: the base orange to the bottom-right corner.
  const s1 = single(rules, W.start, O3, W.corner[O3], seeds)
  if (!s1) return { error: 'step 1 (base orange to the corner) not found' }
  // Step 2: the two middle oranges turn together into the pinwheel.
  log('  step 2: pinwheel')
  const s2 = pair(rules, W.corner, [O1, O2], [W.pinwheel[O1], W.pinwheel[O2]], {
    seeds,
    angleRanges: [
      [-120, 30],
      [-120, 30],
    ],
    together: true,
  })
  if (!s2) return { error: 'step 2 (pinwheel) not found' }
  const prefix = [...s1.map((d) => ({ ...d, step: 1 })), ...s2.map((d) => ({ ...d, step: 2 }))]
  const atPinwheel = apply(W.start, prefix)
  // Step 3 (video): the arrow and the base orange stand up together → final layout.
  log('  step 3: final layout')
  const s3 = pair(rules, atPinwheel, [ARROW, O3], [W.final[ARROW], W.final[O3]], {
    seeds,
    angleRanges: [
      [-30, 120],
      [-30, 120],
    ],
    together: true,
  })
  // Step 3 (orange on top): the arrow stands up over the slot, the base orange goes to the top.
  // A bounded attempt: tools/checkArrowEscapeEndings.mjs shows this swap can't be done from the
  // pinwheel at all, so a long search here would only burn time.
  log('  step 3: orange on top')
  let s3top = null
  for (const a of [0, 180]) {
    const goal = [W.onTop[ARROW].slice(), W.onTop[O3].slice()]
    goal[1][2] = a
    const guides = [
      [[atPinwheel[ARROW].slice(), atPinwheel[O3].slice()], goal],
      ...planJoint(rules, atPinwheel, [ARROW, O3], goal, {
        seeds: seeds.slice(0, 1),
        angleRanges: [[-30, 120], [-60, 220]],
        together: false,
        maxNodes: 8000,
      }),
    ]
    for (const guide of guides) {
      s3top = alternate(rules, atPinwheel, [ARROW, O3], goal, guide, createRng(seed + 77), { beam: 12, nodes: 500, maxDrags: 20 })
      if (s3top) break
    }
    if (s3top) break
  }
  // The arrow ends step 3 upright over the slot, on the floor: slide it straight down and out.
  const finish = (s3drags) => [
    ...prefix,
    ...s3drags.map((d) => ({ ...d, step: 3 })),
    { tile: ARROW, step: 5, poses: [W.exitPose] },
  ]
  const rng = createRng(seed * 7 + 3)
  const routes = {}
  if (s3) {
    const raw = finish(s3)
    if (!replay(rules, W.start, raw)) return { error: 'video route did not replay' }
    routes.video = smooth(rules, W.start, compress(rules, W.start, raw, rng), rng)
  }
  if (s3top) {
    const raw = finish(s3top)
    if (!replay(rules, W.start, raw)) return { error: 'orange-on-top route did not replay' }
    routes.orangeOnTop = smooth(rules, W.start, compress(rules, W.start, raw, rng), rng)
  }
  for (const [name, route] of Object.entries(routes)) {
    const layouts = replay(rules, W.start, route)
    if (!layouts || !rules.isSolved(layouts[layouts.length - 1])) return { error: `${name} route does not replay to a solve` }
  }
  return { routes, waypoints: W, steps }
}

// ---------------------------------------------------------------------------------------------

/**
 * Which ending a route reaches: with the oranges where they end up and the arrow standing over the
 * slot, is an orange left in the arrow's column? (The arrow's last drag stands it up and slides it
 * out in one go, so the layout before that drag still has the arrow somewhere else.)
 */
function ending(rules, solvedLayout) {
  const W = buildWaypoints(rules)
  const L = solvedLayout.map((p) => p.slice())
  L[ARROW] = W.final[ARROW].slice()
  const [aex] = rules.extents(ARROW, L[ARROW])
  const inColumn = [O1, O2, O3].some((i) => {
    const [ex] = rules.extents(i, L[i])
    return L[i][0] + ex > L[ARROW][0] - aex && L[i][0] - ex < L[ARROW][0] + aex
  })
  return inColumn ? 'orange on top' : 'all oranges beside the arrow (video)'
}

function parseArgs(argv) {
  const get = (name, dflt) => {
    const k = argv.indexOf(`--${name}`)
    return k >= 0 ? Number(argv[k + 1]) : dflt
  }
  return {
    traySize: get('tray', TRAY.size),
    gap: get('gap', GAP),
    radius: get('radius', CORNER_RADIUS),
    seeds: get('seeds', 3),
    tries: get('tries', 3),
    checkOnly: argv.includes('--check-only'),
    verbose: argv.includes('--verbose'),
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  VERBOSE = args.verbose
  const rules = createRules({ traySize: args.traySize, gap: args.gap, radius: args.radius })
  const isGame = args.traySize === TRAY.size && args.gap === GAP && args.radius === CORNER_RADIUS
  console.log(`Free the Arrow solver: tray ${args.traySize} mm, gap ${args.gap}, corner radius ${args.radius}${isGame ? ' (game sizes)' : ''}`)
  const best = {}
  for (let s = 1; s <= args.seeds; s++) {
    const t0 = Date.now()
    log(`seed ${s}`)
    const res = solveRoutes(rules, { seed: s, tries: args.tries })
    if (res.error) {
      console.log(`  seed ${s}: ${res.error} (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
      continue
    }
    const lens = Object.entries(res.routes).map(([k, r]) => `${k} ${r.length} drags`)
    console.log(`  seed ${s}: ${lens.join(', ') || 'no route'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
    for (const [k, r] of Object.entries(res.routes)) {
      if (!best[k] || r.length < best[k].drags.length) best[k] = { drags: r, waypoints: res.waypoints }
    }
  }
  if (!best.video) {
    console.log('\nNo route to the video ending found. Nothing written.')
    process.exitCode = 1
    return
  }
  const W = best.video.waypoints
  const lengths = Object.fromEntries(Object.entries(best).map(([k, v]) => [k, v.drags.length]))
  const target = Math.min(...Object.values(lengths))
  console.log(`\nShortest routes found: video ending ${lengths.video ?? '—'} drags, orange on top ${lengths.orangeOnTop ?? 'not found'}`)
  console.log(`Target: ${target}`)
  for (const [k, v] of Object.entries(best)) {
    const layouts = replay(rules, W.start, v.drags)
    console.log(`  ${k}: ${v.drags.map((d) => ID[d.tile]).join(' → ')}; ends ${ending(rules, layouts[layouts.length - 1])}; solved ${rules.isSolved(layouts[layouts.length - 1])}`)
  }
  if (args.checkOnly || !isGame) return
  const out = buildSolutionFile(rules, best, target)
  const here = dirname(fileURLToPath(import.meta.url))
  const file = resolve(here, '../src/puzzles/arrowEscape/solution.json')
  writeFileSync(file, JSON.stringify(out, null, 1) + '\n')
  console.log(`\nWrote ${file}`)
}

const FRAMES = {
  1: ['11_step1_bottom_orange_right'],
  2: ['20_step2_pair_turning_a', '21_step2_pair_turning_b', '22_step2_pair_turning_c', '23_step2_pair_turning_d', '24_step2_almost_pinwheel', '25_PINWHEEL'],
  3: ['30_step3_arrow_turning_a', '31_step3_arrow_turning_b', '32_step3_arrow_and_orange', '33_step3_almost_upright', '40_FINAL_LAYOUT'],
  5: ['50_step5_arrow_out_a', '51_step5_arrow_out_b', '52_SOLVED'],
}

function buildSolutionFile(rules, best, target) {
  const W = best.video.waypoints
  const route = (drags) => {
    const layouts = replay(rules, W.start, drags)
    return {
      drags: drags.map((d) => ({ tile: ID[d.tile], step: d.step ?? null, poses: d.poses })),
      layouts,
    }
  }
  const video = route(best.video.drags)
  return {
    puzzle: 'arrowEscape',
    note: 'Generated by tools/solveArrowEscape.mjs. Do not edit by hand. Poses are [x, y, angleDeg] in mm.',
    params: { traySize: rules.traySize, gap: rules.gap, cornerRadius: rules.radius },
    target,
    routeLengths: Object.fromEntries(Object.entries(best).map(([k, v]) => [k, v.drags.length])),
    // The hint path: the video's route. layouts[k] is the layout before drag k (the last one: solved).
    drags: video.drags,
    layouts: video.layouts,
    milestones: {
      start: { frames: ['10_START'], layout: W.start },
      corner: { frames: FRAMES[1], layout: W.corner },
      pinwheel: { frames: ['25_PINWHEEL'], layout: W.pinwheel },
      final: { frames: ['40_FINAL_LAYOUT'], layout: W.final },
    },
    stepFrames: FRAMES,
    otherRoutes: best.orangeOnTop ? { orangeOnTop: route(best.orangeOnTop.drags) } : {},
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
