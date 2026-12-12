import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui/Button.jsx'
import { useReducedMotion } from '../systems/motion/useReducedMotion.js'
import heroImage from '../assets/images/puzzle-hero.webp'

// Launch screen (Figma "Launch", 360 × 760): puzzle image, the Puzzme logo
// and one button. It shows every time the app opens and waits for the player:
// no timer, no tap-anywhere. "Let’s Solve" fades it out over --dur-base to
// reveal Home underneath; with "reduce motion" on it disappears at once.

// Reads a duration token such as --dur-base ("220ms") as a number of milliseconds.
function tokenMs(name) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const n = parseFloat(value)
  if (Number.isNaN(n)) return 0
  return value.endsWith('ms') ? n : n * 1000
}

export function LaunchScreen({ onDone }) {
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

  // Once leaving: finish straight away with reduce motion, otherwise after the fade.
  // The timer is a safety net in case the browser never reports the fade's end.
  useEffect(() => {
    if (!leaving) return
    if (reduceMotion) { finish(); return }
    const timer = setTimeout(finish, tokenMs('--dur-base') + 100)
    return () => clearTimeout(timer)
  }, [leaving, reduceMotion]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main
      className={`launch${leaving ? ' is-leaving' : ''}`}
      onTransitionEnd={(e) => { if (leaving && e.target === e.currentTarget) finish() }}
    >
      <div className="launch-group">
        <div className="launch-hero">
          <div className="launch-hero-shadow" aria-hidden="true" />
          <img className="hero-image" src={heroImage} width="318" height="212" alt="" />
        </div>
        <h1 className="hero launch-logo" aria-label="Puzzme">
          <span className="logo-brand">Puzz</span>
          <span className="logo-ink">me</span>
        </h1>
      </div>
      <Button variant="primary" block onPress={() => setLeaving(true)}>Let’s Solve</Button>
    </main>
  )
}
