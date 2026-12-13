// Tests for Level 1 "Free the Arrow" (spec: docs/puzzles/level-01-free-the-arrow.md).
// Run with: npm run test
import { describe, it, expect } from 'vitest'
import {
  rules,
  createGame,
  endDrag,
  applyDrag,
  undo,
  reset,
  atStart,
  tiltFromUpright,
  copyLayout,
} from './arrowEscapeLogic.js'
import { TRAY, TILES, ARROW, GAP, CORNER_RADIUS } from './arrowEscapeConfig.js'
import solution from './solution.json'

const S = TRAY.size
const G = GAP
const ORANGES = [1, 2, 3]
const PARKED = (n) => [-1e4 * (n + 1), -1e4, 0] // far outside the tray: out of the way
const EXIT_Y = S + TRAY.wall + TILES[ARROW].length / 2 + 0.5 // arrow centre once it is fully out

/** A layout with only the given tiles in the tray; every other tile is parked far away. */
function only(poses) {
  return TILES.map((_, i) => (poses[i] ? poses[i].slice() : PARKED(i)))
}

/** Where tile i's lowest point is (y grows downward). */
const bottomOf = (i, p) => p[1] + rules.extents(i, p)[1]

// The video's final layout (40_FINAL_LAYOUT): orange, orange, arrow, orange, all upright on the floor.
const ON_FLOOR_Y = S - G - TILES[1].length / 2
const SLOT_CENTRE = (TRAY.slot.x0 + TRAY.slot.x1) / 2
function finalLayout(arrowX = SLOT_CENTRE) {
  return [
    [arrowX, ON_FLOOR_Y, 90], // arrow
    [G + 10, ON_FLOOR_Y, -90], // orange 1, against the left wall
    [80, ON_FLOOR_Y, -90], // orange 2, right of the arrow
    [2 * G + 20 + 10, ON_FLOOR_Y, -90], // orange 3, against orange 1
  ]
}

describe('sizes (owner decision 2026-12-13)', () => {
  it('uses the 101 mm tray, the measured tiles, gap 0.3 and corner radius 1.5', () => {
    expect(S).toBe(101)
    expect(TILES.map((t) => [t.id, t.length, t.width])).toEqual([
      ['arrow', 71, 18.5],
      ['orange1', 71, 20],
      ['orange2', 71, 20],
      ['orange3', 71, 20],
    ])
    expect([GAP, CORNER_RADIUS]).toEqual([0.3, 1.5])
    expect(TRAY.slot).toEqual({ x0: 41.0, x1: 60.5 })
  })
})

describe('start layout (10_START)', () => {
  it('is valid: all flat against the left wall, arrow on top, stacked with 0.3 mm gaps', () => {
    const start = rules.startLayout()
    expect(rules.layoutValid(start)).toBe(true)
    for (const [i, p] of start.entries()) {
      expect(p[2]).toBe(0)
      expect(p[0] - rules.extents(i, p)[0]).toBeCloseTo(G, 9) // touching the left wall (at the gap)
    }
    expect(start[ARROW][1] - rules.extents(ARROW, start[ARROW])[1]).toBeCloseTo(G, 9) // arrow on top
    expect(rules.minClearance(start).mm).toBeCloseTo(G, 9)
    expect(rules.isSolved(start)).toBe(false)
  })
})

