// Level 1 "Free the Arrow": hints. What to do next from any layout, as drags the game can play.
// Pure logic (no React, no Three.js): useHints.js runs it in a web worker (hintWorker.js), so
// planning never freezes the screen, and arrowEscapeHints.test.js checks it.
//
// Spec: docs/puzzles/level-01-free-the-arrow.md, "Hints".
// - On the route: the layout matches one of solution.json's saved layouts (every tile within 2 mm
//   and 3°) → the saved drags from there.
// - The arrow can already get out (any ending, "orange on top" too) → that drag.
// - Off the route → a way back to the nearest saved layout, one tile at a time, then the saved
//   route from there.
// - Tiles locked together (each blocks the other's way back) → retrace the player's own moves,
//   newest first, until a layout works. The game keeps the way each tile went (game.paths), and
//   a move played backwards along it touches nothing, so every step back works; the history
//   starts at the start layout, where the saved route works.
// - A tile turned half a turn collides exactly the same (the tiles are symmetric rounded
//   rectangles), so angles are compared modulo 180° and the saved route is shifted to match.
// - Nothing found in time → null, and the hint offers Reset instead: from the start the saved
//   route always works, so hints always lead to a solve.

import { TILES, ARROW, WAYPOINT_MATCH_MM, WAYPOINT_MATCH_DEG } from './arrowEscapeConfig.js'
import { copyLayout } from './arrowEscapeLogic.js'
import { createRng, configDistance, reachPose } from './arrowEscapePlanner.js'
import { SLOT_CENTRE_X } from './arrowEscapeDrag.js'

const tileIndex = (id) => TILES.findIndex((t) => t.id === id)

/** The multiple of 180° that brings angle `ref` closest to `angle`. */
export function halfTurns(angle, ref) {
  return Math.round((angle - ref) / 180) * 180
}

/** The saved route from saved layout k to the end, as drags of tile numbers, angles shifted. */
export function routeFrom(solution, k, offsets) {
  return solution.drags.slice(k).map((d) => {
    const tile = tileIndex(d.tile)
    return { tile, poses: d.poses.map((p) => [p[0], p[1], p[2] + offsets[tile]]) }
  })
}

/** Is the layout (nearly) one of the saved layouts? Returns { k, offsets }, furthest along first. */
export function matchWaypoint(layout, solution) {
  for (let k = solution.drags.length - 1; k >= 0; k--) {
    const W = solution.layouts[k]
    const offsets = layout.map((p, i) => halfTurns(p[2], W[i][2]))
    const near = layout.every(
      (p, i) =>
        Math.hypot(p[0] - W[i][0], p[1] - W[i][1]) <= WAYPOINT_MATCH_MM &&
        Math.abs(p[2] - W[i][2] - offsets[i]) <= WAYPOINT_MATCH_DEG,
    )
    if (near) return { k, offsets }
  }
  return null
}

/** The saved layouts, nearest first, each with its angles shifted to the nearest half-turn. */
function nearestWaypoints(layout, solution) {
  const out = []
  for (let k = 0; k < solution.drags.length; k++) {
    const W = solution.layouts[k]
    const offsets = layout.map((p, i) => halfTurns(p[2], W[i][2]))
    const target = W.map((p, i) => [p[0], p[1], p[2] + offsets[i]])
    out.push({ k, offsets, target, d: configDistance(layout, target) })
  }
  return out.sort((a, b) => a.d - b.d)
}

/** The layouts a list of drags goes through: before each drag, then the final one. */
export function layoutsAlong(layout, drags) {
  const out = [copyLayout(layout)]
  let L = copyLayout(layout)
  for (const d of drags) {
    L = copyLayout(L)
    L[d.tile] = d.poses[d.poses.length - 1].slice()
    out.push(L)
  }
  return out
}

/** Do these drags play, every step clear, from `layout`? */
export function replays(rules, layout, drags) {
  let L = copyLayout(layout)
  for (const d of drags) {
    if (!rules.pathValid(L, d.tile, d.poses)) return false
    L = copyLayout(L)
    L[d.tile] = d.poses[d.poses.length - 1].slice()
  }
  return true
}

/**
 * The arrow out from here, if it can get there in one drag: to the floor in front of the slot,
 * upright and lined up, then straight down and out.
 */
function planExit(rules, layout, solution, rng, until) {
  const exitY = solution.drags[solution.drags.length - 1].poses.at(-1)[1]
  const up = 90 + halfTurns(layout[ARROW][2], 90)
  const ready = [SLOT_CENTRE_X, rules.traySize - rules.gap - TILES[ARROW].length / 2, up]
  const out = [SLOT_CENTRE_X, exitY, up]
  if (!rules.poseValid(layout, ARROW, ready)) return null // something stands in the arrow's way out
  const there = reachPose(rules, layout, ARROW, ready, rng, 1500, until)
  if (!there) return null
  const L = copyLayout(layout)
  L[ARROW] = ready
  if (!rules.moveValid(L, ARROW, ready, out)) return null
  return [{ tile: ARROW, poses: [...there, out] }]
}

/**
 * Tiles back to `target`, one drag each, in whichever order works (tries the orders depth
 * first, until `until`).
 */
