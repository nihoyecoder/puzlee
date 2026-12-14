// Launch news: a player can leave their email to hear when Puzzle Rot launches on Android.
//
// Sign-up is OFF until the owner chooses an email service (docs/design-decisions.md, 2026-12-14).
// While it is off, the bell on Home, the card on the solve sheet and every launch-news sheet stay
// hidden, so no player is ever told "You're on the list!" when nothing was saved.
//
// To review the sheets, open the game with ?preview in the address. Everything shows and works,
// but nothing is sent anywhere, each form says so, and what you do there is forgotten when the
// browser tab closes (it is kept in sessionStorage, never with the real progress).

// The email service's sign-up address. Empty = sign-up off. Setting it is not enough on its own:
// submitSignup below must also be written for that service and tested first.
export const SIGNUP_URL = ''

// Storage key for what this phone knows about launch news. "puzlee" is the game's first name,
// kept as the prefix of every saved key (see progressStore.js).
const STORAGE_KEY = 'puzlee.launchNews.v1'

const PREVIEW_SEND_MS = 700 // a pretend send in preview, so the button's "Sending…" can be seen

/** 'preview' (?preview in the address: works, sends nothing), 'live' (a service is connected) or 'off'. */
export function signupMode({ url = SIGNUP_URL, search = currentSearch() } = {}) {
  if (new URLSearchParams(search).has('preview')) return 'preview'
  return url ? 'live' : 'off'
}

function currentSearch() {
  try {
    return window.location.search
  } catch {
    return ''
  }
}

/**
 * Is this an email address? Catches typos (no @, no dot in the domain, spaces) without refusing
 * real addresses. The done sheet shows the address back with "Change it" for the rest.
 */
export function isValidEmail(text) {
  const email = String(text ?? '').trim()
  if (email.length > 254) return false
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(email)
}

// What this phone remembers: the email once signed up (shown back on the done sheet), whether the
// solve-sheet card has had its one showing, and whether the bell's dot has been seen.
function defaults() {
  return { email: null, nudgeShown: false, bellSeen: false }
}

function clean(raw) {
  const news = defaults()
  if (!raw || typeof raw !== 'object') return news
  if (typeof raw.email === 'string' && isValidEmail(raw.email)) news.email = raw.email.trim()
  if (raw.nudgeShown === true) news.nudgeShown = true
  if (raw.bellSeen === true) news.bellSeen = true
  return news
}

// Preview keeps its own copy in sessionStorage, so testing never marks a real player as signed up.
function storageFor(mode) {
  try {
    return mode === 'preview' ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

export function loadNews(mode) {
  try {
    const text = storageFor(mode)?.getItem(STORAGE_KEY)
    return text ? clean(JSON.parse(text)) : defaults()
  } catch {
    return defaults()
  }
}

export function saveNews(mode, news) {
  const value = clean(news)
  try {
    storageFor(mode)?.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Storage unavailable: it just won't be remembered.
  }
  return value
}

/** Testing helper (?fresh): forget launch news, real and preview. */
export function clearNews() {
  for (const mode of ['live', 'preview']) {
    try {
      storageFor(mode)?.removeItem(STORAGE_KEY)
    } catch {
      // Nothing to clear.
    }
  }
}

/**
 * Puts an email on the launch list. Resolves once it is saved; throws if it wasn't.
 * - preview: waits a moment and sends nothing.
 * - off (the live site's dummy form, until a service is connected): the same pretend send. The
 *   provider saves nothing and the sheet then says sign-up isn't open yet, never "You're on the list!".
 * - live: NOT WRITTEN YET. It is written and tested once an email service is chosen; until then
 *   it refuses, so the form shows an error instead of a false "You're on the list!".
 */
export async function submitSignup(email, mode) {
  if (!isValidEmail(email)) throw new Error('Not an email address')
  if (mode === 'preview' || mode === 'off') {
    await new Promise((resolve) => setTimeout(resolve, PREVIEW_SEND_MS))
    return
  }
  throw new Error('Launch news sign-up is not connected to an email service yet')
}

// The solve-sheet card (docs/user-flow-and-ia.md → Solve sheet): shown once, on a solve of Level 2
// or later, never after a hint-heavy or reset-heavy solve, and never to someone already on the list.
export const NUDGE = {
  fromLevel: 2,
  maxHints: 1, // 2 or more hints = hint-heavy
  maxResets: 2, // 3 or more resets = reset-heavy
}

export function shouldShowNudge({ mode, news, stage = 1, level, hints = 0, resets = 0 }) {
  if (mode === 'off' || !news || news.email || news.nudgeShown) return false
  if (stage === 1 && level < NUDGE.fromLevel) return false
  return hints <= NUDGE.maxHints && resets <= NUDGE.maxResets
}

/** The Home bell's dot: after the first solve, until the bell is opened (or the player signs up). */
export function bellHasDot({ news, solvedTotal }) {
  return Boolean(news && !news.email && !news.bellSeen && solvedTotal > 0)
}
