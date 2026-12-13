// Level 1 "Free the Arrow": what a finger does to a tile. Pure maths, no React or Three.js, so
// it can be tested (arrowEscapeDrag.test.js). The 3D input layer (useTileInput.js) turns pointer
// events into tray points and calls these.
//
// Rules of play (spec: docs/puzzles/level-01-free-the-arrow.md, "Rules of play"):
// - One finger near a tile's middle slides it.
// - One finger near either end (the outer quarter of its length) turns it about its centre so
//   the grabbed end follows the finger. Moving the finger towards or away from the centre also
//   slides the tile along that line, so the grabbed point stays under the finger.
// - Two fingers move and twist it at once.
// - The tile never goes where it can't: every step is checked (rules.slideTile), and it slides
//   along whatever it hits.
// - The arrow dragged down near the slot straightens and lines up, so it can slide out.
//
// Points and poses are in tray millimetres (see arrowEscapeConfig.js).

import { TILES, TRAY, ARROW, UPRIGHT_TOLERANCE_DEG } from './arrowEscapeConfig.js'
import { tiltFromUpright, lerpPose } from './arrowEscapeLogic.js'

const D2R = Math.PI / 180

/** Grabs this close to a tile's end (as a share of its length, at each end) turn it. */
export const TURN_ZONE = 0.25
/** A touch this close to a tile (mm) still grabs it: fingers are bigger than the tiles' gaps. */
export const GRAB_SLOP_MM = 3
/** The arrow dragged down this close to upright and to the slot gets straightened and lined up. */
export const EXIT_ASSIST_TILT_DEG = 10
export const EXIT_ASSIST_X_MM = 5

export const SLOT_CENTRE_X = (TRAY.slot.x0 + TRAY.slot.x1) / 2

/** Wrap an angle difference into (-180, 180]. */
export function wrap180(deg) {
  const m = (((deg + 180) % 360) + 360) % 360 - 180
  return m === -180 ? 180 : m
}

/** A tray point in a tile's own frame: u along its long side, v across it. */
export function toLocal(pose, pt) {
  const c = Math.cos(pose[2] * D2R)
  const s = Math.sin(pose[2] * D2R)
  const dx = pt[0] - pose[0]
  const dy = pt[1] - pose[1]
  return [dx * c + dy * s, -dx * s + dy * c]
}

/** A point in a tile's own frame, back in the tray. */
export function toTray(pose, [u, v]) {
  const c = Math.cos(pose[2] * D2R)
  const s = Math.sin(pose[2] * D2R)
  return [pose[0] + u * c - v * s, pose[1] + u * s + v * c]
}

