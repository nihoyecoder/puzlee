import { useRef } from 'react'
import { GameCanvas } from '../components/GameCanvas.jsx'
import { GameHUD } from '../components/GameHUD.jsx'
import { CompletionSheet, formatTime } from '../components/CompletionSheet.jsx'
import { Button } from '../components/ui/Button.jsx'
import { ArrowEscapeScene } from '../puzzles/arrowEscape/ArrowEscapeScene.jsx'
import { DevViewer } from '../puzzles/arrowEscape/DevViewer.jsx'
import { useArrowEscape } from '../puzzles/arrowEscape/useArrowEscape.js'
import { OBJECTIVE } from '../puzzles/arrowEscape/arrowEscapeConfig.js'
import solution from '../puzzles/arrowEscape/solution.json'
import { useHudInsets } from '../systems/camera/useHudInsets.js'
import { useReducedMotion } from '../systems/motion/useReducedMotion.js'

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

// The puzzle screen. Layers, back to front: CSS stage gradient → transparent 3D canvas → HUD →
// completion sheet. Level 1 ("Free the Arrow") is the only level so far. `dev` (?dev in the
// address) adds the solution viewer. `onSolved(stage, level)` saves progress; `onBack` goes Home.
export function GameplayScreen({ stage, level, dev = false, onBack, onSettings, onSolved }) {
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
      {puzzle.phase === 'sheet' && result && (
        <CompletionSheet
          eyebrow={`Stage ${stage} · Level ${level}`}
          stats={[
            { label: 'Time', value: formatTime(result.timeMs) },
            { label: 'Moves', value: String(result.moves), note: `Target: ${solution.target}` },
            { label: 'Hints', value: String(result.hints) },
          ]}
        >
          <Button variant="reward" block onPress={puzzle.playAgain}>
            Play again
          </Button>
          <Button variant="secondary" block onPress={onBack}>
            Home
          </Button>
        </CompletionSheet>
      )}
    </main>
  )
}
