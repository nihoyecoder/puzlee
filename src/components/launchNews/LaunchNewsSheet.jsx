import { Fragment, useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { Button } from '../ui/Button.jsx'
import { Sheet, SheetHeading } from '../ui/Sheet.jsx'
import { SignupForm } from './SignupForm.jsx'
import { ShareButton } from './LaunchNewsParts.jsx'
import { useLaunchNews } from '../../systems/launchNews/launchNewsContext.js'

const TITLE_ID = 'launch-news-title'

// The launch news sheet (Figma "Launch news sheet" 47:336 and "· done"). Opened by the bell, the
// solve-sheet card and the locked-level sheet. While sign-up is off (the live site until an email
// service is connected) only the bell opens it: the form is a dummy and its ending says so. Views:
// - form: email, consent, "Notify me at launch", "Not now"
// - done: "You're on the list!" with the address shown back, so a typo can be caught
//   ("Wrong email? Change it" goes back to the form with the address filled in)
// `view` picks the first view; by default the form, or done if this phone already signed up.
export function LaunchNewsSheet({ view: firstView, onClose }) {
  const { mode, news } = useLaunchNews()
  const [view, setView] = useState(() => firstView ?? (news.email ? 'done' : 'form'))

  return (
    <Sheet titleId={TITLE_ID} onClose={onClose}>
      {/* Keyed, so switching view puts in a new title, which takes focus (SheetHeading). */}
      {view === 'form' ? (
        <Fragment key="form">
          <SheetHeading icon={Bell} tone="news" titleId={TITLE_ID} title="Get launch news">
            <p className="pz-sheet-body">Puzzle Rot is coming to Android. We’ll email you when it launches, plus the odd playtest invite.</p>
          </SheetHeading>
          <SignupForm
            initialEmail={news.email ?? ''}
            secondary={
              <Button variant="text" block onPress={onClose}>
                Not now
              </Button>
            }
            onSignedUp={() => setView('done')}
          />
        </Fragment>
      ) : mode === 'off' ? (
        // The dummy form's ending (live site, no email service yet): nothing was saved, so say so.
        <Fragment key="not-yet">
          <SheetHeading icon={Bell} tone="news" titleId={TITLE_ID} title="Thanks! Sign-up opens soon">
            <p className="pz-sheet-body">Launch news isn’t connected yet, so we couldn’t save your email. Please check back soon.</p>
          </SheetHeading>
          <div className="pz-sheet-actions">
            <Button variant="primary" block onPress={onClose}>
              Back to puzzles
            </Button>
            <ShareButton />
          </div>
        </Fragment>
      ) : (
        <Fragment key="done">
          <SheetHeading icon={Check} tone="done" titleId={TITLE_ID} title="You’re on the list!">
            {/* Done without signing up happens only in the preview gallery: it shows a sample address. */}
            <p className="pz-sheet-body">We’ll email {news.email ?? 'you@example.com'} when Puzzle Rot launches on Android.</p>
            <button type="button" className="pz-text-link" onClick={() => setView('form')}>
              Wrong email? Change it
            </button>
          </SheetHeading>
          <div className="pz-sheet-actions">
            <Button variant="primary" block onPress={onClose}>
              Back to puzzles
            </Button>
            <ShareButton />
          </div>
          {mode === 'preview' && <p className="pz-sheet-note">Preview: nothing was sent.</p>}
        </Fragment>
      )}
    </Sheet>
  )
}
