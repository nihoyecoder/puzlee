import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, Pause, RotateCcw } from 'lucide-react'
import solution from './solution.json'
import { TILES } from './arrowEscapeConfig.js'
import { copyLayout } from './arrowEscapeLogic.js'
import { pathDuration } from './arrowEscapeDrag.js'

// Dev viewer (open the game with ?dev in the address): steps through solution.json, the route the
// hints will teach, so it can be checked against the video's key frames (reference/level-01/,
// kept on your machine only). Not part of the game: players never see it.

const N = solution.drags.length
const SPEED = { mm: 45, deg: 70 } // glide speed: slow enough to follow by eye
const MIN_GLIDE_S = 0.8 // some drags are tiny turns: at full speed they'd be over in a blink
const STEP_TEXT = {
  1: 'Slide the bottom orange to the bottom-right corner.',
  2: 'Turn the two middle oranges, in turns, into the pinwheel.',
  3: 'Turn the arrow and the bottom orange, in turns, until they stand upright side by side.',
  5: 'Slide the arrow down and out through the slot.',
}
const ICON = { strokeWidth: 2.25, size: 20, 'aria-hidden': true }

function framesText(step) {
  const frames = solution.stepFrames[step] ?? []
  if (frames.length === 0) return ''
  return frames.length === 1 ? frames[0] : `${frames[0]} … ${frames[frames.length - 1]}`
}

export function DevViewer({ game, setGame, store, setLayout }) {
  const [done, setDone] = useState(0) // how many drags of the solution have been played
  const [playing, setPlaying] = useState(false)
  const playingRef = useRef(false)

  const show = (n) => {
    setLayout(solution.layouts[n])
    setGame({ layout: copyLayout(solution.layouts[n]), history: [], paths: [], moves: n, hintsUsed: 0, solved: n === N })
    setDone(n)
  }

  // Glide drag n from its saved start layout, then carry on if playing.
  const playDrag = (n) => {
    if (n >= N) {
      playingRef.current = false
      setPlaying(false)
      return
    }
    show(n)
    const drag = solution.drags[n]
    const tile = TILES.findIndex((t) => t.id === drag.tile)
    const poses = [solution.layouts[n][tile], ...drag.poses]
    store.anim = {
      tile,
      poses,
      mmPerSecond: SPEED.mm,
      degPerSecond: SPEED.deg,
      duration: Math.max(MIN_GLIDE_S, pathDuration(poses, SPEED.mm, SPEED.deg)),
      elapsed: 0,
      onDone: () => {
        show(n + 1)
        if (playingRef.current) setTimeout(() => playingRef.current && playDrag(n + 1), 350)
      },
    }
    store.invalidate()
  }

  const stop = () => {
    playingRef.current = false
    setPlaying(false)
  }
  const go = (n) => {
    stop()
    show(Math.max(0, Math.min(N, n)))
  }
  const next = () => {
    stop()
    if (done < N && !store.anim) playDrag(done)
  }
  const togglePlay = () => {
    if (playing) return stop()
    playingRef.current = true
    setPlaying(true)
    playDrag(done >= N ? 0 : done)
  }

  // Leaving the screen mid-glide: stop chaining drags.
  useEffect(() => () => (playingRef.current = false), [])

  const current = solution.drags[Math.min(done, N - 1)]
  const step = current.step
  const last = done === N - 1
  return (
    <aside className="dev-viewer" aria-label="Solution viewer (dev)" data-hud="bottom">
      <div className="dev-viewer-row">
        <button type="button" className="dev-btn" onClick={() => go(0)} aria-label="Back to the start">
          <RotateCcw {...ICON} />
        </button>
        <button type="button" className="dev-btn" onClick={() => go(done - 1)} disabled={done === 0} aria-label="Previous drag">
          <ChevronLeft {...ICON} />
        </button>
        <button type="button" className="dev-btn" onClick={next} disabled={done === N} aria-label="Play the next drag">
          <ChevronRight {...ICON} />
        </button>
        <button type="button" className="dev-btn" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play all'}>
          {playing ? <Pause {...ICON} /> : <Play {...ICON} />}
        </button>
        <p className="dev-viewer-count">
          {done === N ? `Solved in ${N} drags (Target ${solution.target})` : `Drag ${done + 1} of ${N}: ${TILES.find((t) => t.id === current.tile).name}`}
        </p>
      </div>
      {done < N && (
        <p className="dev-viewer-text">
          <strong>Step {last ? '3, then 5' : step}.</strong> {STEP_TEXT[step]}
          {last && ` ${STEP_TEXT[5]}`}
          <br />
          Video frames: {framesText(step)}
          {last && `, then ${framesText(5)}`}
        </p>
      )}
      <p className="dev-viewer-text dev-viewer-muted">
        Moves counted: {game.moves}
        {game.solved ? ' · solved' : ''} · you can also drag the tiles
      </p>
    </aside>
  )
}
