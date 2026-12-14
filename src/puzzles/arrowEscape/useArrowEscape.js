import { useEffect, useMemo, useRef, useState } from 'react'
import { TILES, ARROW, WAYPOINT_MATCH_MM, WAYPOINT_MATCH_DEG } from './arrowEscapeConfig.js'
import { rules, copyLayout, createGame, endDrag, applyDrag, undo, reset, atStart, isMeaningfulChange } from './arrowEscapeLogic.js'
import { pathDuration } from './arrowEscapeDrag.js'
import { createHintPlanner } from './hintPlanner.js'
import { haptics } from '../../systems/haptics/haptics.js'
import { sounds, installAudioUnlock } from '../../systems/audio/sounds.js'
import { useReducedMotion } from '../../systems/motion/useReducedMotion.js'

const CELEBRATE_MS = 900 // --dur-celebrate: the release moment, then the completion sheet rises
const NOTICE_MS = 2200 // how long a tool's "nothing to do" note stays
// Glide speeds (mm/s, °/s) and time limits (s): Undo is quick, a hint's move slow enough to follow.
const UNDO_GLIDE = { mm: 150, deg: 220, min: 0.25, max: 0.8 }
const HINT_GLIDE = { mm: 70, deg: 110, min: 0.45, max: 2.4 }

/**
 * The live scene state, shared by the input layer and the 3D scene. It changes on every finger
 * move, so it is a plain mutable object, not React state (no re-render per frame):
 * - layout: where the tiles really are (always a valid layout)
 * - press: a small visual push (mm) while a tile is held against something; springs back to 0
 * - lift: how far (mm) each tile is lifted (the grabbed one lifts a little)
 * - anim: one tile gliding along a path ({ tile, poses, mmPerSecond, degPerSecond, duration,
 *   elapsed, onDone }): Undo, a hint's move, the arrow sliding out, the dev viewer
 * - hop: tiles lifted and set down somewhere else ({ from, to, duration, elapsed, onDone }):
 *   Reset, Play again, and Undo when a tile can't glide back
 * - hint: the hint showing on the puzzle ({ tile, poses, stage: 'glow' | 'ghost', elapsed })
 * - celebrate: the release moment once solved ({ elapsed })
 * - locked: no grabbing (solved); reducedMotion: the phone's Reduce motion setting
 */
export function createSceneStore(layout) {
  return {
    layout: copyLayout(layout),
    press: TILES.map(() => [0, 0]),
    lift: TILES.map(() => 0),
    selected: -1,
    anim: null,
    hop: null,
    hint: null,
    celebrate: null,
    locked: false,
    reducedMotion: false,
    invalidate: () => {},
  }
}

/** Is something moving on its own, or a tile held? Tools wait until it's done. */
const busy = (store) => Boolean(store.anim || store.hop || store.selected >= 0)

/** Play time that pauses while the app is hidden. */
function createClock() {
  let total = 0
  let since = performance.now()
  let running = true
  return {
    pause() {
      if (running) total += performance.now() - since
      running = false
    },
    resume() {
      if (!running) since = performance.now()
      running = true
    },
    restart() {
      total = 0
      since = performance.now()
      running = true
    },
    elapsed: () => total + (running ? performance.now() - since : 0),
  }
}

const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= WAYPOINT_MATCH_MM && Math.abs(p[2] - q[2]) <= WAYPOINT_MATCH_DEG

/**
 * The next drag of a plan for this layout, if the plan still fits it (and the drag still works).
 * Furthest along first: a layout can match several steps when a drag between them is tiny.
 */
function nextFromPlan(plan, layout) {
  if (!plan) return null
  for (let s = plan.drags.length - 1; s >= 0; s--) {
    if (!layout.every((p, i) => near(p, plan.layouts[s][i]))) continue
    const drag = plan.drags[s]
    if (rules.pathValid(layout, drag.tile, drag.poses)) return drag
  }
  return null
}

