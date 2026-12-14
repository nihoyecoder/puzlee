import { useEffect, useRef, useState } from 'react'
import { GameCanvas } from '../components/GameCanvas.jsx'
import { GameHUD } from '../components/GameHUD.jsx'
import { CompletionSheet, formatTime } from '../components/CompletionSheet.jsx'
import { Button } from '../components/ui/Button.jsx'
import { EndOfDemoSheet } from '../components/launchNews/EndOfDemoSheet.jsx'
import { LaunchNudge } from '../components/launchNews/LaunchNewsParts.jsx'
import { ArrowEscapeScene } from '../puzzles/arrowEscape/ArrowEscapeScene.jsx'
import { DevViewer } from '../puzzles/arrowEscape/DevViewer.jsx'
import { useArrowEscape } from '../puzzles/arrowEscape/useArrowEscape.js'
import { OBJECTIVE } from '../puzzles/arrowEscape/arrowEscapeConfig.js'
import { getLevel, isDemoEnd, nextLevel } from '../puzzles/levels.js'
import { shouldShowNudge } from '../systems/launchNews/launchNews.js'
import { useLaunchNews } from '../systems/launchNews/launchNewsContext.js'
import { useHudInsets } from '../systems/camera/useHudInsets.js'
import { useReducedMotion } from '../systems/motion/useReducedMotion.js'

// The puzzle screen. Layers, back to front: CSS stage gradient → transparent 3D canvas → HUD →
// completion sheet. It shows the level asked for (src/puzzles/levels.js): Level 1 ("Free the
// Arrow") is the only one built; Levels 2 and 3 show an empty plinth and "Coming soon".
// - dev: ?dev in the address adds Level 1's solution viewer
// - solvedInStage: levels solved in this stage, for the end-of-demo progress bar
// - onSolved(stage, level) saves progress; onNextLevel({ stage, level }) opens the next level;
//   onBack goes Home
export function GameplayScreen({ stage, level, ...props }) {
  const info = getLevel(stage, level)
  if (info?.puzzle === 'arrowEscape') return <ArrowEscapeLevel info={info} {...props} />
  return <ComingSoonLevel stage={stage} level={level} onBack={props.onBack} onSettings={props.onSettings} />
}

// Level 1's camera: almost straight down on the tray with a slight tilt, and only a little
// room to orbit, so dragging tiles never fights the camera (spec: "Rules of play → Camera").
const TRAY_VIEW = {
  target: [0, 0.1, 0],
  sceneRadius: 1.2, // the 111 mm tray is 2.22 units across: fit its width, with a small margin
  polar: 12,
  minPolar: 4,
  maxPolar: 26,
  azimuth: 20,
}
// Solved, with the completion sheet up: the camera takes in the tray and the freed arrow below it
// (the arrow ends 179 mm down, past the bottom wall), so the reward stays in sight above the sheet.
const SOLVED_VIEW = { ...TRAY_VIEW, target: [0, 0.1, 0.73], sceneRadius: 1.9 }

function ArrowEscapeLevel({ info, dev = false, solvedInStage = 0, onBack, onSettings, onSolved, onNextLevel }) {
  const { stage, level } = info
  const puzzle = useArrowEscape({ onSolved: () => onSolved?.(stage, level) })
  const screen = useRef(null)
  // The tray is framed in the space the HUD (and the dev viewer, and the sheet) leave free.
  const insets = useHudInsets(screen)
  const reducedMotion = useReducedMotion()
  const { result } = puzzle
  return (
    <main className="game" ref={screen}>
      <GameCanvas view={{ ...(puzzle.phase === 'sheet' ? SOLVED_VIEW : TRAY_VIEW), insets, animate: !reducedMotion }} plinthRadius={1.72}>
        <ArrowEscapeScene store={puzzle.store} onDragEnd={puzzle.finishDrag} />
      </GameCanvas>
      <GameHUD
        stage={stage}
        level={level}
        name={info.name}
        objective={OBJECTIVE}
        onBack={onBack}
        onSettings={onSettings}
        tools={{
          onReset: puzzle.reset,
          onUndo: puzzle.undo,
          onHint: puzzle.hint,
          hintStage: puzzle.hintStage,
          notice: puzzle.notice,
          status: puzzle.status,
        }}
        toolsHidden={puzzle.phase !== 'play'}
      />
      {dev && puzzle.phase === 'play' && <DevViewer {...puzzle} />}
      {puzzle.phase === 'sheet' &&
        result &&
        (isDemoEnd(stage, level) ? (
          <EndOfDemoSheet solved={solvedInStage} onReplay={onBack} />
        ) : (
          <SolvedSheet stage={stage} level={level} result={result} onReplay={puzzle.playAgain} onNextLevel={onNextLevel} />
        ))}
    </main>
  )
}

// The usual solve sheet: stats, the launch nudge card when its rule allows (launchNews.js →
// shouldShowNudge), then "Replay" and "Next level". The card is decided once, as the sheet rises,
// and counted as shown then; it stays for as long as this sheet is up.
function SolvedSheet({ stage, level, result, onReplay, onNextLevel }) {
  const { mode, news, markNudgeShown } = useLaunchNews()
  const [nudge] = useState(() => shouldShowNudge({ mode, news, stage, level, hints: result.hints, resets: result.resets }))
  useEffect(() => {
    if (nudge) markNudgeShown()
  }, [nudge]) // eslint-disable-line react-hooks/exhaustive-deps
  const next = nextLevel(stage, level)

  return (
    <CompletionSheet
      subtitle={`Level ${level}`}
      stats={[
        { label: 'Time', value: formatTime(result.timeMs) },
        { label: 'Moves', value: String(result.moves) },
        { label: 'Hints', value: String(result.hints) },
      ]}
      extra={nudge ? <LaunchNudge /> : null}
    >
      <Button variant="text" block onPress={onReplay}>
        Replay
      </Button>
      {next && (
        <Button variant="reward" block onPress={() => onNextLevel?.(next)}>
          Next level
        </Button>
      )}
    </CompletionSheet>
  )
}

// A level that isn't built yet: its top bar ("Stage 1 · Level 2", "Coming soon") over an empty
// plinth. No objective, no tools. The camera sees the plinth from the side, like a stage waiting
// for its puzzle; one finger still orbits it.
// Framed like the plinth in Figma's puzzle screen: about 70% of the width, seen low from the side.
const EMPTY_VIEW = { target: [0, -0.16, 0], sceneRadius: 1.9, polar: 72, minPolar: 40, maxPolar: 82 }

function ComingSoonLevel({ stage, level, onBack, onSettings }) {
  const screen = useRef(null)
  const insets = useHudInsets(screen)
  const reducedMotion = useReducedMotion()
  return (
    <main className="game" ref={screen}>
      <GameCanvas view={{ ...EMPTY_VIEW, insets, animate: !reducedMotion }} />
      <GameHUD stage={stage} level={level} name="Coming soon" onBack={onBack} onSettings={onSettings} />
    </main>
  )
}