describe('not too easy', () => {
  it('from the start layout, the arrow cannot get out without first moving oranges', () => {
    // Search every pose the arrow can reach on its own (oranges held still): a grid of 0.5 mm and 1°
    // around the start pose, 26 neighbours per pose, every step checked by the game's own rules.
    const start = rules.startLayout()
    const s = start[ARROW]
    const key = (i, j, k) => `${i},${j},${k}`
    const pose = (i, j, k) => [s[0] + i * 0.5, s[1] + j * 0.5, s[2] + k]
    const seen = new Set([key(0, 0, 0)])
    const queue = [[0, 0, 0]]
    const reached = []
    while (queue.length) {
      const [i, j, k] = queue.shift()
      const p = pose(i, j, k)
      reached.push(p)
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          for (let c = -1; c <= 1; c++) {
            if (!a && !b && !c) continue
            const id = key(i + a, j + b, k + c)
            if (seen.has(id)) continue
            if (rules.moveValid(start, ARROW, p, pose(i + a, j + b, k + c))) {
              seen.add(id)
              queue.push([i + a, j + b, k + c])
            }
          }
        }
      }
      if (seen.size > 100000) break // would mean the arrow is loose: the asserts below fail
    }
    // It can only slide sideways along its own row: never turn, never drop, never reach the slot.
    expect(reached.length).toBeLessThan(100)
    expect(reached.every((p) => p[2] === 0 && p[1] === s[1])).toBe(true)
    expect(reached.some((p) => tiltFromUpright(p[2]) <= 45)).toBe(false)
    expect(reached.some((p) => bottomOf(ARROW, p) > S - G)).toBe(false)
  })

  // The arrow standing upright over the slot, ready to slide out (centre lined up, ±2° tilt allowed).
  const READY = [50.55, SLOT_CENTRE, 50.95].map((x) => [x, ON_FLOOR_Y, 90])

  it('with the arrow upright over the slot, no orange can be beside it or under it in its column', () => {
    // Points around an orange's rounded outline, every 0.5 mm or so.
    const outline = (p) => {
      const { hx, hy } = rules.shapes[1]
      const r = rules.radius
      const c = Math.cos((p[2] * Math.PI) / 180)
      const s = Math.sin((p[2] * Math.PI) / 180)
      const pts = []
      const add = (u, v) => pts.push([p[0] + u * c - v * s, p[1] + u * s + v * c])
      for (let u = -hx; u <= hx; u += 0.5) add(u, hy + r), add(u, -hy - r)
      for (let v = -hy; v <= hy; v += 0.5) add(hx + r, v), add(-hx - r, v)
      for (const [cu, cv] of [[hx, hy], [-hx, hy], [-hx, -hy], [hx, -hy]]) {
        for (let t = 0; t < 360; t += 10) add(cu + r * Math.cos((t * Math.PI) / 180), cv + r * Math.sin((t * Math.PI) / 180))
      }
      return pts
    }
    expect(READY.length).toBeGreaterThan(0)
    let deepest = -Infinity
    let validOranges = 0
    for (const arrow of READY) {
      const [aex, aey] = rules.extents(ARROW, arrow)
      const arrowTop = arrow[1] - aey
      const [colX0, colX1] = [arrow[0] - aex, arrow[0] + aex] // the arrow's own column
      // Every orange pose on a 1.5 mm, 5° grid that fits beside this arrow (the orange's own
      // walls and the arrow are the only things in the tray).
      for (let x = 0; x <= S; x += 1.5) {
        for (let y = 0; y <= S; y += 1.5) {
          for (let a = -90; a < 90; a += 5) {
            const p = [x, y, a]
            if (!rules.poseValid(only({ [ARROW]: arrow, 1: p }), 1, p)) continue
            validOranges++
            const [ex, ey] = rules.extents(1, p)
            if (p[0] + ex <= colX0 || p[0] - ex >= colX1 || p[1] + ey <= arrowTop) continue
            // How far does any part of it reach below the arrow's top, inside the slot's column?
            for (const [px, py] of outline(p)) {
              if (px > colX0 && px < colX1) deepest = Math.max(deepest, py - arrowTop)
            }
          }
        }
      }
    }
    expect(validOranges).toBeGreaterThan(1000) // the search really looked
    // Nothing below the arrow's top beyond the tiny pockets at its rounded corners.
    expect(deepest).toBeLessThanOrEqual(0.5)
    // ...but the column above the arrow is free: one orange can lie flat on top ("orange on top").
    const onTop = [G + 35.5 + 5, G + 10, 0]
    expect(rules.poseValid(only({ [ARROW]: READY[0], 1: onTop }), 1, onTop)).toBe(true)
  })

  it('all three oranges must leave their start rows before the arrow can stand upright over the slot', () => {
    // The arrow upright over the slot at any height (not only on the floor), lined up, ±2° tilt.
    const upright = []
    for (let y = G + 35.5; y <= ON_FLOOR_Y + 1e-9; y += 2) {
      for (const x of [50.55, 50.95]) {
        for (const a of [88, 90, 92]) {
          const p = [x, Math.min(y, ON_FLOOR_Y), a]
          if (rules.poseValid(only({ [ARROW]: p }), ARROW, p)) upright.push(p)
        }
      }
    }
    expect(upright.length).toBeGreaterThan(30)
    const start = rules.startLayout()
    const fits = [] // an orange still in its row while the arrow stands over the slot: must stay empty
    for (const k of ORANGES) {
      // "Still in its start row": lying flat (tilted up to 5°), anywhere along the row, and moved
      // up or down by less than half its width (up to 9.5 mm).
      let checked = 0
      for (let dy = -9.5; dy <= 9.5; dy += 0.5) {
        for (let x = G + 35.5; x <= S - G - 35.5 + 1e-9; x += 2) {
          for (let a = -5; a <= 5; a++) {
            const p = [x, start[k][1] + dy, a]
            if (!rules.poseValid(only({ [k]: p }), k, p)) continue // not even inside the tray
            checked++
            for (const arrow of upright) {
              // (The orange's own check covers the arrow: the arrow alone is already known to fit.)
              if (rules.poseValid(only({ [ARROW]: arrow, [k]: p }), k, p)) fits.push([TILES[k].id, p, arrow])
            }
          }
        }
      }
      expect(checked).toBeGreaterThan(1000)
    }
    expect(fits.slice(0, 3)).toEqual([])
    // How close this is: the top orange has to rise about 10 mm. Moved 10 mm up, lying flat,
    // it just clears the arrow standing on the floor (that's the "orange on top" ending).
    const raised = [start[1][0], start[1][1] - 10, 0]
    expect(rules.poseValid(only({ [ARROW]: [SLOT_CENTRE, ON_FLOOR_Y, 90], 1: raised }), 1, raised)).toBe(true)
  }, 60000)
})

