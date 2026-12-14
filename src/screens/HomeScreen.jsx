import { Bell } from 'lucide-react'
import { IconButton } from '../components/ui/IconButton.jsx'
import { Button } from '../components/ui/Button.jsx'
import { bellHasDot } from '../systems/launchNews/launchNews.js'
import { useLaunchNews } from '../systems/launchNews/launchNewsContext.js'
import { solvedTotal } from '../systems/progress/progressStore.js'
import logoImage from '../assets/images/logo-home.webp'
import chestImage from '../assets/images/chest-level1.webp'
import plinthImage from '../assets/images/home-plinth.svg'

// Home (Figma "Home · revised" 45:323, 360 × 760). See docs/user-flow-and-ia.md → Home.
// Header: the small logo, and the launch-news bell (only while sign-up is open: today that means
// ?preview). Middle: the Level 1 chest on its plinth, centred in the height left over. Bottom:
// Play, the one button. Before the first solve nothing competes with Play; after it, the bell
// shows one small dot until it is opened.
//
// The chest says "LEVEL 1": when Level 2 can be played, Home needs art for it (or a number on it).
export function HomeScreen({ progress, onPlay }) {
  const { enabled, news, openNews, markBellSeen } = useLaunchNews()
  const { level } = progress.current
  const dot = enabled && bellHasDot({ news, solvedTotal: solvedTotal(progress) })
  const bellLabel = news.email ? 'Launch news: you’re on the list' : dot ? 'Launch news, new' : 'Launch news'

  const openBell = () => {
    if (!news.bellSeen) markBellSeen()
    openNews()
  }

  return (
    <main className="screen home">
      <header className="home-header">
        <h1 className="home-logo">
          <img src={logoImage} width="51" height="56" alt="Puzzle Rot" />
        </h1>
        {enabled && <IconButton icon={Bell} label={bellLabel} warm dot={dot} onPress={openBell} />}
      </header>

      <div className="home-art">
        <div className="home-chest">
          <img className="home-chest-plinth" src={plinthImage} alt="" />
          <img className="home-chest-image" src={chestImage} width="284" height="227" alt="" />
        </div>
      </div>

      <div className="home-actions">
        {/* The chest shows the level; the button's spoken name says it too. */}
        <Button variant="primary" block aria-label={`Play Level ${level}`} onPress={onPlay}>
          Play
        </Button>
      </div>
    </main>
  )
}
