// Saves the player's progress on the phone (localStorage), with no account.
//
// Everything lives under one versioned key. If the shape of the data ever
// changes, bump the version (puzlee.progress.v2) instead of reading old data wrongly.
//
// Every read and write is wrapped in try/catch: storage can be missing, full,
// blocked (some private browsing modes) or hold broken data. In all those cases
// the game falls back to the defaults below and keeps working.
//
// The key keeps the game's first name (Puzlee) on purpose: renaming it would wipe everyone's progress.
import { playableLevelCount } from '../../puzzles/levels.js'

const STORAGE_KEY = 'puzlee.progress.v1'

export const LEVELS_PER_STAGE = 10

// A brand-new player: first run not done, at Stage 1 Level 1, nothing solved.
function defaults() {
  return {
    firstRunDone: false,
    current: { stage: 1, level: 1 },
    solved: {}, // { "1": [1, 2, 3] } = levels solved, per stage
  }
}

const isWholeNumber = (n) => Number.isInteger(n) && n >= 1

// Keeps only the parts of saved data that make sense; anything else becomes a default.
function clean(raw) {
  const progress = defaults()
  if (!raw || typeof raw !== 'object') return progress

  if (typeof raw.firstRunDone === 'boolean') progress.firstRunDone = raw.firstRunDone

  const c = raw.current
  if (c && isWholeNumber(c.stage) && isWholeNumber(c.level) && c.level <= LEVELS_PER_STAGE) {
    progress.current = { stage: c.stage, level: c.level }
  }

  if (raw.solved && typeof raw.solved === 'object' && !Array.isArray(raw.solved)) {
    for (const [stage, levels] of Object.entries(raw.solved)) {
      if (!isWholeNumber(Number(stage)) || !Array.isArray(levels)) continue
      const valid = levels.filter((l) => isWholeNumber(l) && l <= LEVELS_PER_STAGE)
      progress.solved[stage] = [...new Set(valid)].sort((a, b) => a - b)
    }
  }
  return progress
}

export function loadProgress() {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY)
    return text ? clean(JSON.parse(text)) : defaults()
  } catch {
    return defaults()
  }
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Storage unavailable: the game still works, it just won't remember this.
  }
  return progress
}

export function clearProgress() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }
}

// Called the first time the player reaches the gameplay screen.
export function markFirstRunDone() {
  const progress = loadProgress()
  if (progress.firstRunDone) return progress
  return saveProgress({ ...progress, firstRunDone: true })
}

// A level solved: remembered for good (solving it again changes nothing). `current` moves on to
// the next level only once that level is built (src/puzzles/levels.js): until then Home's Play
// keeps starting the last built level. Returns the saved progress.
export function markLevelSolved(stage, level) {
  const progress = loadProgress()
  const key = String(stage)
  const solved = [...new Set([...(progress.solved[key] || []), level])].sort((a, b) => a - b)
  let current = progress.current
  if (current.stage === stage && current.level === level && level < playableLevelCount(stage)) {
    current = { stage, level: level + 1 }
  }
  return saveProgress({ ...progress, current, solved: { ...progress.solved, [key]: solved } })
}

export function solvedCount(progress, stage) {
  return (progress.solved[String(stage)] || []).length
}

/** Levels solved across every stage. */
export function solvedTotal(progress) {
  return Object.values(progress.solved).reduce((total, levels) => total + levels.length, 0)
}

// Testing helper: opening the app with ?fresh in the address clears saved progress,
// so the first-time path shows again. The ?fresh is then removed from the address,
// so reloading afterwards behaves like a normal second visit.
export function applyFreshParam() {
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('fresh')) return false
    clearProgress()
    url.searchParams.delete('fresh')
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    return true
  } catch {
    return false
  }
}
