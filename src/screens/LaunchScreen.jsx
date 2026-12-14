import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/ui/Button.jsx'
import { useReducedMotion } from '../systems/motion/useReducedMotion.js'
import { filesPercent, waitForFirstScreens } from '../systems/boot/bootProgress.js'
import logoImage from '../assets/images/logo-launch.webp'
import shadowImage from '../assets/images/launch-shadow.svg'

// Launch screen (Figma "Launch" 20:239, 360 × 760): the Puzzle Rot logo over a soft shadow, the
// tagline and one button. It shows every time the app opens and waits for the player: no timer,
// no tap-anywhere. "Let’s Solve" fades it out over --dur-base to reveal Home underneath; with
// "reduce motion" on it disappears at once.
//
// Until the game has loaded, a loading bar ("Loading... 90%") holds the button's place, and the
// button replaces it at 100%. How the bar is measured: src/systems/boot/bootProgress.js.
// index.html holds a copy of this screen with the bar at 0% (Figma "Pre-load Screen" 40:244),
// shown while the game's code downloads. Keep the two in step.

// Reads a duration token such as --dur-base ("220ms") as a number of milliseconds.
function tokenMs(name) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const n = parseFloat(value)
  if (Number.isNaN(n)) return 0
  return value.endsWith('ms') ? n : n * 1000
}

// "Loading... 23%" over a dark wood track with a golden fill. The same markup as index.html's copy.
// Three full stops, not "…": RocknRoll One draws "…" at mid-height (docs/design-system.md).
function LoadingBar({ percent }) {
  return (
    <div className="launch-loading" role="progressbar" aria-label="Loading the game" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <p className="launch-loading-label" aria-hidden="true">
        Loading... <span className="launch-loading-percent">{percent}%</span>
      </p>
      <div className="launch-loading-track">
        <div className="launch-loading-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

export function LaunchScreen({ onDone }) {
  const reduceMotion = useReducedMotion()
  const reduceMotionRef = useRef(reduceMotion)
  reduceMotionRef.current = reduceMotion
  // Carry on from where index.html's bar got to, so nothing jumps when this screen takes over.
  const [percent, setPercent] = useState(() => window.__puzzleRotBoot?.percent ?? 0)
  const [loaded, setLoaded] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const finished = useRef(false)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  const finish = () => {
    if (finished.current) return
    finished.current = true
    onDoneRef.current()
  }

  // This code is running, so its download is done: the bar moves on with each font and picture
  // that is ready. At 100% the button takes the bar's place, once the bar has visibly filled
  // (its own --dur-base transition, then as long again so "100%" can be read).
  useEffect(() => {
    let live = true
    let timer
    waitForFirstScreens((ready, total) => {
      if (live) setPercent(filesPercent(ready, total))
    }).then(() => {
      if (!live) return
      setPercent(100)
      timer = setTimeout(() => setLoaded(true), reduceMotionRef.current ? 0 : tokenMs('--dur-base') * 2)
    })
    return () => {
      live = false
      clearTimeout(timer)
    }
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
    <main
      className={`launch${leaving ? ' is-leaving' : ''}`}
      aria-busy={!loaded}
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
      <div className="launch-action">
        {loaded ? (
          <Button variant="primary" block onPress={() => setLeaving(true)}>Let’s Solve</Button>
        ) : (
          <LoadingBar percent={percent} />
        )}
      </div>
    </main>
  )
}
