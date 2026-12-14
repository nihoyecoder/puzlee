import { useEffect } from 'react'
import { CompletionSheet } from '../components/CompletionSheet.jsx'
import { Button } from '../components/ui/Button.jsx'
import { EndOfDemoSheet } from '../components/launchNews/EndOfDemoSheet.jsx'
import { LaunchNudge } from '../components/launchNews/LaunchNewsParts.jsx'
import { useLaunchNews } from '../systems/launchNews/launchNewsContext.js'

// Design review only: ?preview&sheet=… opens one launch-news sheet over Home, so each can be
// checked against Figma without playing to it. Nothing here is reachable without ?preview.
// - news, done: the launch news sheet (form, or "You're on the list!")
// - locked, boss: the locked level sheet (normal, or the Boss Level's title)
// - demo-end: the end of demo sheet (as after Level 3, with 3 of 10 solved)
// - solve: the solve sheet with the launch nudge card (as after a clean Level 2 solve)
export function SheetGallery({ sheet, onClose }) {
  const { openNews, openLocked } = useLaunchNews()

  useEffect(() => {
    if (sheet === 'news') openNews({ view: 'form' })
    else if (sheet === 'done') openNews({ view: 'done' })
    else if (sheet === 'locked') openLocked()
    else if (sheet === 'boss') openLocked({ boss: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (sheet === 'demo-end') {
    return (
      <div className="sheet-gallery">
        <EndOfDemoSheet solved={3} onReplay={onClose} />
      </div>
    )
  }
  if (sheet === 'solve') {
    return (
      <div className="sheet-gallery">
        <CompletionSheet
          subtitle="Level 2"
          stats={[
            { label: 'Time', value: '1:42' },
            { label: 'Moves', value: '14' },
            { label: 'Hints', value: '0' },
          ]}
          extra={<LaunchNudge />}
        >
          <Button variant="text" block onPress={onClose}>
            Replay
          </Button>
          <Button variant="reward" block onPress={onClose}>
            Next level
          </Button>
        </CompletionSheet>
      </div>
    )
  }
  return null
}
