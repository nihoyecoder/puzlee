// Level 1 "Free the Arrow": the rules as pure geometry. No React, no Three.js, no physics engine.
//
// - Tiles are rounded rectangles that slide and turn on the tray floor (2D, top-down).
// - A layout is valid when every tile is inside the tray and every pair of surfaces is at least
//   `gap` apart. Only the gold arrow may enter the exit slot, and only standing upright.
// - Every movement is cut into steps of at most STEP_MM / STEP_DEG, and every step is checked,
//   so a tile can never tunnel through another one.
// - Solved = the arrow is fully outside the tray (past the whole bottom wall).
//
// Units and pose format: see arrowEscapeConfig.js. A pose is [x, y, angleDeg]; a layout is an
// array of poses, one per tile, in TILES order.

import {
  TRAY,
  TILES,
  ARROW,
  GAP,
  CORNER_RADIUS,
  STEP_MM,
  STEP_DEG,
  UPRIGHT_TOLERANCE_DEG,
  MOVE_MIN_MM,
  MOVE_MIN_DEG,
} from './arrowEscapeConfig.js'

const D2R = Math.PI / 180
const EPS = 1e-6

/** How far a pose is from upright, in degrees (0–90). */
export function tiltFromUpright(angleDeg) {
  const m = ((((angleDeg - 90) % 180) + 180) % 180)
  return Math.min(m, 180 - m)
}

/** Number of checked steps needed to go from pose p to pose q. */
export function stepCount(p, q) {
  const d = Math.hypot(q[0] - p[0], q[1] - p[1])
  const da = Math.abs(q[2] - p[2])
  return Math.max(1, Math.ceil(d / STEP_MM - 1e-9), Math.ceil(da / STEP_DEG - 1e-9))
}

export function lerpPose(p, q, t) {
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]
}

export function copyLayout(layout) {
  return layout.map((p) => p.slice())
}

/** How much a tile moved between two poses: centre distance (mm) and turn (degrees). */
export function poseChange(p, q) {
  return { mm: Math.hypot(q[0] - p[0], q[1] - p[1]), deg: Math.abs(q[2] - p[2]) }
}

export function isMeaningfulChange(p, q) {
  const c = poseChange(p, q)
  return c.mm > MOVE_MIN_MM || c.deg > MOVE_MIN_DEG
}

/**
 * Build the rule set for a given gap, corner radius and tray size. The game uses the defaults
 * from the config; the offline tools can try other values to compare (for example the measured
 * 98 mm tray in tools/checkArrowEscapeAngles.mjs).
 */
