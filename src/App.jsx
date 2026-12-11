import { GameCanvas } from './components/GameCanvas.jsx'
import { GameHUD } from './components/GameHUD.jsx'

// Milestone 1: one full-screen gameplay scene.
// Layers, back to front: CSS stage gradient → transparent 3D canvas → HUD.
export default function App() {
  return (
    <main className="game">
      <GameCanvas />
      <GameHUD objective="Free the brass ring" />
    </main>
  )
}
