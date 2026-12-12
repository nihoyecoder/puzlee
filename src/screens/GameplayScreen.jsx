import { GameCanvas } from '../components/GameCanvas.jsx'
import { GameHUD } from '../components/GameHUD.jsx'

// The puzzle screen. Layers, back to front: CSS stage gradient → transparent 3D canvas → HUD.
export function GameplayScreen({ stage, level, onBack, onSettings }) {
  return (
    <main className="game">
      <GameCanvas />
      <GameHUD
        stage={stage}
        level={level}
        objective="Free the brass ring"
        onBack={onBack}
        onSettings={onSettings}
      />
    </main>
  )
}
