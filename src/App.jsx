import { useCallback, useEffect, useState } from 'react'
import { SplashScreen } from './screens/SplashScreen.jsx'
import { HomeScreen } from './screens/HomeScreen.jsx'
import { GameplayScreen } from './screens/GameplayScreen.jsx'
import { StagesScreen } from './screens/StagesScreen.jsx'
import { SettingsScreen } from './screens/SettingsScreen.jsx'
import { applyFreshParam, loadProgress, markFirstRunDone } from './systems/progress/progressStore.js'

// Which screen shows is plain state here: no routing library.
// See docs/user-flow-and-ia.md → section 1, "Getting into a level".
//
// - First time (nothing saved yet): straight into gameplay at Stage 1, Level 1.
// - Returning player: Home.
// The launch screen sits on top while the next screen loads underneath,
// so its 3D is ready by the time the launch screen fades.
export default function App() {
  const [progress, setProgress] = useState(() => {
    applyFreshParam() // ?fresh in the address clears progress (for testing)
    return loadProgress()
  })
  const [screen, setScreen] = useState(() => (progress.firstRunDone ? 'home' : 'gameplay'))
  const [showSplash, setShowSplash] = useState(true)
  const [settingsBackTo, setSettingsBackTo] = useState('home')

  const endSplash = useCallback(() => setShowSplash(false), [])

  // The first run counts as done the moment the player actually sees gameplay.
  useEffect(() => {
    if (!showSplash && screen === 'gameplay' && !progress.firstRunDone) {
      setProgress(markFirstRunDone())
    }
  }, [showSplash, screen, progress.firstRunDone])

  const openSettings = (from) => {
    setSettingsBackTo(from)
    setScreen('settings')
  }

  const { stage, level } = progress.current

  return (
    <>
      {screen === 'home' && (
        <HomeScreen
          progress={progress}
          onContinue={() => setScreen('gameplay')}
          onStages={() => setScreen('stages')}
          onSettings={() => openSettings('home')}
        />
      )}
      {screen === 'gameplay' && (
        <GameplayScreen
          stage={stage}
          level={level}
          onBack={() => setScreen('home')}
          onSettings={() => openSettings('gameplay')}
        />
      )}
      {screen === 'stages' && <StagesScreen onBack={() => setScreen('home')} />}
      {screen === 'settings' && <SettingsScreen onBack={() => setScreen(settingsBackTo)} />}

      {showSplash && <SplashScreen onDone={endSplash} />}
    </>
  )
}
