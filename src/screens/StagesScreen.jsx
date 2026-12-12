import { ChevronLeft } from 'lucide-react'
import { IconButton } from '../components/ui/IconButton.jsx'

// Placeholder. The stage map (one card per stage) comes in a later milestone.
export function StagesScreen({ onBack }) {
  return (
    <main className="screen">
      <header className="pz-topbar">
        <IconButton icon={ChevronLeft} label="Back" onPress={onBack} />
      </header>
      <h1 className="title screen-title">Stages</h1>
      <p className="body placeholder-text">The stage map is coming in a later milestone.</p>
    </main>
  )
}
