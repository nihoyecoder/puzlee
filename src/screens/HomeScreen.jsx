import { Settings } from 'lucide-react'
import { IconButton } from '../components/ui/IconButton.jsx'
import { Button } from '../components/ui/Button.jsx'
import { ProgressBar } from '../components/ui/ProgressBar.jsx'
import { HomeHero } from '../components/HomeHero.jsx'
import { LEVELS_PER_STAGE, solvedCount } from '../systems/progress/progressStore.js'

// Home: where a returning player lands. See docs/user-flow-and-ia.md → Home.
// Portrait first; everything fits a 360 × 640 screen without scrolling,
// because the 3D hero takes whatever height is left.
export function HomeScreen({ progress, onContinue, onStages, onSettings }) {
  const { stage, level } = progress.current
  const solved = solvedCount(progress, stage)

  return (
    <main className="screen home">
      <header className="pz-topbar home-topbar">
        <IconButton icon={Settings} label="Settings" onPress={onSettings} />
      </header>

      <h1 className="title home-wordmark">Puzlee</h1>

      <HomeHero />

      <section className="home-panel">
        <div className="home-progress">
          <p className="caption home-stage">Stage {stage}</p>
          <ProgressBar value={solved} max={LEVELS_PER_STAGE} label={`Levels solved in Stage ${stage}`} />
        </div>
        <p className="body-strong home-next">Next up: Level {level}</p>
        {/* The one primary button on this screen */}
        <Button variant="primary" block onPress={onContinue}>Continue</Button>
        <Button variant="secondary" block onPress={onStages}>Stages</Button>
      </section>
    </main>
  )
}