describe('the slot', () => {
  it('the final upright layout puts the arrow over the slot, and it slides out', () => {
    const layout = finalLayout()
    expect(rules.layoutValid(layout)).toBe(true)
    const out = [SLOT_CENTRE, EXIT_Y, 90]
    expect(rules.pathValid(layout, ARROW, [out])).toBe(true)
    layout[ARROW] = out
    expect(rules.isSolved(layout)).toBe(true)
  })

  it('the arrow passes only when lined up with the slot', () => {
    // The arrow (18.5 wide) must stay 0.3 mm clear of both sides of the 19.5 mm slot: its centre
    // can be from 50.55 to 50.95. Half a millimetre further either way and it is blocked.
    for (const x of [50.55, 50.95]) {
      expect(rules.pathValid(finalLayout(x), ARROW, [[x, EXIT_Y, 90]])).toBe(true)
    }
    for (const x of [50.45, 51.05, SLOT_CENTRE - 2, SLOT_CENTRE + 2]) {
      expect(rules.pathValid(finalLayout(x), ARROW, [[x, EXIT_Y, 90]])).toBe(false)
    }
  })

  it('the arrow cannot pass through the slot unless it is upright (within 2°)', () => {
    // Slide the arrow along its own length, lined up so its axis crosses the middle of the wall
    // at the slot's centre. (A tilted arrow pushed straight down would jam in the 5 mm wall, as a
    // real one does; the game straightens it when it is dragged down over the slot.)
    const axisExit = (a) => {
      const c = Math.cos((a * Math.PI) / 180)
      const s = Math.sin((a * Math.PI) / 180)
      const cy = ON_FLOOR_Y - 3
      const cx = SLOT_CENTRE - (S + TRAY.wall / 2 - cy) * (c / s)
      const d = (EXIT_Y + 3 - cy) / s
      const from = [cx, cy, a]
      const to = [cx + c * d, cy + s * d, a]
      const layout = only({ [ARROW]: from })
      expect(rules.poseValid(layout, ARROW, from)).toBe(true)
      return rules.pathValid(layout, ARROW, [to]) && rules.isSolved(only({ [ARROW]: to }))
    }
    for (const tilt of [0, 1.5, -1.5, 2, -2]) expect(axisExit(90 + tilt)).toBe(true)
    for (const tilt of [2.5, -2.5, 5, -10, 30]) expect(axisExit(90 + tilt)).toBe(false)
    // Pushed straight down while tilted (or lying flat), it stops on the floor.
    for (const tilt of [2.5, -2.5, 5, -10, 30, 90]) {
      const a = 90 + tilt
      const p = [SLOT_CENTRE, 40, a]
      const layout = only({ [ARROW]: p })
      expect(rules.pathValid(layout, ARROW, [[SLOT_CENTRE, EXIT_Y, a]])).toBe(false)
      const { pose } = rules.slideTile(layout, ARROW, [SLOT_CENTRE, EXIT_Y, a])
      expect(bottomOf(ARROW, pose)).toBeLessThanOrEqual(S - G + 1e-6)
    }
  })

  it('orange tiles can never pass through the slot', () => {
    for (const i of ORANGES) {
      // Upright, perfectly centred over the slot: it still stops on the floor (20 > 19.5).
      const p = [SLOT_CENTRE, ON_FLOOR_Y, 90]
      const layout = only({ [i]: p })
      expect(rules.poseValid(layout, i, p)).toBe(true)
      expect(rules.pathValid(layout, i, [[SLOT_CENTRE, EXIT_Y, 90]])).toBe(false)
      const { pose, blocked } = rules.slideTile(layout, i, [SLOT_CENTRE, EXIT_Y, 90])
      expect(blocked).toBe(true)
      expect(bottomOf(i, pose)).toBeCloseTo(S - G, 6)
      // And no pose at all that reaches past the floor is allowed, at any angle or position.
      for (let x = 30; x <= 70; x += 0.5) {
        for (let a = 0; a < 180; a += 3) {
          const q = [x, 0, a]
          q[1] = S - G - rules.extents(i, q)[1] + 0.05 // 0.05 mm into the wall or slot
          expect(rules.poseValid(only({ [i]: q }), i, q)).toBe(false)
        }
      }
    }
  })
})