/** Signed distance (mm) from a tray point to tile i's rounded outline: negative inside. */
export function distanceToTile(rules, i, pose, pt) {
  const [u, v] = toLocal(pose, pt)
  const r = rules.radius
  const qx = Math.abs(u) - (TILES[i].length / 2 - r)
  const qy = Math.abs(v) - (TILES[i].width / 2 - r)
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

/** Which tile a touch at `pt` grabs: the nearest one within the slop, or -1 for none. */
export function hitTile(rules, layout, pt, slop = GRAB_SLOP_MM) {
  let best = -1
  let bestD = slop
  for (let i = 0; i < layout.length; i++) {
    const d = distanceToTile(rules, i, layout[i], pt)
    if (d <= bestD) {
      best = i
      bestD = d
    }
  }
  return best
}

/** 'turn' if the touch is in the outer quarter of the tile's length at either end, else 'slide'. */
export function grabMode(i, pose, pt) {
  const [u] = toLocal(pose, pt)
  return Math.abs(u) >= TILES[i].length * (0.5 - TURN_ZONE) ? 'turn' : 'slide'
}

/** Start a one-finger grab: remembers where on the tile the finger is. */
export function startGrab(i, pose, pt) {
  return { tile: i, mode: grabMode(i, pose, pt), local: toLocal(pose, pt), offset: [pt[0] - pose[0], pt[1] - pose[1]] }
}

/**
 * Where the tile wants to be for a finger at `pt`. `current` is where the tile actually is now
 * (it may have been held back by something).
 */
export function grabTarget(grab, current, pt) {
  if (grab.mode === 'slide') return [pt[0] - grab.offset[0], pt[1] - grab.offset[1], current[2]]
  // Turn: point the grabbed end at the finger (turning about the centre), then slide along that
  // line so the grabbed point sits under the finger. Too close to the centre to aim: just slide.
  const [u, v] = grab.local
  const dx = pt[0] - current[0]
  const dy = pt[1] - current[1]
  let angle = current[2]
  if (Math.hypot(dx, dy) > 8) {
    const aim = Math.atan2(dy, dx) / D2R - Math.atan2(v, u) / D2R
    angle = current[2] + wrap180(aim - current[2])
  }
  const g = toTray([0, 0, angle], [u, v])
  return [pt[0] - g[0], pt[1] - g[1], angle]
}

/** Start a two-finger grab (first finger at p1, second at p2) on a tile at `pose`. */
export function startTwist(i, pose, p1, p2) {
  return { tile: i, mode: 'twist', pose: pose.slice(), p1: p1.slice(), p2: p2.slice() }
}

/** Two fingers: the tile follows them as one rigid piece (the midpoint moves it, the twist turns it). */
export function twistTarget(twist, p1, p2) {
  const before = Math.atan2(twist.p2[1] - twist.p1[1], twist.p2[0] - twist.p1[0])
  const after = Math.atan2(p2[1] - p1[1], p2[0] - p1[0])
  const turn = wrap180((after - before) / D2R)
  const m0 = [(twist.p1[0] + twist.p2[0]) / 2, (twist.p1[1] + twist.p2[1]) / 2]
  const m1 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2]
  const c = Math.cos(turn * D2R)
  const s = Math.sin(turn * D2R)
  const rx = twist.pose[0] - m0[0]
  const ry = twist.pose[1] - m0[1]
  return [m1[0] + rx * c - ry * s, m1[1] + rx * s + ry * c, twist.pose[2] + turn]
}

/** The nearest upright angle (90 + k·180) to `angle`. */
export function nearestUpright(angle) {
  return 90 + Math.round((angle - 90) / 180) * 180
}

/**
 * The exit assist: the arrow pushed down into the bottom wall, nearly upright and near the slot,
 * gets straightened and lined up with the slot (the collision check still decides if it can).
 */
export function exitAssist(rules, i, current, target) {
  if (i !== ARROW) return target
  const [, ey] = rules.extents(i, target)
  const intoWall = target[1] + ey > rules.traySize - rules.gap
  if (!intoWall) return target
  if (tiltFromUpright(current[2]) > EXIT_ASSIST_TILT_DEG) return target
  if (Math.abs(current[0] - SLOT_CENTRE_X) > EXIT_ASSIST_X_MM) return target
  return [SLOT_CENTRE_X, target[1], nearestUpright(current[2])]
}

/** Is the arrow already in the slot (upright, and partly into the bottom wall)? */
export function arrowInSlot(rules, pose) {
  const [, ey] = rules.extents(ARROW, pose)
  return tiltFromUpright(pose[2]) <= UPRIGHT_TOLERANCE_DEG + 1e-9 && pose[1] + ey > rules.traySize - rules.gap + 0.2
}

/** Where the arrow ends up once it has slid all the way out (straight down, as it is). */
export function exitPose(rules, pose) {
  return [pose[0], rules.traySize + TRAY.wall + TILES[ARROW].length / 2 + 2, pose[2]]
}

/**
 * Move tile i towards `target` the way a finger pushes it: every step checked, sliding along
 * whatever it hits. If it can't turn because something is in the way, it is nudged away from
 * that while turning, the way a real tile pushed against a wall slides off it as you twist it.
 * Returns { pose, blocked, trail }: `trail` is every pose it stepped through, each one a checked
 * step from the one before (so it plays back, forwards or backwards, without touching anything).
 */
