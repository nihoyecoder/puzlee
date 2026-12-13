// Game sounds, made live with the Web Audio API: no sound files, so they work offline in the
// Android app and add nothing to the download.
//
// Browsers only let a page make sound after the player has touched it, so the first touch
// anywhere starts the audio (installAudioUnlock). Before that, sounds are silently skipped.
// No sound setting yet: Settings will add one (docs/user-flow-and-ia.md).

const VOLUME = 0.22

let ctx = null
let master = null

function context() {
  if (ctx) return ctx
  const AudioContext = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AudioContext) return null
  try {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = VOLUME
    master.connect(ctx.destination)
  } catch {
    ctx = null
  }
  return ctx
}

/** Start the audio (call it from a touch or click). */
export function unlockAudio() {
  const c = context()
  if (c && c.state === 'suspended') c.resume().catch(() => {})
}

/** Start the audio on the first touch anywhere. Returns a function that stops listening. */
export function installAudioUnlock() {
  if (typeof window === 'undefined') return () => {}
  const onTouch = () => {
    unlockAudio()
    if (ctx?.state === 'running') window.removeEventListener('pointerdown', onTouch, true)
  }
  window.addEventListener('pointerdown', onTouch, true)
  return () => window.removeEventListener('pointerdown', onTouch, true)
}

// A small bell: a few sine partials at bell-like ratios, each ringing out at its own rate.
const PARTIALS = [
  // [frequency ratio, loudness, how long it rings (share of `length`)]
  [1, 1, 1],
  [2.01, 0.3, 0.55],
  [3.02, 0.12, 0.35],
  [4.17, 0.05, 0.2],
]
function bell(c, at, frequency, level, length) {
  for (const [ratio, loudness, ring] of PARTIALS) {
    const osc = c.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(frequency * ratio, at)
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(level * loudness, at + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length * ring)
    osc.connect(gain)
    gain.connect(master)
    osc.start(at)
    osc.stop(at + length * ring + 0.05)
  }
}

export const sounds = {
  /** The solve: a bright rising chime (C6, E6, G6, then C7 ringing on). */
  solve() {
    const c = context()
    if (!c || c.state !== 'running') return
    const t = c.currentTime + 0.01
    bell(c, t, 1046.5, 0.5, 1.1)
    bell(c, t + 0.085, 1318.5, 0.42, 1.1)
    bell(c, t + 0.17, 1568, 0.42, 1.3)
    bell(c, t + 0.28, 2093, 0.32, 1.8)
  },
}
