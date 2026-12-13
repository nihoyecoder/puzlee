// Tests for what a finger does to a tile (arrowEscapeDrag.js). Run with: npm run test
import { describe, it, expect } from 'vitest'
import { rules, copyLayout, tiltFromUpright } from './arrowEscapeLogic.js'
import { TRAY, TILES, ARROW, GAP } from './arrowEscapeConfig.js'
import {
  hitTile,
  grabMode,
  startGrab,
  grabTarget,
  startTwist,
  twistTarget,
  exitAssist,
  arrowInSlot,
  exitPose,
  dragTile,
  nearestUpright,
  wrap180,
  toTray,
  poseAlongPath,
  SLOT_CENTRE_X,
} from './arrowEscapeDrag.js'

const S = TRAY.size
const PARK = (n) => [-1e4 * (n + 1), -1e4, 0]
const only = (poses) => TILES.map((_, i) => (poses[i] ? poses[i].slice() : PARK(i)))
const close = (a, b, digits = 6) => a.forEach((v, k) => expect(v).toBeCloseTo(b[k], digits))

describe('grabbing', () => {
  const start = rules.startLayout()

  it('a touch grabs the tile under it, or a tile just next to it, and nothing on empty floor', () => {
    expect(hitTile(rules, start, [35.8, 9.55])).toBe(ARROW) // middle of the arrow
    expect(hitTile(rules, start, [35.8, 49.4])).toBe(2) // middle of orange 2
    expect(hitTile(rules, start, [72.5, 29.1])).toBe(1) // 1.2 mm right of orange 1: still grabs it
    expect(hitTile(rules, start, [85, 50])).toBe(-1) // the empty right-hand column
    expect(hitTile(rules, start, [35.8, 18.9])).toBe(ARROW) // in the 0.3 mm gap: the nearer tile
    expect(hitTile(rules, start, [35.8, 19.0])).toBe(1)
  })

  it('near the middle slides, in the outer quarter at either end turns', () => {
    const p = start[1]
    expect(grabMode(1, p, [p[0], p[1]])).toBe('slide')
    expect(grabMode(1, p, [p[0] + 17, p[1]])).toBe('slide')
    expect(grabMode(1, p, [p[0] + 18, p[1]])).toBe('turn')
    expect(grabMode(1, p, [p[0] - 30, p[1] + 5])).toBe('turn')
  })

  it('sliding: the tile keeps its angle and stays under the finger', () => {
    const pose = [50, 50, 30]
    const grab = startGrab(1, pose, [52, 51])
    close(grabTarget(grab, pose, [62, 41]), [60, 40, 30])
  })

  it('turning: the grabbed end follows the finger around the centre', () => {
    const pose = [50, 50, 0]
    const grab = startGrab(1, pose, [80, 50]) // 30 mm right of the centre
    // Finger swung 30° around the centre at the same distance: a pure turn.
    const pt = [50 + 30 * Math.cos(Math.PI / 6), 50 + 30 * Math.sin(Math.PI / 6)]
    close(grabTarget(grab, pose, pt), [50, 50, 30])
    // Finger pulled 5 mm further out along the tile: it slides 5 mm that way, no turn.
    close(grabTarget(grab, pose, [85, 50]), [55, 50, 0])
    // Whatever the target, the grabbed point lands under the finger.
    const t = grabTarget(grab, pose, [70, 70])
    close(toTray(t, grab.local), [70, 70])
  })

  it('turning never jumps a whole turn: the angle stays continuous past ±180°', () => {
    const pose = [50, 50, 170]
    const grab = startGrab(1, pose, toTray(pose, [30, 0]))
    const t = grabTarget(grab, pose, toTray([50, 50, 200], [30, 0]))
    expect(t[2]).toBeCloseTo(200, 6)
    expect(wrap180(190)).toBe(-170)
  })

  it('two fingers move and twist the tile as one piece', () => {
    const pose = [40, 60, 10]
    const tw = startTwist(1, pose, [30, 60], [50, 60])
    // Both fingers shifted by (5, -3): the tile shifts the same, no turn.
    close(twistTarget(tw, [35, 57], [55, 57]), [45, 57, 10])
    // Fingers turned 20° about their midpoint (40, 60): the tile turns 20° about that point.
    const a = (20 * Math.PI) / 180
    const t = twistTarget(tw, [40 - 10 * Math.cos(a), 60 - 10 * Math.sin(a)], [40 + 10 * Math.cos(a), 60 + 10 * Math.sin(a)])
    close(t, [40, 60, 30])
  })
})

