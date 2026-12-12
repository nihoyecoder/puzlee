import { Target, RotateCcw, Undo2, Lightbulb, ChevronLeft, Settings } from 'lucide-react'
import { IconButton } from './ui/IconButton.jsx'

// Lucide icon settings from the design system. The size comes from the
// --size-icon / --size-icon-sm tokens through the pz-icon classes.
const ICON = { strokeWidth: 2.25, 'aria-hidden': true }

// One round tool (Reset, Undo, Hint). See docs/components.md → ToolButton.
// The label is always visible: icons alone are not enough during play.
function ToolButton({ icon: Icon, label, onPress }) {
  return (
    <button type="button" className="pz-tool" onClick={onPress}>
      <span className="pz-tool-disc">
        <Icon className="pz-icon" {...ICON} />
      </span>
      <span className="pz-tool-label">{label}</span>
    </button>
  )
}

// The thin UI bands over the 3D scene: the top bar and objective at the top,
// the tools at the bottom in the thumb zone. Everything else lets touches
// pass through to the 3D canvas.
export function GameHUD({ stage, level, objective = 'Free the brass ring', onBack, onSettings }) {
  // The tools don't do anything yet. Reset, Undo and Hint come in Milestone 4.
  const notYet = () => {}

  return (
    <div className="game-hud">
      <div className="game-hud-top">
        {/* Top bar, as in docs/components.md → GameplayScreen */}
        <header className="pz-topbar game-topbar">
          <IconButton icon={ChevronLeft} label="Back" onPress={onBack} />
          <div className="pz-topbar-title">
            <p className="pz-topbar-eyebrow">Stage {stage}</p>
            <h1 className="pz-topbar-name">Level {level}</h1>
          </div>
          <IconButton icon={Settings} label="Settings" onPress={onSettings} />
        </header>

        <div className="game-objective">
          <div className="pz-objective" role="status">
            <span className="pz-objective-icon">
              <Target className="pz-icon pz-icon-sm" {...ICON} />
            </span>
            {objective}
          </div>
        </div>
      </div>

      <div className="game-hud-bottom pz-toolbar">
        <ToolButton icon={RotateCcw} label="Reset" onPress={notYet} />
        <ToolButton icon={Undo2} label="Undo" onPress={notYet} />
        <ToolButton icon={Lightbulb} label="Hint" onPress={notYet} />
      </div>
    </div>
  )
}
