import { afterEach, describe, expect, it, vi } from 'vitest'
import { CODE_SHARE, filesPercent, waitForFirstScreens } from './bootProgress.js'

describe('filesPercent', () => {
  it('starts where the code download ends', () => {
    expect(filesPercent(0, 7)).toBe(CODE_SHARE * 100)
  })

  it('moves on with each font and picture, up to 100', () => {
    const values = [0, 1, 2, 3, 4, 5, 6, 7].map((ready) => filesPercent(ready, 7))
    values.slice(1).forEach((value, i) => expect(value).toBeGreaterThan(values[i]))
    expect(values[3]).toBe(94)
    expect(values[7]).toBe(100)
  })

  it('is 100 when there is nothing to wait for', () => {
    expect(filesPercent(0, 0)).toBe(100)
  })

  it('stays between the code share and 100', () => {
    expect(filesPercent(9, 7)).toBe(100)
    expect(filesPercent(-1, 7)).toBe(90)
  })
})

describe('waitForFirstScreens', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  // A stand-in page: two font tokens and these pictures.
  function page(images) {
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '"Test Font", sans-serif' }))
    vi.stubGlobal('document', { documentElement: {}, fonts: { load: () => Promise.resolve([]) }, images })
  }

  it('counts every font and picture, a broken picture as done too', async () => {
    page([{ decode: () => Promise.reject(new Error('broken')) }, { decode: () => Promise.resolve() }])
    const seen = []
    await waitForFirstScreens((ready, total) => seen.push(`${ready}/${total}`))
    expect(seen).toEqual(['0/4', '1/4', '2/4', '3/4', '4/4'])
  })

  it('stops waiting for a picture that never arrives', async () => {
    vi.useFakeTimers()
    page([{ decode: () => new Promise(() => {}) }])
    const seen = []
    let finished = false
    waitForFirstScreens((ready, total) => seen.push(`${ready}/${total}`), 1000).then(() => (finished = true))
    await vi.advanceTimersByTimeAsync(999)
    expect(finished).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(finished).toBe(true)
    expect(seen).toEqual(['0/3', '1/3', '2/3'])
  })
})
