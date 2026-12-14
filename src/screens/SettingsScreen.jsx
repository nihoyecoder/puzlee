import { Bell, ChevronLeft } from 'lucide-react'
import { IconButton } from '../components/ui/IconButton.jsx'
import { Button } from '../components/ui/Button.jsx'
import { useLaunchNews } from '../systems/launchNews/launchNewsContext.js'

// Placeholder. Sound, vibration, reduce motion and the rest come in a later milestone.
// Launch news is reachable from here while sign-up is open (today: ?preview), so the puzzle
// screen itself never asks.
export function SettingsScreen({ onBack }) {
  const { enabled, openNews } = useLaunchNews()
  return (
    <main className="screen">
      <header className="pz-topbar">
        <IconButton icon={ChevronLeft} label="Back" onPress={onBack} />
      </header>
      <h1 className="title screen-title">Settings</h1>
      <p className="body placeholder-text">Settings are coming in a later milestone.</p>
      {enabled && (
        <div className="settings-list">
          <Button variant="secondary" icon={Bell} block onPress={() => openNews()}>
            Launch news
          </Button>
        </div>
      )}
    </main>
  )
}
