#!/usr/bin/env node
// Endings check for Level 1 "Free the Arrow": from the pinwheel, which endings can the arrow and the
// base orange reach?
//
//   npm run check:endings                                   (game sizes, about 20 seconds)
//   npm run check:endings -- --grid 1 --deg 2               (finer, about 3 minutes)
//   npm run check:endings -- --tray 100 --gap 0.2 --radius 2.0 --grid 1 --deg 2
//                                                           (the fallback sizes need the finer grid)
//
// After the pinwheel (25_PINWHEEL) only two tiles still have to move: the arrow (flat, top-left)
// and the base orange (flat, bottom-right). The other two oranges stand still in the pinwheel.
// This check tries every way the pair can move, one tile at a time: a breadth-first search over
// every grid pose of both tiles (1.5 mm and 3° by default), until nothing new is reachable.
//
// To make "not reached" a safe answer, the search is looser than the game: it allows the tiles to
// touch (gap 0 instead of 0.3) and doesn't check between grid points. A layout this search can't
// reach, the game can't reach either (up to the grid's resolution). As a check on the resolution,
// it must reach the video's final layout, which the solver proves is reachable.
//
// It answers the question from the owner's message of 2026-12-13: is "orange on top" (the base
// orange lying flat above the upright arrow) a shortcut? The search shows the pair can't swap
// top and bottom from the pinwheel, so that ending can't be reached this way.

import { createRules } from '../src/puzzles/arrowEscape/arrowEscapeLogic.js'
import { TRAY, GAP, CORNER_RADIUS } from '../src/puzzles/arrowEscape/arrowEscapeConfig.js'
import { buildWaypoints } from './solveArrowEscape.mjs'

const arg = (name, dflt) => {
  const k = process.argv.indexOf(`--${name}`)
  return k >= 0 ? Number(process.argv[k + 1]) : dflt
}
const traySize = arg('tray', TRAY.size)
const gap = arg('gap', GAP)
const radius = arg('radius', CORNER_RADIUS)
const H = arg('grid', 1.5) // mm between grid poses
const DA = arg('deg', 3) // degrees between grid angles

const ARROW = 0
const O3 = 3
const real = createRules({ traySize, gap, radius })
const W = buildWaypoints(real)
const loose = createRules({ traySize, gap: 0, radius }) // touching allowed: never stricter than the game
const S = traySize

// Every grid pose each tile can take on its own (walls, slot rules and the two pinwheel oranges).
const xs = []
for (let x = 4; x <= S - 4 + 1e-9; x += H) xs.push(x)
const NA = Math.round(180 / DA) // a tile turned by 180° covers the same spot, so angles wrap
const angles = Array.from({ length: NA }, (_, k) => -90 + k * DA)
const nx = xs.length
const PARKED = [-1e4, -1e4, 0]
function grid(tile) {
  const layout = [PARKED, W.pinwheel[1], W.pinwheel[2], [-2e4, -2e4, 0]]
  const index = new Int32Array(nx * nx * NA).fill(-1)
  const cells = []
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nx; j++) {
      for (let k = 0; k < NA; k++) {
        if (loose.poseValid(layout, tile, [xs[i], xs[j], angles[k]])) {
          index[(i * nx + j) * NA + k] = cells.length
          cells.push([i, j, k])
        }
      }
    }
  }
  return { index, cells }
}
const t0 = Date.now()
const A = grid(ARROW)
const B = grid(O3)
const na = A.cells.length
const nb = B.cells.length
const pose = (G, c) => {
  const [i, j, k] = G.cells[c]
  return [xs[i], xs[j], angles[k]]
}
const fits = (a, b) => loose.pairClearance(ARROW, pose(A, a), O3, pose(B, b), 0) >= -1e-9

