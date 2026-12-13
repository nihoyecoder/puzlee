#!/usr/bin/env node
// Angle check for Level 1 "Free the Arrow": is there room for the video's two "turn together" steps?
//
//   npm run check:angles            (about 10 seconds)
//   npm run check:angles -- --fine  (finer grid, a minute or two)
//
// The video's solution has two steps where two tiles must turn from lying flat to standing upright
// past each other:
//   step 2: the two middle oranges, with the arrow top-left and the base orange in the bottom-right corner
//   step 3: the arrow and the base orange, with the other two oranges standing in the pinwheel
//
// For every pair of angles (one per moving tile) the check asks: can both tiles sit at those angles
// somewhere in the tray without touching anything (centres on a 1 mm grid, angles every 5°)? Then
// it asks whether "both flat" connects to "both upright" through such angle pairs.
//
// - "blocked" means no such chain exists, so the step is impossible (up to the grid's resolution).
// - "open" means the chain exists. That's necessary, not proof: the offline solver
//   (tools/solveArrowEscape.mjs) proves a step by finding the actual drags.
//
// This is the evidence for the owner decision of 2026-12-13 (docs/design-decisions.md): the
// measured 98 mm tray is blocked even at the loosest allowed gap and radius, so the game uses 101.

import { createRules } from '../src/puzzles/arrowEscape/arrowEscapeLogic.js'
import { TILES, TRAY, GAP, CORNER_RADIUS } from '../src/puzzles/arrowEscape/arrowEscapeConfig.js'

const fine = process.argv.includes('--fine')
const RES = fine ? 0.5 : 1 // mm between sampled tile centres
const ANGLE_STEP = fine ? 2.5 : 5 // degrees between sampled angles

const CASES = [
  { traySize: 98, gap: 0.3, radius: 1.5, note: 'measured tray, spec gap and radius' },
  { traySize: 98, gap: 0.2, radius: 2.0, note: 'measured tray, loosest allowed gap and radius' },
  { traySize: 99.5, gap: 0.3, radius: 1.5 },
  { traySize: 99.5, gap: 0.2, radius: 2.0 },
  { traySize: 100, gap: 0.3, radius: 1.5 },
  { traySize: 100, gap: 0.2, radius: 2.0, note: 'fallback' },
  { traySize: 101, gap: 0.3, radius: 1.5, note: 'chosen' },
  { traySize: 101, gap: 0.2, radius: 2.0 },
]

const ARROW = 0, O1 = 1, O2 = 2, O3 = 3
const L = TILES[O1].length
const W = TILES[O1].width
const AWAY = [[-1e4, -1e4, 0], [-2e4, -2e4, 0]] // parking spots far outside, for the tiles being tested

function angleList() {
  const out = []
  for (let a = 90; a >= -90 - 1e-9; a -= ANGLE_STEP) out.push(Math.round(a * 1000) / 1000)
  return out
}

/** Can tiles i and j get from both flat (0°) to both upright (±90°), turning past each other? */
function turnTogetherOpen(r, fixed, i, j) {
  const S = r.traySize
  const angles = angleList()
  const layout = fixed.map((p) => p.slice())
  layout[i] = AWAY[0]
  layout[j] = AWAY[1]
  const spots = (tile, a) => {
    const out = []
    for (let x = 5; x <= S - 5; x += RES) {
      for (let y = 5; y <= S - 5; y += RES) if (r.poseValid(layout, tile, [x, y, a])) out.push([x, y, a])
    }
    return out
  }
  const Vi = angles.map((a) => spots(i, a))
  const Vj = angles.map((a) => spots(j, a))
  const n = angles.length
  const memo = new Map()
  const fits = (a, b) => {
    const key = a * n + b
    if (!memo.has(key)) {
      let ok = false
      outer: for (const p of Vi[a]) {
        for (const q of Vj[b]) {
          if (r.pairClearance(i, p, j, q, r.gap) >= r.gap - 1e-6) {
            ok = true
            break outer
          }
        }
      }
      memo.set(key, ok)
    }
    return memo.get(key)
  }
  const flat = angles.indexOf(0)
  const upright = [angles.indexOf(90), angles.indexOf(-90)]
  if (!fits(flat, flat)) return false
  const seen = new Set([flat * n + flat])
  const stack = [[flat, flat]]
  while (stack.length) {
    const [a, b] = stack.pop()
    if (upright.includes(a) && upright.includes(b)) return true
    for (let da = -1; da <= 1; da++) {
      for (let db = -1; db <= 1; db++) {
        const na = a + da, nb = b + db
        if (na < 0 || nb < 0 || na >= n || nb >= n) continue
        const key = na * n + nb
        if (seen.has(key) || !fits(na, nb)) continue
        seen.add(key)
        stack.push([na, nb])
      }
    }
  }
  return false
}

function checkCase({ traySize, gap, radius }) {
  const r = createRules({ traySize, gap, radius })
  const S = traySize
  // Step 2: the arrow where it starts (top-left), the base orange slid to the bottom-right corner.
  const step2 = r.startLayout()
  step2[O3] = [S - gap - L / 2, S - gap - W / 2, 0]
  // Step 3: the pinwheel's two upright oranges stay; the arrow and the base orange must turn.
  const step3 = r.startLayout()
  step3[O2] = [S - gap - W / 2, gap + L / 2, -90] // top-right, upright
  step3[O1] = [gap + W / 2, S - gap - L / 2, -90] // bottom-left, upright
  return {
    step2: turnTogetherOpen(r, step2, O1, O2),
    step3: turnTogetherOpen(r, step3, ARROW, O3),
  }
}

console.log(`Free the Arrow: room for the "turn together" steps (centres every ${RES} mm, angles every ${ANGLE_STEP}°)`)
console.log(`Game config: tray ${TRAY.size}, gap ${GAP}, corner radius ${CORNER_RADIUS}\n`)
console.log('Tray   Gap  Radius  Step 2   Step 3')
let configOk = null
for (const c of CASES) {
  const t0 = Date.now()
  const res = checkCase(c)
  const word = (ok) => (ok ? 'open   ' : 'blocked')
  const isConfig = c.traySize === TRAY.size && c.gap === GAP && c.radius === CORNER_RADIUS
  if (isConfig) configOk = res.step2 && res.step3
  console.log(
    `${String(c.traySize).padEnd(6)} ${c.gap.toFixed(1)}  ${c.radius.toFixed(1)}     ${word(res.step2)}  ${word(res.step3)}` +
      `  ${c.note ?? ''}${isConfig ? ' (game config)' : ''}  [${((Date.now() - t0) / 1000).toFixed(1)}s]`,
  )
}
if (configOk === null) {
  const res = checkCase({ traySize: TRAY.size, gap: GAP, radius: CORNER_RADIUS })
  configOk = res.step2 && res.step3
  console.log(`game config: step 2 ${res.step2 ? 'open' : 'blocked'}, step 3 ${res.step3 ? 'open' : 'blocked'}`)
}
console.log('\nopen = the angle check passes (necessary; the solver proves the real drags). blocked = impossible.')
if (!configOk) {
  console.error('\nThe game config does not leave room for both steps.')
  process.exit(1)
}