function planReturn(rules, layout, target, rng, until) {
  const moving = layout.map((_, i) => i).filter((i) => configDistance([layout[i]], [target[i]]) > 1e-6)
  const search = (L, remaining) => {
    if (remaining.length === 0) return []
    for (const i of remaining) {
      if (Date.now() > until) return null
      const poses = reachPose(rules, L, i, target[i], rng, 2000, until)
      if (!poses) continue
      const next = copyLayout(L)
      next[i] = target[i].slice()
      const rest = search(
        next,
        remaining.filter((t) => t !== i),
      )
      if (rest) return [{ tile: i, poses }, ...rest]
    }
    return null
  }
  return search(copyLayout(layout), moving)
}

/**
 * One move played backwards along the way its tile went (`path`, from game.paths): from `layout`
 * back to `before`, the layout before that move. Returns the drags, or null if it can't.
 * A tile let go after a nudge too small to count as a move leaves a small difference: that is
 * searched for (quick), before or after the tile goes back, whichever works. A move with no
 * recorded path is searched for whole.
 */
function retraceMove(rules, layout, before, path, rng, until) {
  if (path && path.poses.length) {
    const T = path.tile
    const poses = [...path.poses.slice(0, -1).reverse(), before[T].slice()]
    const goBack = (L) => (rules.pathValid(L, T, poses) ? { tile: T, poses: poses.map((p) => p.slice()) } : null)
    // The tile back the way it came, then the small leftovers.
    const first = goBack(layout)
    if (first) {
      const L = copyLayout(layout)
      L[T] = before[T].slice()
      const rest = planReturn(rules, L, before, rng, until)
      if (rest) return [first, ...rest]
    }
    // Or the leftovers first (one may be in the way), then the tile back the way it came.
    const settled = copyLayout(before)
    settled[T] = layout[T].slice()
    const leftovers = planReturn(rules, layout, settled, rng, until)
    const last = leftovers && goBack(settled)
    if (last) return [...leftovers, last]
  }
  return planReturn(rules, layout, before, rng, until)
}

/** On the route: the saved drags from here, if they all work from where the tiles really are. */
function onRoute(rules, layout, solution) {
  const match = matchWaypoint(layout, solution)
  if (!match) return null
  const route = routeFrom(solution, match.k, match.offsets)
  // A tile a millimetre off a saved layout can still block a later drag.
  return replays(rules, layout, route) ? route : null
}

/**
 * From `layout` to a solve without retracing: the saved route, the arrow out, or back to one of
 * the `nearest` closest saved layouts and the saved route from there.
 */
function planFrom(rules, layout, solution, rng, until, nearest) {
  const route = onRoute(rules, layout, solution)
  if (route) return { drags: route, via: 'route' }
  // The arrow can already get out.
  const exit = planExit(rules, layout, solution, rng, until)
  if (exit) return { drags: exit, via: 'exit' }
  // Off the route (or just off a saved layout): back to a nearby saved layout that works.
  for (const w of nearestWaypoints(layout, solution).slice(0, nearest)) {
    if (Date.now() > until) break
    const back = planReturn(rules, layout, w.target, rng, until)
    if (back) return { drags: [...back, ...routeFrom(solution, w.k, w.offsets)], via: 'back' }
  }
  return null
}

/**
 * The drags from `layout` to a solve, or null if none turned up in time (the hint then offers
 * Reset). `history` and `paths` are the game's: the layouts before each move, oldest first, and
 * the way each move's tile went.
 * Returns { drags: [{ tile, poses }], layouts, via }: `layouts` are the layouts before each drag
 * and the final one; `via` says how it gets there ('route', 'exit', 'back' or 'retrace').
 */
export function planHint(rules, layout, solution, { history = [], paths = [], timeLimitMs = 2500, seed = 1 } = {}) {
  const start = Date.now()
  const until = start + timeLimitMs
  const rng = createRng(seed)
  const plan = (drags, via) => ({ drags, layouts: layoutsAlong(layout, drags), via })

  // From here: the first 40% of the time, the six nearest saved layouts.
  const direct = planFrom(rules, layout, solution, rng, start + timeLimitMs * 0.4, 6)
  if (direct) return plan(direct.drags, direct.via)

  // Locked together: play the player's own moves backwards until a layout works. Each step back
  // is one tile going back the way it came (instant), or, for a move with no recorded way, a
  // search that the move itself proves can succeed, so it gets its own short budget even when
  // time is up. Each stop gets a quick look while there is time; after that it simply goes on
  // back to the oldest layout, which is on the route (the start, or a saved layout).
  let L = layout
  const back = []
  for (let j = history.length - 1; j >= 0; j--) {
    const step = retraceMove(rules, L, history[j], paths[j], rng, Math.max(until, Date.now() + 300))
    if (!step) return null
    back.push(...step)
    L = history[j]
    const route = onRoute(rules, L, solution)
    if (route) return plan([...back, ...route], 'retrace')
    if (Date.now() < until) {
      const rest = planFrom(rules, L, solution, rng, Math.min(until, Date.now() + 80), 2)
      if (rest) return plan([...back, ...rest.drags], 'retrace')
    }
  }
  return null
}
