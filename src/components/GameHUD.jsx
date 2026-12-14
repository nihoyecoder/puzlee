import { Target, RotateCcw, Undo2, Lightbulb, ChevronLeft } from 'lucide-react'
import { IconButton } from './ui/IconButton.jsx'
import { LaunchNewsBell } from './launchNews/LaunchNewsBell.jsx'

// Lucide icon settings from the design system. The size comes from the
// --size-icon / --size-icon-sm tokens through the pz-icon classes.
const ICON = { strokeWidth: 2.25, 'aria-hidden': true }

// One round tool (Reset, Undo, Hint). See docs/components.md → ToolButton.
// The label is always visible: icons alone are not enough during play.
// - ready: the lemon dot (the hint's next step is ready, or the hint suggests this tool)
// - active: the lemon disc (the hint is showing on the puzzle)
// - busy: a hint being worked out
// - note: a short line above the tool when it had nothing to do ("Nothing to undo yet"). Tools
//   are never disabled: they explain in place instead, with a small shake (docs/design-system.md).
function ToolButton({ icon: Icon, label, name = label, ready = false, active = false, busy = false, note = null, onPress }) {
  const className = ['pz-tool', active && 'is-active', busy && 'is-busy', note && 'is-nudged'].filter(Boolean).join(' ')
  return (
    <div className="game-tool">
      <button type="button" className={className} aria-label={name} aria-busy={busy || undefined} onClick={onPress}>
        {/* A new note restarts the shake (key) */}
        <span className="pz-tool-disc" key={note?.id ?? 'still'}>
          <Icon className="pz-icon" {...ICON} />
          {ready && <span className="pz-tool-ready" />}
        </span>
        <span className="pz-tool-label" aria-hidden="true">
          {label}
        </span>
      </button>
      {note && (
        <span className="game-tool-note" key={note.id} aria-hidden="true">
          {note.text}
        </span>
      )}
    </div>
  )
}

// What the Hint button says to a screen reader at each step.
const HINT_NAMES = {
  idle: 'Hint',
  thinking: 'Hint, finding a move',
  glow: 'Hint, new hint ready: tap to see where it goes',
  ghost: 'Hint, new hint ready: tap to play the move',
  playing: 'Hint, playing the move',
  reset: 'Hint, suggests Reset: tap to reset',
}

// The thin UI bands over the 3D scene: the top bar and objective at the top,
// the tools at the bottom in the thumb zone. Everything else lets touches
// pass through to the 3D canvas.
// - name: the level's name in the top bar ("Free the Arrow"), under "Stage 1 · Level 1"
// - the top bar's right button is the launch-news bell (Figma 45:335). While sign-up is closed
//   (the live site today) an empty spacer keeps the title centred instead.
// - objective: the one-sentence goal in the pill; leave out for a level that isn't built yet
// - tools: { onReset, onUndo, onHint, hintStage, notice, status } from the puzzle (useArrowEscape);
//   leave out for no toolbar (a level that isn't built yet)
// - toolsHidden: the puzzle is solved; the completion sheet takes the tools' place.
export function GameHUD({ stage, level, name, objective, onBack, tools, toolsHidden = false }) {
  const { onReset, onUndo, onHint, hintStage = 'idle', notice = null, status = '' } = tools ?? {}
  const noteFor = (tool) => (notice?.tool === tool ? notice : null)
  const hinting = hintStage !== 'idle'

  return (
    <div className="game-hud">
      {/* data-hud: the camera frames the puzzle in the space between these bands (useHudInsets) */}
      <div className="game-hud-top" data-hud="top">
        {/* Top bar (Figma "Top bar"), as in docs/components.md → GameplayScreen */}
        <header className="pz-topbar game-topbar">
          <IconButton icon={ChevronLeft} label="Back" onPress={onBack} />
          <div className="pz-topbar-title">
            <p className="pz-topbar-eyebrow">
              Stage {stage} · Level {level}
            </p>
            <h1 className="pz-topbar-name">{name}</h1>
          </div>
          <LaunchNewsBell fallback={<span className="pz-topbar-spacer" aria-hidden="true" />} />
        </header>

        {objective && (
          <div className="game-objective">
            <div className="pz-objective" role="status">
              <span className="pz-objective-icon">
                <Target className="pz-icon pz-icon-sm" {...ICON} />
              </span>
              {objective}
            </div>
          </div>
        )}
      </div>

      {tools && (
        <div className={`game-hud-bottom pz-toolbar${toolsHidden ? ' is-hidden' : ''}`} data-hud="bottom" inert={toolsHidden}>
          <ToolButton
            icon={RotateCcw}
            label="Reset"
            name={hintStage === 'reset' ? 'Reset, suggested by the hint' : 'Reset'}
            ready={hintStage === 'reset'}
            note={noteFor('reset')}
            onPress={onReset}
          />
          <ToolButton icon={Undo2} label="Undo" note={noteFor('undo')} onPress={onUndo} />
          <ToolButton
            icon={Lightbulb}
            label="Hint"
            name={HINT_NAMES[hintStage]}
            active={hinting}
            ready={hintStage === 'glow' || hintStage === 'ghost'}
            busy={hintStage === 'thinking'}
            note={noteFor('hint')}
            onPress={onHint}
          />
        </div>
      )}

      {/* Hint steps and tool notes, read out by screen readers. */}
      {tools && (
        <p className="sr-only" aria-live="polite">
          {notice ? notice.text : status}
        </p>
      )}
    </div>
  )
}
