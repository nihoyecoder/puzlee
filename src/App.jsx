import { useCallback, useEffect, useState } from 'react'
import { LaunchScreen } from './screens/LaunchScreen.jsx'
import { HomeScreen } from './screens/HomeScreen.jsx'
import { GameplayScreen } from './screens/GameplayScreen.jsx'
import { StagesScreen } from './screens/StagesScreen.jsx'
import { SettingsScreen } from './screens/SettingsScreen.jsx'
import { SheetGallery } from './screens/SheetGallery.jsx'
import { LaunchNewsProvider } from './systems/launchNews/LaunchNewsProvider.jsx'
import { clearNews } from './systems/launchNews/launchNews.js'
import { getLevel } from './puzzles/levels.js'
import { applyFreshParam, loadProgress, markFirstRunDone, markLevelSolved, solvedCount } from './systems/progress/progressStore.js'

// Which screen shows is plain state here: no routing library.
//
// Testing helpers in the address:
// - ?fresh: clears saved progress and launch news first (combine it with the others)
// - ?dev: straight to Level 1 with the solution viewer
// - ?level=2: straight to that level of Stage 1 (Levels 2 and 3 show "Coming soon")
// - ?preview: launch news shows and works but sends nothing (src/systems/launchNews/launchNews.js);
//   ?preview&sheet=news|done|locked|boss|demo-end|solve also opens one of its sheets over Home
//
// Everyone else goes Launch → Home. The launch screen sits on top of Home and waits for
// "Let’s Solve"; while it shows, Home underneath is `inert` (no focus, hidden from screen
// readers) so Tab can't reach hidden buttons.
if (applyFreshParam()) clearNews()
const params = new URLSearchParams(window.location.search)
const DEV = params.has('dev')
const START_LEVEL = getLevel(1, Number(params.get('level'))) ? { stage: 1, level: Number(params.get('level')) } : null
const GALLERY = params.has('preview') ? params.get('sheet') : null

export default function App() {
  return (
    <LaunchNewsProvider>
      <Game />
    </LaunchNewsProvider>
  )
}

function Game() {
  const [progress, setProgress] = useState(loadProgress)
  // The level on the puzzle screen. Home's Play opens the saved current level; "Next level" on
  // the solve sheet opens the next one, even one that isn't built yet ("Coming soon").
  const [openLevel, setOpenLevel] = useState(() => START_LEVEL ?? progress.current)
  const [screen, setScreen] = useState(DEV || START_LEVEL ? 'gameplay' : 'home')
  const [showLaunch, setShowLaunch] = useState(!(DEV || START_LEVEL || GALLERY))
  const [settingsBackTo, setSettingsBackTo] = useState('home')
  const [gallery, setGallery] = useState(GALLERY)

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

  const play = () => {
    setOpenLevel(progress.current)
    setScreen('gameplay')
  }

  return (
    <>
      <div inert={showLaunch}>
        {screen === 'home' && <HomeScreen progress={progress} onPlay={play} />}
        {screen === 'home' && gallery && <SheetGallery sheet={gallery} onClose={() => setGallery(null)} />}
        {screen === 'gameplay' && (
          <GameplayScreen
            key={`${openLevel.stage}-${openLevel.level}`}
            stage={openLevel.stage}
            level={openLevel.level}
            dev={DEV}
            solvedInStage={solvedCount(progress, openLevel.stage)}
            onBack={() => setScreen('home')}
            onSettings={() => openSettings('gameplay')}
            onSolved={(solvedStage, solvedLevel) => setProgress(markLevelSolved(solvedStage, solvedLevel))}
            onNextLevel={setOpenLevel}
          />
        )}
        {/* Stages has no entry point right now (it waits for the stage map design); kept for later. */}
        {screen === 'stages' && <StagesScreen onBack={() => setScreen('home')} />}
        {screen === 'settings' && <SettingsScreen onBack={() => setScreen(settingsBackTo)} />}
      </div>

      {showLaunch && <LaunchScreen onDone={endLaunch} />}
    </>
  )
}