describe('collisions', () => {
  it('keeps every surface at least 0.3 mm apart', () => {
    const start = rules.startLayout()
    const nudged = copyLayout(start)
    nudged[1][1] -= 0.01 // orange 1 a hair closer to the arrow
    expect(rules.layoutValid(nudged)).toBe(false)
    const overlap = copyLayout(start)
    overlap[1] = start[ARROW].slice()
    expect(rules.layoutValid(overlap)).toBe(false)
  })

  it('a tile can never tunnel through another, even in one big jump', () => {
    const layout = only({ 1: [50, 50, 0], 2: [50, 20, 0] })
    const target = [50, 80, 0]
    expect(rules.poseValid(layout, 2, target)).toBe(true) // the landing spot is free...
    expect(rules.moveValid(layout, 2, layout[2], target)).toBe(false) // ...but the way there is not
  })

  it('a blocked drag slides along the wall instead of sticking', () => {
    const start = rules.startLayout()
    // Drag the base orange down and to the right, past the floor: it stops on the floor and
    // keeps sliding right to follow the finger.
    const { pose, blocked } = rules.slideTile(start, 3, [60, 130, 0])
    expect(blocked).toBe(true)
    expect(pose[0]).toBeCloseTo(60, 3)
    expect(bottomOf(3, pose)).toBeCloseTo(S - G, 2) // resting on the floor, within 0.005 mm
    expect(pose[2]).toBeCloseTo(0, 6)
  })
})

