import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui/Button.jsx'
import { useReducedMotion } from '../systems/motion/useReducedMotion.js'
import logoImage from '../assets/images/logo-launch.webp'
import shadowImage from '../assets/images/launch-shadow.svg'

// Launch screen (Figma "Launch" 20:239, 360 × 760): the Puzzle Rot logo over a soft shadow, the
// tagline and one button. It shows every time the app opens and waits for the player: no timer,
// no tap-anywhere. "Let’s Solve" fades it out over --dur-base to reveal Home underneath; with
// "reduce motion" on it disappears at once.
//
// index.html holds a copy of this screen without the button (Figma "Pre-load Screen" 40:244),
// shown while the game loads. Keep the two in step.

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
          <img className="launch-shadow" src={shadowImage} width="199" height="21" alt="" />
          <h1 className="launch-logo">
            <img src={logoImage} width="278" height="283" alt="Puzzle Rot: the good kind of brain rot" />
          </h1>
        </div>
        <p className="launch-tagline">
          <span className="launch-tagline-accent">Move, Solve and Unlock</span> <span>real 3D puzzles.</span>
        </p>
      </div>
      <Button variant="primary" block onPress={() => setLeaving(true)}>Let’s Solve</Button>
    </main>
  )
}
