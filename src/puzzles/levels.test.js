import { describe, expect, it } from 'vitest'
import { DEMO, getLevel, isDemoEnd, nextLevel, playableLevelCount } from './levels.js'

describe('level list', () => {
  it('has Level 1 playable and Levels 2 and 3 as placeholders', () => {
    expect(getLevel(1, 1)).toEqual({ stage: 1, level: 1, name: 'Free the Arrow', puzzle: 'arrowEscape', ready: true })
    expect(getLevel(1, 2)).toMatchObject({ level: 2, name: null, ready: false })
    expect(getLevel(1, 3)).toMatchObject({ level: 3, name: null, ready: false })
  })

  it('knows nothing past the demo', () => {
    expect(getLevel(1, 4)).toBeNull()
    expect(getLevel(2, 1)).toBeNull()
    expect(getLevel(1, 0)).toBeNull()
  })

  it('goes 1 → 2 → 3 and stops after the demo', () => {
    expect(nextLevel(1, 1)).toEqual({ stage: 1, level: 2 })
    expect(nextLevel(1, 2)).toEqual({ stage: 1, level: 3 })
    expect(nextLevel(1, 3)).toBeNull()
  })

  it('ends the demo on Level 3', () => {
    expect(DEMO.lastLevel).toBe(3)
    expect(isDemoEnd(1, 3)).toBe(true)
    expect(isDemoEnd(1, 2)).toBe(false)
  })

  it('counts only the levels built so far', () => {
    expect(playableLevelCount(1)).toBe(1)
    expect(playableLevelCount(2)).toBe(0)
  })
})