export function createRules({ gap = GAP, radius = CORNER_RADIUS, traySize = TRAY.size } = {}) {
  const S = traySize
  const WALL = TRAY.wall
  const { x0: SLOT_X0, x1: SLOT_X1 } = TRAY.slot
  // A rounded rectangle is an inner rectangle grown by a disc of `radius`.
  const shapes = TILES.map((t) => {
    const hx = t.length / 2 - radius
    const hy = t.width / 2 - radius
    return { hx, hy, bound: Math.hypot(hx, hy), isArrow: t.kind === 'arrow' }
  })
  const PAIR_MIN = gap + 2 * radius // minimum distance between two inner rectangles

  // Scratch buffers (the rules are called millions of times by the solver).
  const ca = new Float64Array(8)
  const cb = new Float64Array(8)

  function corners(i, p, out) {
    const { hx, hy } = shapes[i]
    const c = Math.cos(p[2] * D2R)
    const s = Math.sin(p[2] * D2R)
    const ux = c * hx, uy = s * hx // half long side
    const vx = -s * hy, vy = c * hy // half short side
    out[0] = p[0] + ux + vx; out[1] = p[1] + uy + vy
    out[2] = p[0] - ux + vx; out[3] = p[1] - uy + vy
    out[4] = p[0] - ux - vx; out[5] = p[1] - uy - vy
    out[6] = p[0] + ux - vx; out[7] = p[1] + uy - vy
    return out
  }

  /** Half-extents of the whole rounded tile along x and y. */
  function extents(i, p) {
    const { hx, hy } = shapes[i]
    const c = Math.abs(Math.cos(p[2] * D2R))
    const s = Math.abs(Math.sin(p[2] * D2R))
    return [c * hx + s * hy + radius, s * hx + c * hy + radius]
  }

  // x-range of the part of the arrow that lies across the bottom wall (the slot's sides).
  function slotBandOk(i, p) {
    const ylo = S - gap - radius
    const yhi = S + WALL + gap + radius
    corners(i, p, ca)
    let minX = Infinity
    let maxX = -Infinity
    for (let k = 0; k < 4; k++) {
      const ax = ca[2 * k], ay = ca[2 * k + 1]
      const bx = ca[(2 * k + 2) % 8], by = ca[(2 * k + 3) % 8]
      if (ay >= ylo && ay <= yhi) {
        if (ax < minX) minX = ax
        if (ax > maxX) maxX = ax
      }
      for (const yl of [ylo, yhi]) {
        if ((ay - yl) * (by - yl) < 0) {
          const x = ax + ((bx - ax) * (yl - ay)) / (by - ay)
          if (x < minX) minX = x
          if (x > maxX) maxX = x
        }
      }
    }
    if (minX === Infinity) return true // nothing in the wall band
    return minX - radius >= SLOT_X0 + gap - EPS && maxX + radius <= SLOT_X1 - gap + EPS
  }

  /** Is the tile inside the tray (or, for the arrow, legally inside / past the slot)? */
  function inTray(i, p) {
    const [ex, ey] = extents(i, p)
    if (p[0] - ex < gap - EPS || p[0] + ex > S - gap + EPS || p[1] - ey < gap - EPS) return false
    if (p[1] + ey <= S - gap + EPS) return true
    // It reaches into the bottom wall: only the upright arrow, lined up with the slot.
    if (!shapes[i].isArrow) return false
    if (tiltFromUpright(p[2]) > UPRIGHT_TOLERANCE_DEG + EPS) return false
    return slotBandOk(i, p)
  }

  // Distance between two convex quads that do not overlap: min vertex–edge distance.
  function quadDistance(a, b) {
    let best = Infinity
    for (let pass = 0; pass < 2; pass++) {
      const P = pass === 0 ? a : b
      const Q = pass === 0 ? b : a
      for (let k = 0; k < 4; k++) {
        const px = P[2 * k], py = P[2 * k + 1]
        for (let e = 0; e < 4; e++) {
          const ax = Q[2 * e], ay = Q[2 * e + 1]
          const bx = Q[(2 * e + 2) % 8], by = Q[(2 * e + 3) % 8]
          const dx = bx - ax, dy = by - ay
          let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)
          t = t < 0 ? 0 : t > 1 ? 1 : t
          const qx = ax + t * dx - px, qy = ay + t * dy - py
          const d2 = qx * qx + qy * qy
          if (d2 < best) best = d2
        }
      }
    }
    return Math.sqrt(best)
  }

  /**
   * Signed clearance between two tiles' surfaces, in mm (negative = overlapping).
   * Returns early with a lower bound once it is clearly above `need`.
   */
  function pairClearance(i, p, j, q, need = Infinity) {
    const A = shapes[i], B = shapes[j]
    const dx = q[0] - p[0], dy = q[1] - p[1]
    const centre = Math.hypot(dx, dy)
    const roughly = centre - A.bound - B.bound - 2 * radius
    if (roughly >= need) return roughly
    // Separating-axis test on the inner rectangles (each axis gives a lower bound on distance).
    const ac = Math.cos(p[2] * D2R), as = Math.sin(p[2] * D2R)
    const bc = Math.cos(q[2] * D2R), bs = Math.sin(q[2] * D2R)
    const axes = [ac, as, -as, ac, bc, bs, -bs, bc]
    let maxSep = -Infinity
    for (let k = 0; k < 4; k++) {
      const nx = axes[2 * k], ny = axes[2 * k + 1]
      const ra = A.hx * Math.abs(ac * nx + as * ny) + A.hy * Math.abs(-as * nx + ac * ny)
      const rb = B.hx * Math.abs(bc * nx + bs * ny) + B.hy * Math.abs(-bs * nx + bc * ny)
      const sep = Math.abs(dx * nx + dy * ny) - ra - rb
      if (sep > maxSep) maxSep = sep
    }
    if (maxSep - 2 * radius >= need) return maxSep - 2 * radius
    if (maxSep < 0) return maxSep - 2 * radius // inner rectangles overlap
    corners(i, p, ca)
    corners(j, q, cb)
    return quadDistance(ca, cb) - 2 * radius
  }

  function pairClear(i, p, j, q) {
    return pairClearance(i, p, j, q, gap) >= gap - EPS
  }

  /** Can tile i sit at pose p, with every other tile where `layout` has it? */
  function poseValid(layout, i, p) {
    if (!inTray(i, p)) return false
    for (let j = 0; j < layout.length; j++) {
      if (j !== i && !pairClear(i, p, j, layout[j])) return false
    }
    return true
  }

  function layoutValid(layout) {
    for (let i = 0; i < layout.length; i++) {
      if (!inTray(i, layout[i])) return false
      for (let j = i + 1; j < layout.length; j++) {
        if (!pairClear(i, layout[i], j, layout[j])) return false
      }
    }
    return true
  }

  /** Smallest surface clearance in a layout, with the pair (for reports). */
  function minClearance(layout) {
    let best = { mm: Infinity, pair: null }
    for (let i = 0; i < layout.length; i++) {
      for (let j = i + 1; j < layout.length; j++) {
        const c = pairClearance(i, layout[i], j, layout[j])
        if (c < best.mm) best = { mm: c, pair: [TILES[i].id, TILES[j].id] }
      }
    }
    return best
  }

  /** Check every step of moving tile i from pose `from` to pose `to`. */
  function moveValid(layout, i, from, to) {
    const n = stepCount(from, to)
    for (let k = 1; k <= n; k++) {
      if (!poseValid(layout, i, lerpPose(from, to, k / n))) return false
    }
    return true
  }

  /** Check a whole single-tile path (a list of poses, starting where the tile is now). */
  function pathValid(layout, i, poses) {
    let from = layout[i]
    for (const to of poses) {
      if (!moveValid(layout, i, from, to)) return false
      from = to
    }
    return true
  }

  /** Several tiles moving at once (used only by the offline solver to plan joint motions). */
  function jointMoveValid(layout, moving, from, to) {
    let n = 1
    for (let m = 0; m < moving.length; m++) n = Math.max(n, stepCount(from[m], to[m]))
    const probe = layout.slice()
    for (let k = 1; k <= n; k++) {
      for (let m = 0; m < moving.length; m++) probe[moving[m]] = lerpPose(from[m], to[m], k / n)
      for (let m = 0; m < moving.length; m++) {
        if (!poseValid(probe, moving[m], probe[moving[m]])) return false
      }
    }
    return true
  }

  function isSolved(layout) {
    const p = layout[ARROW]
    const [, ey] = extents(ARROW, p)
    return p[1] - ey >= S + WALL - EPS
  }

  /** The start layout (frame 10_START): all flat against the left wall, arrow on top. */
  function startLayout() {
    const x = gap + TILES[0].length / 2
    let top = gap
    return TILES.map((t) => {
      const y = top + t.width / 2
      top += t.width + gap
      return [x, y, 0]
    })
  }

  /**
   * Interactive drag: move tile i towards `target` one checked step at a time. When a step is
   * blocked it tries to slide along whatever it hit (the push bent sideways, or the turn and the
   * slide on their own) instead of sticking. Stops at the last valid pose.
   * Pass an array as `trail` to get every pose it stepped through: each is one checked step from
   * the one before, so the trail can be played back, forwards or backwards (undo, hints).
   */
  function slideTile(layout, i, target, maxSteps = 4000, trail = null) {
    let cur = layout[i].slice()
    let blocked = false
    // Distance still to go (turning 1° counts like moving 0.6 mm: roughly what a tile's end moves).
    const remaining = (p) => Math.hypot(target[0] - p[0], target[1] - p[1]) + Math.abs(target[2] - p[2]) * 0.6
    for (let n = 0; n < maxSteps; n++) {
      const before = remaining(cur)
      if (before < 1e-9) break
      const dx = target[0] - cur[0]
      const dy = target[1] - cur[1]
      const da = target[2] - cur[2]
      // Ways to go: straight at the target, or the push bent sideways (projected onto directions
      // 20°–80° off), with and without the turn, or the turn and the slide on their own.
      const wishes = [[dx, dy, da]]
      for (const deg of [20, -20, 40, -40, 60, -60, 80, -80]) {
        const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R)
        const px = (dx * c - dy * s) * c
        const py = (dx * s + dy * c) * c
        wishes.push([px, py, da], [px, py, 0])
      }
      wishes.push([dx, dy, 0], [0, 0, da], [dx, 0, 0], [0, dy, 0], [dx, 0, da], [0, dy, da])
      // Take one checked step (≤ STEP_MM / STEP_DEG) along each, best progress first.
      const options = wishes
        .map((w, k) => {
          const end = [cur[0] + w[0], cur[1] + w[1], cur[2] + w[2]]
          const next = lerpPose(cur, end, 1 / stepCount(cur, end))
          return { k, next, gain: before - remaining(next) }
        })
        .filter((o) => o.gain > 1e-9)
        .sort((a, b) => b.gain - a.gain || a.k - b.k)
      // The most direct step blocked? First creep up to contact (halving the step), so the tile
      // comes to rest right against what it hit instead of up to a step short.
      if (options.length && !poseValid(layout, i, options[0].next)) {
        let lo = 0
        let hi = 1
        for (let b = 0; b < 10; b++) {
          const mid = (lo + hi) / 2
          if (poseValid(layout, i, lerpPose(cur, options[0].next, mid))) lo = mid
          else hi = mid
        }
        if (lo > 0) {
          const next = lerpPose(cur, options[0].next, lo)
          if (before - remaining(next) > 1e-6) {
            blocked = true
            cur = next
            trail?.push(cur)
            continue
          }
        }
      }
      const pick = options.find((o) => poseValid(layout, i, o.next))
      if (!pick) {
        blocked = true
        break
      }
      if (pick.k !== 0) blocked = true
      cur = pick.next
      trail?.push(cur)
    }
    return { pose: cur, blocked }
  }

  return {
    gap,
    radius,
    traySize: S,
    shapes,
    extents,
    inTray,
    pairClearance,
    poseValid,
    layoutValid,
    minClearance,
    moveValid,
    pathValid,
    jointMoveValid,
    isSolved,
    startLayout,
    slideTile,
  }
}

