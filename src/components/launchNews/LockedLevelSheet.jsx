import { Lock } from 'lucide-react'
import { Button } from '../ui/Button.jsx'
import { Sheet, SheetHeading } from '../ui/Sheet.jsx'
import { OnTheList } from './LaunchNewsParts.jsx'
import { useLaunchNews } from '../../systems/launchNews/launchNewsContext.js'

const TITLE_ID = 'locked-level-title'

// The locked level sheet (Figma "Locked level sheet"): for a tap on a level past the demo on the
// stage map. The stage map isn't built yet, so for now it opens only from the preview gallery.
// - boss: the Boss Level's title, "The Boss Level unlocks at launch"
// "Notify me at launch" opens the launch news sheet. Already on the list: one OK button.
export function LockedLevelSheet({ boss = false, onClose }) {
  const { news, openNews } = useLaunchNews()
  return (
    <Sheet titleId={TITLE_ID} onClose={onClose}>
      <SheetHeading icon={Lock} tone="locked" titleId={TITLE_ID} title={boss ? 'The Boss Level unlocks at launch' : 'Unlocks at launch'}>
        <p className="pz-sheet-body">Level 4 and the rest of Stage 1, including the Boss Level, come with the full game on Android.</p>
      </SheetHeading>
      {news.email ? (
        <>
          <OnTheList email={news.email} />
          <div className="pz-sheet-actions">
            <Button variant="primary" block onPress={onClose}>
              OK
            </Button>
          </div>
        </>
      ) : (
        <div className="pz-sheet-actions">
          <Button variant="primary" block onPress={() => openNews({ view: 'form' })}>
            Notify me at launch
          </Button>
          <Button variant="text" block onPress={onClose}>
            Keep playing
          </Button>
        </div>
      )}
    </Sheet>
  )
}