describe('dragging with collisions', () => {
  it('a tile pushed into a wall stops at the wall, never past it', () => {
    const L = only({ 1: [50, 50, 0] })
    const { pose, blocked } = dragTile(rules, L, 1, [200, 50, 0])
    expect(blocked).toBe(true)
    expect(pose[0] + 35.5).toBeLessThanOrEqual(S - GAP + 1e-6)
    expect(pose[0] + 35.5).toBeGreaterThan(S - GAP - 0.05)
  })

  it('turning a tile that lies against a wall nudges it off the wall instead of sticking', () => {
    const L = only({ 1: [GAP + 35.5, 50, 0] }) // flat against the left wall
    const grab = startGrab(1, L[1], [GAP + 35.5 + 30, 50]) // right end
    // Swing the right end 25° down: turning about the centre alone would push the left
    // corners into the wall.
    const a = (25 * Math.PI) / 180
    const target = grabTarget(grab, L[1], [L[1][0] + 30 * Math.cos(a), 50 + 30 * Math.sin(a)])
    const { pose } = dragTile(rules, L, 1, target)
    expect(pose[2]).toBeGreaterThan(20)
    expect(rules.poseValid(L, 1, pose)).toBe(true)
  })

  it('every drag result is a valid layout, from the start layout, in any direction', () => {
    const start = rules.startLayout()
    for (const i of [0, 1, 2, 3]) {
      for (const target of [[90, 90, 0], [0, 0, 45], [50, 120, -90], [120, -20, 180]]) {
        const { pose } = dragTile(rules, start, i, target)
        const L = copyLayout(start)
        L[i] = pose
        expect(rules.layoutValid(L)).toBe(true)
      }
    }
  })
})

describe('the exit assist', () => {
  const floorY = S - GAP - 35.5

  it('only helps the arrow, nearly upright, near the slot, pushed into the bottom wall', () => {
    const near = [SLOT_CENTRE_X + 3, floorY - 1, 95]
    const down = [near[0], near[1] + 30, near[2]]
    expect(exitAssist(rules, ARROW, near, down)).toEqual([SLOT_CENTRE_X, down[1], 90])
    expect(exitAssist(rules, 1, near, down)).toEqual(down) // an orange: no help
    expect(exitAssist(rules, ARROW, [near[0], near[1], 120], down)).toEqual(down) // too tilted
    expect(exitAssist(rules, ARROW, [SLOT_CENTRE_X + 9, near[1], 92], down)).toEqual(down) // too far off
    expect(exitAssist(rules, ARROW, near, [near[0], near[1] - 5, 95])).toEqual([near[0], near[1] - 5, 95]) // not into the wall
    expect(nearestUpright(-85)).toBe(-90)
    expect(nearestUpright(265)).toBe(270)
  })

  it('a slightly crooked arrow dragged down over the slot straightens, enters the slot and can slide out', () => {
    // The video's final layout, but the arrow 2.5 mm off to the right and tilted 6°.
    const L = [
      [SLOT_CENTRE_X, floorY, 90],
      [GAP + 10, floorY, -90],
      [80, floorY, -90],
      [2 * GAP + 30, floorY, -90],
    ]
    const crooked = dragTile(rules, L, ARROW, [SLOT_CENTRE_X + 2.5, floorY - 3, 96]).pose
    L[ARROW] = crooked
    expect(rules.layoutValid(L)).toBe(true)
    expect(tiltFromUpright(crooked[2])).toBeGreaterThan(4)
    // Drag it straight down: without the assist it can't go in...
    const plain = dragTile(rules, L, ARROW, [crooked[0], crooked[1] + 40, crooked[2]]).pose
    expect(arrowInSlot(rules, plain)).toBe(false)
    // ...with it, it straightens, lines up and goes in.
    const target = exitAssist(rules, ARROW, crooked, [crooked[0], crooked[1] + 40, crooked[2]])
    const helped = dragTile(rules, L, ARROW, target).pose
    expect(arrowInSlot(rules, helped)).toBe(true)
    // From there it can slide straight out, and then the level is solved.
    expect(rules.moveValid(L, ARROW, helped, exitPose(rules, helped))).toBe(true)
    const out = copyLayout(L)
    out[ARROW] = exitPose(rules, helped)
    expect(rules.isSolved(out)).toBe(true)
  })
})

describe('gliding along a path (dev viewer, hints)', () => {
  it('starts at the first pose, ends at the last, and moves at a steady speed', () => {
    const path = [[0, 0, 0], [60, 0, 0], [60, 0, 90]] // 1 s of sliding, then 1 s of turning
    close(poseAlongPath(path, 0), [0, 0, 0])
    close(poseAlongPath(path, 0.25), [30, 0, 0])
    close(poseAlongPath(path, 0.75), [60, 0, 45])
    close(poseAlongPath(path, 1), [60, 0, 90])
  })
})
