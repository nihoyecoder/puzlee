import { Bell } from 'lucide-react'
import { IconButton } from '../ui/IconButton.jsx'
import { useLaunchNews } from '../../systems/launchNews/launchNewsContext.js'

// The launch-news bell: the top-right button on Home (Figma 45:323) and in the puzzle screen's
// top bar (Figma 45:335), where Settings used to be. Tapping it opens the launch news sheet
// (Figma 47:336). See docs/components.md → Launch news.
//
// It always shows. While sign-up is off (the live site until an email service is connected) the
// sheet it opens says launch news is coming, with no form, and the bell never shows its dot.
// - dot: something new (Home passes it after the first solve). The puzzle screen never passes
//   it: nothing asks for attention while a puzzle is on screen.
export function LaunchNewsBell({ dot = false }) {
  const { news, openNews, markBellSeen } = useLaunchNews()

  const label = news.email ? 'Launch news: you’re on the list' : dot ? 'Launch news, new' : 'Launch news'
  const open = () => {
    // Opening the sheet from anywhere clears Home's dot.
    if (!news.bellSeen) markBellSeen()
    openNews()
  }
  return <IconButton icon={Bell} label={label} dot={dot} onPress={open} />
}
