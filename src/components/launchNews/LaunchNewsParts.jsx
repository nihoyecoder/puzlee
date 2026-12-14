import { useEffect, useRef, useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { Button } from '../ui/Button.jsx'
import { shareGame } from '../../systems/share/share.js'
import { useLaunchNews } from '../../systems/launchNews/launchNewsContext.js'

const ICON = { strokeWidth: 2.25, 'aria-hidden': true }

// "Share with a friend": the phone's share menu, or the link copied where there is none
// (the label then says "Link copied" for a moment).
export function ShareButton({ variant = 'text' }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <>
      <Button variant={variant} block onPress={async () => setCopied((await shareGame()) === 'copied')}>
        {copied ? 'Link copied' : 'Share with a friend'}
      </Button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
    </>
  )
}

// A small card saying the player is on the list: the solve-sheet card's thank-you, and what the
// end-of-demo and locked sheets show instead of the form. (Not drawn in Figma yet: built from the
// launch nudge card with the done sheet's check.)
// focusOnMount: take focus when it appears (it just replaced the form the player was using).
export function OnTheList({ email, focusOnMount = false }) {
  const card = useRef(null)
  useEffect(() => {
    if (focusOnMount) card.current?.focus({ preventScroll: true })
  }, [focusOnMount])
  return (
    <div className="pz-nudge is-done" ref={card} tabIndex={focusOnMount ? -1 : undefined}>
      <Check className="pz-icon pz-nudge-icon" {...ICON} />
      <div className="pz-nudge-copy">
        <p className="pz-nudge-title">You’re on the list</p>
        <p className="pz-nudge-text">{email ? `We’ll email ${email} at launch.` : 'We’ll email you at launch.'}</p>
      </div>
    </div>
  )
}

// The launch nudge on the solve sheet (Figma "Launch nudge"): one tap target that opens the launch
// news sheet. Once the player is on the list it turns into the thank-you card.
export function LaunchNudge() {
  const { news, openNews } = useLaunchNews()
  if (news.email) return <OnTheList email={news.email} />
  return (
    <button type="button" className="pz-nudge" onClick={() => openNews({ view: 'form' })}>
      <Bell className="pz-icon pz-nudge-icon" {...ICON} />
      <span className="pz-nudge-copy">
        <span className="pz-nudge-title">Want more puzzles?</span>
        <span className="pz-nudge-text">Get launch news by email.</span>
      </span>
      <span className="pz-nudge-link">Notify me</span>
    </button>
  )
}
