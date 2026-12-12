import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../systems/motion/useReducedMotion.js'

// Launch screen: the wordmark and tagline on the stage gradient.
// Stays about 1 second, or until the font has loaded if that takes longer
// (but never waits more than 3 seconds for it). A tap or any key skips it.
// It fades out over --dur-base; with "reduce motion" on, it just disappears.
const MIN_SHOW_MS = 1000
const MAX_FONT_WAIT_MS = 3000

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function fontLoaded() {
  if (!document.fonts?.load) return Promise.resolve()
  const load = document.fonts.load('800 40px "Plus Jakarta Sans"').catch(() => {})
  return Promise.race([load, wait(MAX_FONT_WAIT_MS)])
}

// Reads a duration token such as --dur-base ("220ms") as a number of milliseconds.
function tokenMs(name) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const n = parseFloat(value)
  if (Number.isNaN(n)) return 0
  return value.endsWith('ms') ? n : n * 1000
}

export function SplashScreen({ onDone }) {
  const reduceMotion = useReducedMotion()
  const [leaving, setLeaving] = useState(false)
  const finished = useRef(false)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  const finish = () => {
    if (finished.current) return
    finished.current = true
    onDoneRef.current()
  }

  // Leave after the minimum time and once the font is ready.
  useEffect(() => {
    let alive = true
    Promise.all([wait(MIN_SHOW_MS), fontLoaded()]).then(() => alive && setLeaving(true))
    return () => { alive = false }
  }, [])

  // Any key skips too (keyboard and switch users).
  useEffect(() => {
    const skip = () => setLeaving(true)
    window.addEventListener('keydown', skip)
    return () => window.removeEventListener('keydown', skip)
  }, [])

  // Once leaving: finish straight away with reduce motion, otherwise after the fade.
  // The timer is a safety net in case the browser never reports the fade's end.
  useEffect(() => {
    if (!leaving) return
    if (reduceMotion) { finish(); return }
    const timer = setTimeout(finish, tokenMs('--dur-base') + 100)
    return () => clearTimeout(timer)
  }, [leaving, reduceMotion]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className={`splash${leaving ? ' is-leaving' : ''}`}
      onClick={() => setLeaving(true)}
      onTransitionEnd={(e) => { if (leaving && e.target === e.currentTarget) finish() }}
    >
      <h1 className="display splash-wordmark">Puzlee</h1>
      <p className="body splash-tagline">Inspect it. Experiment. Find the move.</p>
    </div>
  )
}