/** A drag too small to see or count as a move: a tile lined up by a fraction of a millimetre. */
const tiny = (layout, drag) => drag.poses.every((p) => !isMeaningfulChange(layout[drag.tile], p))

/** A tile in words, for screen readers: "the wood tile on the bottom right". */
function describeTile(i, pose) {
  const S = rules.traySize
  const col = pose[0] < S / 3 ? 'left' : pose[0] > (2 * S) / 3 ? 'right' : 'middle'
  const row = pose[1] < S / 3 ? 'top' : pose[1] > (2 * S) / 3 ? 'bottom' : 'middle'
  const spot = [row, col].filter((w) => w !== 'middle').join(' ')
  return `${i === ARROW ? 'the gold arrow' : 'the wood tile'} ${spot ? `on the ${spot}` : 'in the middle'}`
}

/**
 * Level 1's game: the moves, the tools (Reset, Undo, Hint), the timer and the solve.
 * - game: React state, changes once per move ({ layout, history, paths, moves, hintsUsed, solved })
 * - store: the scene store above, for the 3D scene and the input layer
 * - phase: 'play', 'celebrate' (the release moment) or 'sheet' (the completion sheet is up)
 * - result: { timeMs, moves, hints, resets } once solved (resets: how often the tray was reset)
 * - hintStage: 'idle', 'thinking', 'glow' (tap 1), 'ghost' (tap 2), 'playing' (tap 3), or
 *   'reset' (no way found from here: the hint suggests Reset)
 * - notice: a short note by a tool that had nothing to do ({ tool, text, id }), or null
 * - status: the latest hint step in words, for screen readers
 * `onSolved` runs once when the puzzle is solved (the screen saves progress).
 */
