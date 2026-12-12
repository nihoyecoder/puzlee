import { ChevronLeft } from 'lucide-react'
import { IconButton } from '../components/ui/IconButton.jsx'

// Placeholder. Sound, vibration, reduce motion and the rest come in a later milestone.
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