/** The rules the game plays by (config defaults). */
export const rules = createRules()

// ---------------------------------------------------------------------------------------------
// Game state: pure functions that return a new game object.

// A game: { layout, history, paths, moves, hintsUsed, solved }.
// - history: the layout before each counted move, oldest first (Undo goes back through it).
// - paths: for each of those moves, the path its tile took ({ tile, poses }, poses after the
//   start), or null if unknown. Played backwards it undoes the move without touching anything,
//   which Undo and the hints use.
export function createGame(r = rules) {
  return { layout: r.startLayout(), history: [], paths: [], moves: 0, hintsUsed: 0, solved: false }
}

/** The game's move paths, one per history entry (null where unknown). */
function pathsFor(game) {
  const paths = (game.paths ?? []).slice(0, game.history.length)
  while (paths.length < game.history.length) paths.push(null)
  return paths
}

/**
 * Finish a drag: the layout after the drag replaces the current one. It counts as a move only if
 * some tile changed by more than MOVE_MIN_MM or MOVE_MIN_DEG. `path` is the path the tile took.
 */
export function endDrag(game, layoutAfter, r = rules, path = null) {
  if (game.solved) return game
  const counted = layoutAfter.some((p, i) => isMeaningfulChange(game.layout[i], p))
  if (!counted) return { ...game, layout: copyLayout(layoutAfter) }
  return {
    ...game,
    layout: copyLayout(layoutAfter),
    history: [...game.history, copyLayout(game.layout)],
    paths: [...pathsFor(game), path],
    moves: game.moves + 1,
    solved: r.isSolved(layoutAfter),
  }
}