export function dragTile(rules, layout, i, target) {
  const trail = []
  let { pose, blocked } = rules.slideTile(layout, i, target, undefined, trail)
  const turnLeft = () => wrap180(target[2] - pose[2])
  if (!blocked || Math.abs(turnLeft()) < 0.25) return { pose, blocked, trail }
  // Turning is held up: turn in small steps, each with the smallest push that makes room.
  const start = pose.slice()
  for (let n = 0; n < 60 && Math.abs(turnLeft()) >= 0.25; n++) {
    const da = Math.sign(turnLeft()) * Math.min(0.5, Math.abs(turnLeft()))
    let best = null
    let bestD = Infinity
    for (let k = 0; k < 16; k++) {
      for (const push of [0, 0.15, 0.3]) {
        const next = [pose[0] + push * Math.cos((k * Math.PI) / 8), pose[1] + push * Math.sin((k * Math.PI) / 8), pose[2] + da]
        if (push === 0 && k > 0) continue
        if (!rules.moveValid(layout, i, pose, next)) continue
        const d = Math.hypot(target[0] - next[0], target[1] - next[1])
        if (d < bestD) {
          bestD = d
          best = next
        }
      }
    }
    if (!best || Math.hypot(best[0] - start[0], best[1] - start[1]) > 4) break // no room, or drifting off
    pose = best
    trail.push(pose)
  }
  // Then go on towards where the finger wants it, from the new spot.
  const again = rules.slideTile(layout.map((p, k) => (k === i ? pose : p)), i, target, undefined, trail)
  return { pose: again.pose, blocked: true, trail }
}

/**
 * A recorded path made short: few of its poses, joined by straight legs that are each checked,
 * so it still never touches anything. `poses` start after `start` (where the tile was); the last
 * pose is always kept. A drag's raw path has a pose every half millimetre, wiggles included; this
 * keeps the corners, so it is small to store and smooth to play back.
 */
export function simplifyPath(rules, layout, i, start, poses) {
  const out = []
  let from = start
  let k = 0
  while (k < poses.length) {
    // Go as far along as one straight leg can: all the way if it can, else search between the
    // next pose (always reachable: it is one checked step) and the end.
    let lo = k
    let hi = poses.length - 1
    if (rules.moveValid(layout, i, from, poses[hi])) lo = hi
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (rules.moveValid(layout, i, from, poses[mid])) lo = mid
      else hi = mid
    }
    out.push(poses[lo].slice())
    from = poses[lo]
    k = lo + 1
  }
  return out
}

/** Points along a list of poses, for gliding a tile along a path at a steady speed. */
export function pathDuration(poses, mmPerSecond = 60, degPerSecond = 90) {
  let t = 0
  for (let k = 1; k < poses.length; k++) {
    const p = poses[k - 1]
    const q = poses[k]
    t += Math.max(Math.hypot(q[0] - p[0], q[1] - p[1]) / mmPerSecond, Math.abs(q[2] - p[2]) / degPerSecond)
  }
  return t
}

/** The pose a fraction `f` (0–1) of the way along a path, by time at those speeds. */
export function poseAlongPath(poses, f, mmPerSecond = 60, degPerSecond = 90) {
  if (poses.length === 1 || f <= 0) return poses[0].slice()
  const total = pathDuration(poses, mmPerSecond, degPerSecond)
  if (f >= 1 || total === 0) return poses[poses.length - 1].slice()
  let t = f * total
  for (let k = 1; k < poses.length; k++) {
    const seg = pathDuration([poses[k - 1], poses[k]], mmPerSecond, degPerSecond)
    if (t <= seg) return lerpPose(poses[k - 1], poses[k], seg === 0 ? 1 : t / seg)
    t -= seg
  }
  return poses[poses.length - 1].slice()
}
