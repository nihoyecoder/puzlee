import { ChevronLeft } from 'lucide-react'
import { IconButton } from '../components/ui/IconButton.jsx'

// Placeholder. Sound, vibration, reduce motion and the rest come in a later milestone.
// Nothing opens it right now: the launch-news bell took the Settings button's place
// (Figma, 2026-12-14). It needs a button again when it has something to set.
export function SettingsScreen({ onBack }) {
  return (
    <main className="screen">
      <header className="pz-topbar">
        <IconButton icon={ChevronLeft} label="Back" onPress={onBack} />
      </header>
      <h1 className="title screen-title">Settings</h1>
      <p className="body placeholder-text">Settings are coming in a later milestone.</p>
    </main>
  )
}