describe('game state', () => {
  const corner = [S - G - 35.5, S - G - 10, 0] // base orange in the bottom-right corner

  it('counts a drag as a move only if a tile changed by more than 0.5 mm or 2°', () => {
    const game = createGame()
    const moved = (dx, da) => {
      const after = copyLayout(game.layout)
      after[3] = [after[3][0] + dx, after[3][1], after[3][2] + da]
      return endDrag(game, after).moves
    }
    expect(moved(0.4, 0)).toBe(0)
    expect(moved(0.6, 0)).toBe(1)
    expect(moved(0, 1.5)).toBe(0)
    expect(moved(0, 2.5)).toBe(1)
  })

  it('plays a drag only if every step is clear', () => {
    let game = createGame()
    game = applyDrag(game, { tile: 'orange3', poses: [[corner[0], rules.startLayout()[3][1], 0], corner] })
    expect(game.moves).toBe(1)
    expect(game.layout[3]).toEqual(corner)
    // Straight up through orange 2: refused.
    expect(() => applyDrag(game, { tile: 'orange3', poses: [[corner[0], 20, 0]] })).toThrow()
  })

  it('undo restores the previous layout and takes the move off', () => {
    const start = createGame()
    let game = applyDrag(start, { tile: 'orange3', poses: [[corner[0], rules.startLayout()[3][1], 0], corner] })
    game = applyDrag(game, { tile: 'orange3', poses: [[50, corner[1], 0]] })
    expect(game.moves).toBe(2)
    game = undo(game)
    expect(game.moves).toBe(1)
    expect(game.layout[3]).toEqual(corner)
    game = undo(game)
    expect(game.moves).toBe(0)
    expect(game.layout).toEqual(start.layout)
    expect(undo(game)).toBe(game) // nothing left to undo
  })

  it('reset goes back to the start with 0 moves and remembers the hints used', () => {
    let game = applyDrag(createGame(), { tile: 'orange3', poses: [[corner[0], rules.startLayout()[3][1], 0], corner] })
    game = { ...game, hintsUsed: 2 }
    game = reset(game)
    expect(game.layout).toEqual(rules.startLayout())
    expect(game.moves).toBe(0)
    expect(game.history).toEqual([])
    expect(game.hintsUsed).toBe(2)
  })

  it('undo right after a reset brings the game back as it was', () => {
    let game = applyDrag(createGame(), { tile: 'orange3', poses: [[corner[0], rules.startLayout()[3][1], 0], corner] })
    const before = game
    game = reset({ ...game, hintsUsed: 1 })
    expect(game.moves).toBe(0)
    game = undo(game)
    expect(game.layout).toEqual(before.layout)
    expect(game.moves).toBe(1)
    expect(game.history).toEqual(before.history)
    expect(game.hintsUsed).toBe(1) // hints used are never taken back
    // A move after the reset is undone first, then the reset itself.
    game = reset(game)
    game = applyDrag(game, { tile: 'orange3', poses: [[corner[0], rules.startLayout()[3][1], 0]] })
    game = undo(undo(game))
    expect(game.layout).toEqual(before.layout)
  })

  it('reset at the start changes nothing; a nudge too small to count is just lined up again', () => {
    const game = createGame()
    expect(reset(game)).toBe(game)
    expect(atStart(game)).toBe(true)
    const nudged = endDrag(game, game.layout.map((p, i) => (i === 3 ? [p[0] + 0.3, p[1], p[2]] : p)))
    expect(nudged.moves).toBe(0)
    expect(atStart(nudged)).toBe(true)
    const again = reset(nudged)
    expect(again.layout).toEqual(rules.startLayout())
    expect(undo(again)).toBe(again) // nothing worth bringing back
  })

  it('keeps the way each move went (paths), one per move, so it can be played back', () => {
    let game = applyDrag(createGame(), { tile: 'orange3', poses: [[corner[0], rules.startLayout()[3][1], 0], corner] })
    expect(game.paths).toEqual([{ tile: 3, poses: [[corner[0], rules.startLayout()[3][1], 0], corner] }])
    const backwards = [...game.paths[0].poses.slice(0, -1).reverse(), game.history[0][3]]
    expect(rules.pathValid(game.layout, 3, backwards)).toBe(true)
    // A drag finished without a path (unknown) still keeps paths in step with the history.
    game = endDrag(game, game.layout.map((p, i) => (i === 3 ? [50, p[1], p[2]] : p)))
    expect(game.paths).toHaveLength(2)
    expect(game.paths[1]).toBe(null)
    game = undo(game)
    expect(game.paths).toHaveLength(1)
  })

  it('is solved only once the arrow is fully outside the tray, and then locks', () => {
    const layout = finalLayout()
    const game = { ...createGame(), layout: copyLayout(layout) }
    const solved = applyDrag(game, { tile: 'arrow', poses: [[SLOT_CENTRE, EXIT_Y, 90]] })
    expect(solved.solved).toBe(true)
    const almost = copyLayout(layout)
    almost[ARROW] = [SLOT_CENTRE, EXIT_Y - 1, 90] // 0.5 mm of it still in the wall
    expect(rules.isSolved(almost)).toBe(false)
    expect(undo(solved)).toBe(solved)
    expect(endDrag(solved, layout)).toBe(solved)
  })
})