/** Play a drag from solution.json (or a hint): every step is checked. Throws if it collides. */
export function applyDrag(game, drag, r = rules) {
  const i = typeof drag.tile === 'number' ? drag.tile : TILES.findIndex((t) => t.id === drag.tile)
  if (i < 0) throw new Error(`Unknown tile ${drag.tile}`)
  if (!r.pathValid(game.layout, i, drag.poses)) throw new Error(`Drag of ${TILES[i].id} collides`)
  const after = copyLayout(game.layout)
  after[i] = drag.poses[drag.poses.length - 1].slice()
  return endDrag(game, after, r, { tile: i, poses: drag.poses.map((p) => p.slice()) })
}

/**
 * Undo the last counted move. It takes that move off the count; it is not a move itself. Right
 * after a Reset (no moves since), it brings back the game as it was before the Reset.
 */
export function undo(game) {
  if (game.solved) return game
  if (game.history.length === 0) return game.beforeReset ? { ...game.beforeReset, hintsUsed: game.hintsUsed } : game
  const history = game.history.slice(0, -1)
  const paths = pathsFor(game).slice(0, history.length)
  return { ...game, layout: copyLayout(game.history[game.history.length - 1]), history, paths, moves: game.moves - 1 }
}

/** Is the game at its start: no moves, and no tile moved enough to count? */
export function atStart(game, r = rules) {
  const start = r.startLayout()
  return game.history.length === 0 && !game.layout.some((p, i) => isMeaningfulChange(start[i], p))
}

/**
 * Back to the start layout with 0 moves. Hints used are remembered for the completion sheet, and
 * the game as it was is kept, so Undo can bring it back. Already at the start: nothing changes.
 */
export function reset(game, r = rules) {
  const start = r.startLayout()
  const exactly = game.layout.every((p, i) => p.every((v, k) => v === start[i][k]))
  if (game.history.length === 0 && exactly) return game
  // Only nudges too small to count since the start: line the tiles up again, nothing to undo.
  const keep = atStart(game, r) ? game.beforeReset : game
  return { ...createGame(r), hintsUsed: game.hintsUsed, beforeReset: keep }
}
