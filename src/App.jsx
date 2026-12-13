import { useCallback, useEffect, useState } from 'react'
import { LaunchScreen } from './screens/LaunchScreen.jsx'
import { HomeScreen } from './screens/HomeScreen.jsx'
import { GameplayScreen } from './screens/GameplayScreen.jsx'
import { StagesScreen } from './screens/StagesScreen.jsx'
import { SettingsScreen } from './screens/SettingsScreen.jsx'
import { applyFreshParam, loadProgress, markFirstRunDone, markLevelSolved } from './systems/progress/progressStore.js'

// Which screen shows is plain state here: no routing library.
//
// ?dev in the address goes straight to the puzzle with the solution viewer (for testing).
//
// Everyone goes Launch → Home. The launch screen sits on top of Home and
// waits for "Let’s Solve"; while it shows, Home underneath is `inert`
// (no focus, hidden from screen readers) so Tab can't reach hidden buttons.
const DEV = new URLSearchParams(window.location.search).has('dev')

export default function App() {
  const [progress, setProgress] = useState(() => {
    applyFreshParam() // ?fresh in the address clears progress (for testing)
    return loadProgress()
  })
  const [screen, setScreen] = useState(DEV ? 'gameplay' : 'home')
  const [showLaunch, setShowLaunch] = useState(!DEV)
  const [settingsBackTo, setSettingsBackTo] = useState('home')

  const endLaunch = useCallback(() => setShowLaunch(false), [])

  // firstRunDone no longer changes the flow, but it stays in saved progress
  // (older saves have it, later features may use it). It is set the first
  // time the player reaches gameplay.
  useEffect(() => {
    if (screen === 'gameplay' && !progress.firstRunDone) {
      setProgress(markFirstRunDone())
    }
  }, [screen, progress.firstRunDone])

  const openSettings = (from) => {
    setSettingsBackTo(from)
    setScreen('settings')
  }

  const { stage, level } = progress.current

  return (
    <>
      <div inert={showLaunch}>
        {screen === 'home' && (
          <HomeScreen
            progress={progress}
            onPlay={() => setScreen('gameplay')}
            onSettings={() => openSettings('home')}
          />
        )}
        {screen === 'gameplay' && (
          <GameplayScreen
            stage={stage}
            level={level}
            dev={DEV}
            onBack={() => setScreen('home')}
            onSettings={() => openSettings('gameplay')}
            onSolved={(solvedStage, solvedLevel) => setProgress(markLevelSolved(solvedStage, solvedLevel))}
          />
        )}
        {/* Stages has no entry point right now (removed from Home); kept for later. */}
        {screen === 'stages' && <StagesScreen onBack={() => setScreen('home')} />}
        {screen === 'settings' && <SettingsScreen onBack={() => setScreen(settingsBackTo)} />}
      </div>

      {showLaunch && <LaunchScreen onDone={endLaunch} />}
    </>
  )
}
