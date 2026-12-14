import { useId, useRef, useState } from 'react'
import { Check, Mail } from 'lucide-react'
import { Button } from '../ui/Button.jsx'
import { isValidEmail } from '../../systems/launchNews/launchNews.js'
import { useLaunchNews } from '../../systems/launchNews/launchNewsContext.js'

// The privacy page (public/privacy.html). It opens in a new tab so the form keeps what was typed.
export const PRIVACY_URL = `${import.meta.env.BASE_URL}privacy.html`

// Email field (Figma "Email field"): type=email and autocomplete=email, so the phone offers the
// player's address. The placeholder is ink-muted, typed text is ink.
function EmailField({ id, value, onChange, inputRef }) {
  return (
    <div className="pz-field">
      <label className="pz-field-label" htmlFor={id}>
        Email
      </label>
      <div className="pz-field-box">
        <Mail className="pz-icon pz-field-icon" strokeWidth={2.25} aria-hidden="true" />
        <input
          ref={inputRef}
          id={id}
          className="pz-field-input"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          placeholder="you@example.com"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  )
}

// Consent (Figma "Consent"): starts unticked. Tapping anywhere on the row ticks it; the privacy
// link inside opens the privacy page instead. The tick is drawn bolder than other icons so it
// still reads at 16px.
function Consent({ checked, onChange, inputRef }) {
  return (
    <label className="pz-consent">
      <span className="pz-checkbox">
        <input ref={inputRef} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <Check className="pz-checkbox-mark" strokeWidth={3} aria-hidden="true" />
      </span>
      <span className="pz-consent-text">
        Email me launch news and the odd playtest invite. Unsubscribe anytime.{' '}
        <a href={PRIVACY_URL} target="_blank" rel="noopener">
          Privacy policy
        </a>
      </span>
    </label>
  )
}

/**
 * The launch-news form: email, consent, "Notify me at launch", then `secondary` (a text button
 * such as "Not now"). The button looks disabled until the email is valid and the box is ticked;
 * pressed anyway, it moves focus to whatever is missing. `onSignedUp(email)` runs once the
 * address is on the list. In preview a small line says nothing is sent.
 */
export function SignupForm({ initialEmail = '', secondary, onSignedUp }) {
  const { mode, signUp } = useLaunchNews()
  const id = useId()
  const [email, setEmail] = useState(initialEmail)
  const [agreed, setAgreed] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const emailInput = useRef(null)
  const consentInput = useRef(null)
  const valid = isValidEmail(email)
  const missing = !valid ? 'Enter your email address first.' : !agreed ? 'Tick the box to agree first.' : ''

  const submit = async (event) => {
    event.preventDefault()
    if (sending) return
    if (!valid) return emailInput.current?.focus()
    if (!agreed) return consentInput.current?.focus()
    const address = email.trim()
    setSending(true)
    setFailed(false)
    try {
      await signUp(address)
      onSignedUp?.(address)
    } catch {
      setFailed(true)
      setSending(false)
    }
  }

  return (
    <form className="pz-form" noValidate onSubmit={submit}>
      <EmailField id={`${id}email`} value={email} onChange={setEmail} inputRef={emailInput} />
      <Consent checked={agreed} onChange={setAgreed} inputRef={consentInput} />
      {failed && (
        <p className="pz-form-error" role="alert">
          That didn’t go through. Please try again later.
        </p>
      )}
      <div className="pz-sheet-actions">
        <Button type="submit" variant="primary" block disabled={Boolean(missing) || sending} describedBy={missing ? `${id}why` : undefined}>
          {sending ? 'Sending...' : 'Notify me at launch'}
        </Button>
        {secondary}
      </div>
      <p className="sr-only" id={`${id}why`}>
        {missing}
      </p>
      {mode === 'preview' && <p className="pz-sheet-note">Preview: nothing is sent.</p>}
      {mode === 'off' && <p className="pz-sheet-note">Sign-up isn’t open yet, so nothing is sent.</p>}
    </form>
  )
}