describe('the saved solution (solution.json)', () => {
  it('was made for the game sizes, and its Target is the shortest route found', () => {
    expect(solution.params).toEqual({ traySize: S, gap: GAP, cornerRadius: CORNER_RADIUS })
    expect(solution.target).toBe(Math.min(...Object.values(solution.routeLengths)))
    expect(solution.drags.length).toBe(solution.routeLengths.video)
  })

  it("replays the video's route with no collisions, one move per drag, and the arrow exits", () => {
    let game = createGame()
    for (const [k, drag] of solution.drags.entries()) {
      expect(game.layout).toEqual(solution.layouts[k]) // the saved layouts match the replay
      expect(game.solved).toBe(false)
      game = applyDrag(game, drag) // throws if any 0.5 mm / 1° step collides
      expect(game.moves).toBe(k + 1) // every drag is a real move
    }
    expect(game.solved).toBe(true)
    expect(game.moves).toBe(solution.target)
  })

  it("passes through the video's milestones and ends the video's way (no orange in the arrow's column)", () => {
    const near = (A, B) => A.every((p, i) => p.every((v, c) => Math.abs(v - B[i][c]) < 0.01))
    for (const name of ['start', 'corner', 'pinwheel']) {
      expect(solution.layouts.some((L) => near(L, solution.milestones[name].layout)), name).toBe(true)
    }
    // The oranges where they end up, with the arrow standing over the slot (its last drag stands
    // it up and slides it out in one go).
    const beforeExit = copyLayout(solution.layouts[solution.layouts.length - 1])
    beforeExit[ARROW] = [SLOT_CENTRE, ON_FLOOR_Y, 90]
    expect(rules.layoutValid(beforeExit)).toBe(true)
    const [aex] = rules.extents(ARROW, beforeExit[ARROW])
    for (const i of ORANGES) {
      const [ex] = rules.extents(i, beforeExit[i])
      const overlap = Math.min(beforeExit[i][0] + ex, beforeExit[ARROW][0] + aex) - Math.max(beforeExit[i][0] - ex, beforeExit[ARROW][0] - aex)
      expect(overlap, TILES[i].id).toBeLessThanOrEqual(0)
      expect(tiltFromUpright(beforeExit[i][2]), TILES[i].id).toBeLessThanOrEqual(2) // all upright
    }
  })

  it('"orange on top" also counts as solved once the arrow is out', () => {
    // The video's pinwheel oranges, the base orange flat across the top, the arrow upright under it.
    const onTop = copyLayout(solution.milestones.pinwheel.layout)
    onTop[3] = [G + 35.5 + 4.4, G + 10, 0]
    onTop[ARROW] = [SLOT_CENTRE, ON_FLOOR_Y, 90]
    expect(rules.layoutValid(onTop)).toBe(true)
    const game = applyDrag({ ...createGame(), layout: onTop }, { tile: 'arrow', poses: [[SLOT_CENTRE, EXIT_Y, 90]] })
    expect(game.solved).toBe(true)
  })
})
