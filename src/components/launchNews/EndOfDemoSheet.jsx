import { useState } from 'react'
import { Star } from 'lucide-react'
import { Button } from '../ui/Button.jsx'
import { ProgressBar } from '../ui/ProgressBar.jsx'
import { SheetHeading } from '../ui/Sheet.jsx'
import { SignupForm } from './SignupForm.jsx'
import { OnTheList, ShareButton } from './LaunchNewsParts.jsx'
import { useLaunchNews } from '../../systems/launchNews/launchNewsContext.js'
import { LEVELS_PER_STAGE } from '../../systems/progress/progressStore.js'

const TITLE_ID = 'demo-end-title'

// The end of demo sheet (Figma "End of demo sheet"): replaces the usual solve sheet after the
// demo's last level (Level 3, src/puzzles/levels.js). Like the solve sheet it leaves the solved
// puzzle in view above it. The form is inline: the strongest moment to ask, one tap fewer.
// - Already on the list: the form gives way to "You're on the list" and Share.
// - Sign-up off (the live site today): no form, only "Replay a level".
// - solved: Stage 1 levels solved, for the progress bar; onReplay: "Replay a level" (goes Home
//   until the stage map exists).
export function EndOfDemoSheet({ solved, onReplay }) {
  const { enabled, news } = useLaunchNews()
  const [justSignedUp, setJustSignedUp] = useState(false)
  const replay = (variant) => (
    <Button variant={variant} block onPress={onReplay}>
      Replay a level
    </Button>
  )

  return (
    <section className="pz-sheet game-sheet" role="dialog" aria-labelledby={TITLE_ID} data-hud="bottom">
      <div className="pz-sheet-grabber" aria-hidden="true" />
      <SheetHeading icon={Star} tone="reward" titleId={TITLE_ID} title="You beat the demo!">
        <p className="pz-sheet-body">Levels 4 to 10 and the Stage 1 Boss Level arrive when Puzzle Rot launches on Android.</p>
      </SheetHeading>
      <div className="pz-sheet-progress">
        <p className="pz-sheet-label" aria-hidden="true">
          Stage 1
        </p>
        <ProgressBar value={solved} max={LEVELS_PER_STAGE} label="Stage 1 levels solved" />
      </div>
      {!enabled && <div className="pz-sheet-actions">{replay('primary')}</div>}
      {enabled && news.email && (
        <>
          <OnTheList email={news.email} focusOnMount={justSignedUp} />
          <div className="pz-sheet-actions">
            <ShareButton variant="primary" />
            {replay('text')}
          </div>
        </>
      )}
      {enabled && !news.email && <SignupForm secondary={replay('text')} onSignedUp={() => setJustSignedUp(true)} />}
    </section>
  )
}
