// Tests for Level 1's hints (spec: docs/puzzles/level-01-free-the-arrow.md, "Hints"): whatever the
// player has done, the hints lead to a solve. The big stress run (thousands of layouts) is
// tools/checkArrowEscapeHints.mjs. Run these with: npm run test
import { describe, it, expect } from 'vitest'
import solution from './solution.json'
import { rules, copyLayout, createGame, applyDrag, endDrag } from './arrowEscapeLogic.js'
import { dragTile, simplifyPath } from './arrowEscapeDrag.js'
import { planHint, matchWaypoint, routeFrom } from './arrowEscapeHints.js'
import { createRng } from './arrowEscapePlanner.js'
import { TILES } from './arrowEscapeConfig.js'

/** Play drags from `layout`, every step checked. The final layout, or null if a drag collides. */
function playOut(layout, drags) {
  let L = copyLayout(layout)
  for (const d of drags) {
    if (!rules.pathValid(L, d.tile, d.poses)) return null
    L = copyLayout(L)
    L[d.tile] = d.poses[d.poses.length - 1].slice()
  }
  return L
}

/**
 * A messy game, the way a player could make one: the saved route up to layout k, then random
 * finger drags (each recorded the way the game records it; some too small to count as moves).
 */
function messyGame(rng) {
  let game = createGame()
  const k = Math.floor(rng() * solution.drags.length)
  for (let j = 0; j < k; j++) game = applyDrag(game, solution.drags[j])
  const n = 3 + Math.floor(rng() * 6)
  for (let m = 0; m < n; m++) {
    const i = Math.floor(rng() * TILES.length)
    const p = game.layout[i]
    const r = dragTile(rules, game.layout, i, [p[0] + (rng() - 0.5) * 70, p[1] + (rng() - 0.5) * 70, p[2] + (rng() - 0.5) * 180])
    const after = copyLayout(game.layout)
    after[i] = r.pose
    game = endDrag(game, after, rules, { tile: i, poses: simplifyPath(rules, game.layout, i, game.layout[i], r.trail) })
  }
  return game
}

const solves = (game, plan) => Boolean(plan) && rules.isSolved(playOut(game.layout, plan.drags) ?? game.layout)

describe('hints', () => {
  it('from the start: the saved route, which solves the puzzle in Target moves', () => {
    const plan = planHint(rules, rules.startLayout(), solution)
    expect(plan.via).toBe('route')
    expect(plan.drags).toHaveLength(solution.target)
    expect(rules.isSolved(playOut(rules.startLayout(), plan.drags))).toBe(true)
  })

  it('followed one move at a time, the way a player taps through them, they solve it in Target moves', () => {
    let game = createGame()
    for (let n = 0; n < 2 * solution.target && !game.solved; n++) {
      const plan = planHint(rules, game.layout, solution, { history: game.history, paths: game.paths })
      game = applyDrag(game, plan.drags[0])
    }
    expect(game.solved).toBe(true)
    expect(game.moves).toBe(solution.target)
  })

  it('knows a tile turned half a turn (it collides the same) and shifts the saved route to match', () => {
    const L = copyLayout(solution.layouts[1])
    L[2] = [L[2][0], L[2][1], L[2][2] + 180]
    const match = matchWaypoint(L, solution)
    expect(match.offsets[2]).toBe(180)
    expect(rules.isSolved(playOut(L, routeFrom(solution, match.k, match.offsets)))).toBe(true)
  })

  it('from messy layouts, every plan leads to a solve', () => {
    const rng = createRng(7)
    for (let c = 0; c < 8; c++) {
      const game = messyGame(rng)
      const plan = planHint(rules, game.layout, solution, { history: game.history, paths: game.paths })
      expect(solves(game, plan)).toBe(true)
    }
  })

  it('with no time to search at all, it still finds a way: back along the recorded moves', () => {
    const rng = createRng(21)
    for (let c = 0; c < 8; c++) {
      const game = messyGame(rng)
      const plan = planHint(rules, game.layout, solution, { history: game.history, paths: game.paths, timeLimitMs: 0 })
      expect(solves(game, plan)).toBe(true)
    }
  })
})