// The grid state nearest to a layout of the pair.
const angleGap = (a, b) => {
  const d = Math.abs(a - b) % 180
  return Math.min(d, 180 - d)
}
function nearest([ap, bp]) {
  const near = (G, p) =>
    G.cells
      .map((_, c) => c)
      .filter((c) => {
        const q = pose(G, c)
        return Math.abs(q[0] - p[0]) <= H && Math.abs(q[1] - p[1]) <= H && angleGap(q[2], p[2]) <= DA
      })
  let best = null
  let bestD = Infinity
  for (const a of near(A, ap)) {
    for (const b of near(B, bp)) {
      if (!fits(a, b)) continue
      const qa = pose(A, a)
      const qb = pose(B, b)
      const d = Math.hypot(qa[0] - ap[0], qa[1] - ap[1], qb[0] - bp[0], qb[1] - bp[1]) + angleGap(qa[2], ap[2]) + angleGap(qb[2], bp[2])
      if (d < bestD) {
        bestD = d
        best = a * nb + b
      }
    }
  }
  return best
}
const g = real.gap
const LAYOUTS = {
  pinwheel: { pair: [W.pinwheel[ARROW], W.pinwheel[O3]], what: 'the pinwheel (start of the search)' },
  final: { pair: [W.final[ARROW], W.final[O3]], what: "the video's final layout (must be reached)" },
  onTop: { pair: [W.onTop[ARROW], W.onTop[O3]], what: '"orange on top": base orange flat above the upright arrow' },
  swapped: {
    pair: [
      [S - g - 35.5, S - g - 9.25, 0],
      [g + 35.5, g + 10, 0],
    ],
    what: 'swapped pinwheel: base orange flat top-left, arrow flat bottom-right',
  },
}
const keys = Object.fromEntries(Object.entries(LAYOUTS).map(([k, v]) => [k, nearest(v.pair)]))

// Breadth-first search from the pinwheel: one tile steps to a neighbouring grid pose at a time.
const seen = new Uint8Array(Math.ceil((na * nb) / 8))
const isSeen = (key) => seen[key >> 3] & (1 << (key & 7))
const setSeen = (key) => (seen[key >> 3] |= 1 << (key & 7))
let queue = new Uint32Array(1 << 22)
let head = 0
let tail = 0
const push = (key) => {
  if (tail >= queue.length) {
    const bigger = new Uint32Array(head > queue.length / 2 ? queue.length : queue.length * 2)
    bigger.set(queue.subarray(head, tail))
    tail -= head
    head = 0
    queue = bigger
  }
  queue[tail++] = key
}
const STEPS = []
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) STEPS.push([a, b, c])
setSeen(keys.pinwheel)
push(keys.pinwheel)
let count = 1
while (head < tail) {
  const key = queue[head++]
  const a = Math.floor(key / nb)
  const b = key % nb
  for (const moveArrow of [true, false]) {
    const G = moveArrow ? A : B
    const [i, j, k] = G.cells[moveArrow ? a : b]
    for (const [di, dj, dk] of STEPS) {
      const ii = i + di
      const jj = j + dj
      if (ii < 0 || jj < 0 || ii >= nx || jj >= nx) continue
      const c = G.index[(ii * nx + jj) * NA + ((k + dk + NA) % NA)]
      if (c < 0) continue
      const next = moveArrow ? c * nb + b : a * nb + c
      if (isSeen(next) || !(moveArrow ? fits(c, b) : fits(a, c))) continue
      setSeen(next)
      push(next)
      count++
    }
  }
}

console.log(`Free the Arrow: endings reachable from the pinwheel`)
console.log(`Tray ${traySize}, gap ${gap}, corner radius ${radius}; grid ${H} mm and ${DA}°, searched with gap 0 (looser than the game)`)
console.log(`Searched all ${count.toLocaleString('en')} reachable layouts of the arrow and the base orange (${((Date.now() - t0) / 1000).toFixed(0)} s)\n`)
for (const [k, v] of Object.entries(LAYOUTS)) {
  if (k === 'pinwheel') continue
  const word = keys[k] == null ? 'no grid layout' : isSeen(keys[k]) ? 'reached' : 'NOT reached'
  console.log(`  ${word.padEnd(12)} ${v.what}`)
}
if (keys.final == null || !isSeen(keys.final)) {
  console.error("\nThe search didn't reach the video's final layout: the grid is too coarse to tell. Try --grid 1 --deg 2.")
  process.exit(1)
}
