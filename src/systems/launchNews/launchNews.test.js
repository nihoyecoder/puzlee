import { afterEach, describe, expect, it, vi } from 'vitest'
import { bellHasDot, isValidEmail, shouldShowNudge, signupMode, submitSignup } from './launchNews.js'

describe('signupMode', () => {
  it('is off until an email service is connected', () => {
    expect(signupMode({ url: '', search: '' })).toBe('off')
    expect(signupMode({ url: 'https://example.com/signup', search: '' })).toBe('live')
  })

  it('is preview with ?preview, even when a service is connected', () => {
    expect(signupMode({ url: '', search: '?preview' })).toBe('preview')
    expect(signupMode({ url: 'https://example.com/signup', search: '?sheet=news&preview' })).toBe('preview')
  })
})

describe('isValidEmail', () => {
  it('accepts real addresses', () => {
    for (const email of ['you@example.com', 'first.last+games@mail.example.co.uk', '  padded@example.org  ', 'x@ab.io']) {
      expect(isValidEmail(email), email).toBe(true)
    }
  })

  it('refuses typos', () => {
    for (const email of ['', 'you', 'you@', '@example.com', 'you@example', 'you@example.', 'you@@example.com', 'you @example.com', 'you@exa mple.com', 'you@example..com', 'you@.example.com', 'you@example.c', null, undefined]) {
      expect(isValidEmail(email), String(email)).toBe(false)
    }
  })
})

describe('submitSignup', () => {
  afterEach(() => vi.useRealTimers())

  it('sends nothing in preview and resolves', async () => {
    vi.useFakeTimers()
    const done = submitSignup('you@example.com', 'preview')
    await vi.runAllTimersAsync()
    await expect(done).resolves.toBeUndefined()
  })

  it('refuses to claim a real sign-up while no email service is connected', async () => {
    await expect(submitSignup('you@example.com', 'live')).rejects.toThrow()
  })

  it('pretends to send for the dummy form while sign-up is off (nothing is saved)', async () => {
    vi.useFakeTimers()
    const done = submitSignup('you@example.com', 'off')
    await vi.runAllTimersAsync()
    await expect(done).resolves.toBeUndefined()
  })

  it('refuses an address that is not an email', async () => {
    await expect(submitSignup('nope', 'preview')).rejects.toThrow()
  })
})

describe('shouldShowNudge (the solve-sheet card)', () => {
  const fresh = { email: null, nudgeShown: false, bellSeen: false }
  const clean = { mode: 'preview', news: fresh, stage: 1, level: 2, hints: 0, resets: 0 }

  it('shows after a clean solve of Level 2 or later', () => {
    expect(shouldShowNudge(clean)).toBe(true)
    expect(shouldShowNudge({ ...clean, level: 3, hints: 1, resets: 2 })).toBe(true)
    expect(shouldShowNudge({ ...clean, stage: 2, level: 1 })).toBe(true)
  })

  it('never shows after Level 1', () => {
    expect(shouldShowNudge({ ...clean, level: 1 })).toBe(false)
  })

  it('never shows after a hint-heavy or reset-heavy solve', () => {
    expect(shouldShowNudge({ ...clean, hints: 2 })).toBe(false)
    expect(shouldShowNudge({ ...clean, resets: 3 })).toBe(false)
  })

  it('shows only once, and never to someone on the list', () => {
    expect(shouldShowNudge({ ...clean, news: { ...fresh, nudgeShown: true } })).toBe(false)
    expect(shouldShowNudge({ ...clean, news: { ...fresh, email: 'you@example.com' } })).toBe(false)
  })

  it('never shows while sign-up is off', () => {
    expect(shouldShowNudge({ ...clean, mode: 'off' })).toBe(false)
  })
})

describe('what the phone remembers', () => {
  const memoryStorage = () => {
    const data = new Map()
    return {
      getItem: (k) => (data.has(k) ? data.get(k) : null),
      setItem: (k, v) => data.set(k, String(v)),
      removeItem: (k) => data.delete(k),
      size: () => data.size,
    }
  }
  let local, session
  const stub = () => {
    local = memoryStorage()
    session = memoryStorage()
    vi.stubGlobal('window', { localStorage: local, sessionStorage: session, location: { search: '' } })
  }
  afterEach(() => vi.unstubAllGlobals())

  it('keeps preview sign-ups out of the real saved data', async () => {
    stub()
    const { saveNews, loadNews } = await import('./launchNews.js')
    saveNews('preview', { email: 'you@example.com', nudgeShown: true, bellSeen: true })
    expect(local.size()).toBe(0)
    expect(loadNews('preview').email).toBe('you@example.com')
    expect(loadNews('live').email).toBeNull()
  })

  it('reads broken or odd saved data as a fresh start', async () => {
    stub()
    const { loadNews } = await import('./launchNews.js')
    local.setItem('puzlee.launchNews.v1', '{not json')
    expect(loadNews('live')).toEqual({ email: null, nudgeShown: false, bellSeen: false })
    local.setItem('puzlee.launchNews.v1', JSON.stringify({ email: 'nope', nudgeShown: 'yes', extra: 1 }))
    expect(loadNews('live')).toEqual({ email: null, nudgeShown: false, bellSeen: false })
  })

  it('forgets everything with clearNews (?fresh)', async () => {
    stub()
    const { saveNews, loadNews, clearNews } = await import('./launchNews.js')
    saveNews('live', { email: 'a@example.com' })
    saveNews('preview', { email: 'b@example.com' })
    clearNews()
    expect(loadNews('live').email).toBeNull()
    expect(loadNews('preview').email).toBeNull()
  })
})

describe('bellHasDot', () => {
  const fresh = { email: null, nudgeShown: false, bellSeen: false }

  it('stays quiet before the first solve', () => {
    expect(bellHasDot({ news: fresh, solvedTotal: 0 })).toBe(false)
  })

  it('shows one dot after the first solve, until the bell is opened', () => {
    expect(bellHasDot({ news: fresh, solvedTotal: 1 })).toBe(true)
    expect(bellHasDot({ news: { ...fresh, bellSeen: true }, solvedTotal: 1 })).toBe(false)
  })

  it('stops once the player is on the list', () => {
    expect(bellHasDot({ news: { ...fresh, email: 'you@example.com' }, solvedTotal: 3 })).toBe(false)
  })
})
