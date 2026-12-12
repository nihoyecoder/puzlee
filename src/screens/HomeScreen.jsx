import { Settings } from 'lucide-react'
import { IconButton } from '../components/ui/IconButton.jsx'
import { Button } from '../components/ui/Button.jsx'
import { requestReview } from '../systems/review/review.js'
import heroImage from '../assets/images/puzzle-hero.webp'

// Home (Figma "Level 1", 360 × 760). See docs/user-flow-and-ia.md → Home.
// Header: small logo and Settings. Middle: the puzzle image, centred in
// whatever height is left. Bottom: Play (the one primary button) and Rate us.
export function HomeScreen({ progress, onPlay, onSettings }) {
  const { level } = progress.current

  return (
    <main className="screen home">
      <header className="home-header">
        <h1 className="home-logo" aria-label="Puzzme">
          <span className="logo-brand">Puzz</span>
          <span className="logo-ink">me</span>
        </h1>
        <IconButton icon={Settings} label="Settings" warm onPress={onSettings} />
      </header>

      <div className="home-art">
        <img className="hero-image" src={heroImage} width="318" height="212" alt="" />
      </div>

      <div className="home-actions">
        <Button variant="primary" block onPress={onPlay}>Play Level {level}</Button>
        <Button variant="secondary" warm block onPress={() => requestReview()}>Rate us</Button>
      </div>
    </main>
  )
}
