import { Bell } from 'lucide-react'
import { IconButton } from '../ui/IconButton.jsx'
import { useLaunchNews } from '../../systems/launchNews/launchNewsContext.js'

// The launch-news bell: the top-right button on Home (Figma 45:323) and in the puzzle screen's
// top bar (Figma 45:335), where Settings used to be. Tapping it opens the launch news sheet
// (Figma 47:336). See docs/components.md → Launch news.
//
// It shows only while sign-up is open (today: ?preview in the address). Otherwise it draws
// `fallback`: the puzzle screen's top bar passes an empty spacer so its title stays centred.
// - dot: something new (Home passes it after the first solve). The puzzle screen never passes
//   it: nothing asks for attention while a puzzle is on screen.
export function LaunchNewsBell({ dot = false, fallback = null }) {
  const { enabled, news, openNews, markBellSeen } = useLaunchNews()
  if (!enabled) return fallback

  const label = news.email ? 'Launch news: you’re on the list' : dot ? 'Launch news, new' : 'Launch news'
  const open = () => {
    // Opening the sheet from anywhere clears Home's dot.
    if (!news.bellSeen) markBellSeen()
    openNews()
  }
  return <IconButton icon={Bell} label={label} dot={dot} onPress={open} />
}