export function useArrowEscape({ onSolved } = {}) {
  const [game, setGame] = useState(() => createGame())
  const [phase, setPhase] = useState('play')
  const [result, setResult] = useState(null)
  const [hintStage, setHintStage] = useState('idle')
  const [notice, setNotice] = useState(null)
  const [status, setStatus] = useState('')
  const reducedMotion = useReducedMotion()
  const store = useMemo(() => createSceneStore(game.layout), []) // eslint-disable-line react-hooks/exhaustive-deps
  // The latest values, for the actions below (they run from events, outside React's render).
  const live = useRef({ game, phase: 'play', hintStage: 'idle', onSolved, resets: 0 })
  live.current.onSolved = onSolved
  const clock = useMemo(() => createClock(), [])

  const actions = useMemo(() => {
    let planner = null // the hint worker, started on first use
    let plan = null // the last hint plan: its next drag is reused while the layout fits it
    let shown = null // the drag the hint is showing
    let ask = 0 // goes up whenever a hint is started or cleared, so a late answer is ignored
    let noticeTimer = 0

    const commit = (next) => {
      live.current.game = next
      setGame(next)
    }
    const setStage = (stage) => {
      live.current.hintStage = stage
      setHintStage(stage)
    }
    const say = (tool, text) => {
      clearTimeout(noticeTimer)
      setNotice({ tool, text, id: performance.now() })
      noticeTimer = setTimeout(() => setNotice(null), NOTICE_MS)
    }
    const quiet = () => {
      clearTimeout(noticeTimer)
      setNotice(null)
    }

    // One tile gliding along `poses` (the first is where it is now), then `onDone`.
    const glide = (tile, poses, speed, onDone) => {
      const duration = Math.min(speed.max, Math.max(speed.min, pathDuration(poses, speed.mm, speed.deg)))
      store.anim = { tile, poses, mmPerSecond: speed.mm, degPerSecond: speed.deg, duration, elapsed: 0, onDone }
      store.invalidate()
    }
    // Every tile that differs lifts, moves through the air and sets down at `to`, then `onDone`.
    const hop = (to, onDone) => {
      const from = copyLayout(store.layout)
      const far = Math.max(...from.map((p, i) => Math.hypot(to[i][0] - p[0], to[i][1] - p[1])))
      store.hop = { from, to: copyLayout(to), duration: Math.min(0.7, 0.35 + far / 400), elapsed: 0, onDone }
      store.invalidate()
    }
    const land = (next) => () => {
      store.layout = copyLayout(next.layout)
      store.press = TILES.map(() => [0, 0])
      commit(next)
    }

    const clearHint = () => {
      ask++
      shown = null
      if (store.hint) {
        store.hint = null
        store.invalidate()
      }
      if (live.current.hintStage !== 'idle') setStage('idle')
    }

    // The next drag towards a solve from this game: the last plan's, or a new plan.
    const findNext = async (g) => {
      const cached = nextFromPlan(plan, g.layout)
      if (cached) return { drag: cached }
      if (!planner) planner = createHintPlanner()
      const token = ask
      const found = await planner.plan(g)
      if (token !== ask) return null // cleared meanwhile (a move, Undo, Reset, leaving)
      plan = found
      return { drag: found && nextFromPlan(found, live.current.game.layout) }
    }

    const showHint = (drag, stage) => {
      const g = live.current.game
      shown = drag
      store.hint = { tile: drag.tile, poses: [g.layout[drag.tile].slice(), ...drag.poses], stage, elapsed: 0 }
      store.invalidate()
      setStage(stage)
    }

    const offerReset = () => {
      setStage('reset')
      say('hint', 'Try Reset, then ask again')
      setStatus('Hint: no way on from here. Reset the tray, then ask for a hint again.')
    }

    // Tap 3: the hinted drag, played for real (it counts as a move).
    const playHint = async () => {
      let drag = shown
      const g = live.current.game
      if (!rules.pathValid(g.layout, drag.tile, drag.poses)) {
        // A tile was nudged since: find the move again from here (no new hint counted).
        setStage('thinking')
        const next = await findNext(g)
        if (!next) return
        if (!next.drag) return offerReset()
        drag = next.drag
      }
      store.hint = null
      shown = null
      setStage('playing')
      const tile = drag.tile
      glide(tile, [store.layout[tile].slice(), ...drag.poses], HINT_GLIDE, () => {
        const before = live.current.game
        let next
        try {
          next = applyDrag(before, drag)
        } catch {
          next = endDrag(before, copyLayout(store.layout)) // can't happen: the drag was checked
        }
        commit(next)
        setStage('idle')
      })
    }

    return {
      commit,

      /** A finger let go of a tile (useTileInput): the layout after, and the way the tile went. */
      finishDrag(layoutAfter, path = null) {
        const before = live.current.game
        const next = endDrag(before, layoutAfter, undefined, path)
        commit(next)
        if (next.moves !== before.moves) clearHint() // a real move: the hint showing no longer fits
        else if (store.hint) store.hint.poses[0] = next.layout[store.hint.tile].slice()
      },

      /** Undo: the last move's tile glides back the way it came (or hops, if it can't). */
      undo() {
        if (live.current.phase !== 'play' || busy(store)) return
        const g = live.current.game
        const next = undo(g)
        if (next === g) return say('undo', 'Nothing to undo yet')
        clearHint()
        quiet()
        const path = g.history.length > 0 ? g.paths?.[g.history.length - 1] : null
        if (path?.poses.length) {
          const T = path.tile
          const back = [...path.poses.slice(0, -1).reverse(), next.layout[T].slice()]
          if (rules.pathValid(store.layout, T, back)) return glide(T, [store.layout[T].slice(), ...back], UNDO_GLIDE, land(next))
        }
        hop(next.layout, land(next))
      },

      /** Reset: every tile hops back to the start. Undo can bring the last state back. */
      reset() {
        if (live.current.phase !== 'play' || busy(store)) return
        const g = live.current.game
        clearHint()
        if (atStart(g)) {
          const next = reset(g)
          if (next !== g) land(next)() // nudges too small to count: just line the tiles up
          return say('reset', 'Already at the start')
        }
        quiet()
        const next = reset(g)
        live.current.resets++
        hop(next.layout, land(next))
      },

      /** The Hint button: tap 1 shows the tile to move, tap 2 where it goes, tap 3 plays it. */
      async hint() {
        if (live.current.phase !== 'play' || busy(store)) return
        const stage = live.current.hintStage
        if (stage === 'thinking' || stage === 'playing') return
        if (stage === 'glow') {
          showHint(shown, 'ghost')
          setStatus('Hint: the outline shows where it goes. Tap Hint again to play the move.')
          return
        }
        if (stage === 'ghost') return playHint()
        if (stage === 'reset') {
          clearHint()
          quiet()
          const g = live.current.game
          const next = reset(g)
          if (next !== g) {
            live.current.resets++
            hop(next.layout, land(next))
          }
          return
        }
        // A new hint.
        quiet()
        clearHint()
        setStage('thinking')
        let next = await findNext(live.current.game)
        // A drag too small to see is not worth a hint: it is just made, unseen, and the hint shows
        // the move after it.
        for (let k = 0; next?.drag && tiny(live.current.game.layout, next.drag) && k < TILES.length; k++) {
          const lined = applyDrag(live.current.game, next.drag)
          store.layout = copyLayout(lined.layout)
          store.invalidate()
          commit(lined)
          next = await findNext(lined)
        }
        if (!next) return
        const g = live.current.game
        commit({ ...g, hintsUsed: g.hintsUsed + 1 })
        if (!next.drag) return offerReset()
        showHint(next.drag, 'glow')
        setStatus(`Hint: move ${describeTile(next.drag.tile, g.layout[next.drag.tile])}. Tap Hint again to see where.`)
      },

      /** From the completion sheet: the tiles hop back to the start and the clock starts again. */
      playAgain() {
        const fresh = createGame()
        clearHint()
        plan = null
        store.celebrate = null
        live.current.phase = 'play'
        live.current.resets = 0
        setPhase('play')
        setResult(null)
        setStatus('')
        clock.restart()
        hop(fresh.layout, land(fresh))
      },

      /** Show a layout chosen from outside a drag (the dev viewer). */
      setLayout(layout) {
        clearHint()
        store.anim = null
        store.hop = null
        store.layout = copyLayout(layout)
        store.press = TILES.map(() => [0, 0])
        store.invalidate()
      },

      dispose() {
        clearTimeout(noticeTimer)
        clearHint()
        planner?.dispose()
        planner = null
      },
    }
  }, [store, clock])

  useEffect(() => () => actions.dispose(), [actions])
  useEffect(() => installAudioUnlock(), [])
  useEffect(() => {
    store.reducedMotion = reducedMotion
  }, [store, reducedMotion])

  // The clock pauses while the app is in the background.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) clock.pause()
      else if (!live.current.game.solved) clock.resume()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [clock])

  // Solved: lock the tiles, play the release moment, then raise the completion sheet.
  useEffect(() => {
    store.locked = game.solved
    if (!game.solved) return
    clock.pause()
    setResult({ timeMs: clock.elapsed(), moves: game.moves, hints: game.hintsUsed, resets: live.current.resets })
    live.current.phase = 'celebrate'
    setPhase('celebrate')
    sounds.solve()
    haptics.snap()
    store.celebrate = { elapsed: 0 }
    store.invalidate()
    live.current.onSolved?.()
    const timer = setTimeout(() => {
      live.current.phase = 'sheet'
      setPhase('sheet')
      haptics.success()
    }, CELEBRATE_MS)
    return () => clearTimeout(timer)
  }, [game.solved]) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    game,
    setGame: actions.commit,
    store,
    phase,
    result,
    hintStage,
    notice,
    status,
    finishDrag: actions.finishDrag,
    undo: actions.undo,
    reset: actions.reset,
    hint: actions.hint,
    playAgain: actions.playAgain,
    setLayout: actions.setLayout,
  }
}
