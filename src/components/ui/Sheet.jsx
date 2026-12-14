import { useEffect, useLayoutEffect, useRef } from 'react'

// A bottom sheet over the screen (docs/components.md → Sheet), for the launch-news sheets.
// It is the browser's <dialog> in modal mode, which gives for free: the screen behind is dimmed
// (--scrim) and can't be reached until the sheet closes, and Escape (or the back gesture) closes
// it. Tapping the dimmed area closes it too.
// - titleId: the id of the sheet's title (SheetHeading), which names the dialog and gets focus
// - onClose: the parent closes the sheet by no longer rendering it
// The solve sheet is not one of these: it leaves the solved puzzle in view (CompletionSheet).
export function Sheet({ titleId, onClose, children }) {
  const dialog = useRef(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  // Opened before the title's own effect focuses it (layout effects run first).
  useLayoutEffect(() => {
    const d = dialog.current
    if (d && !d.open) d.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="sheet-dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        close.current?.()
      }}
      onClick={(e) => {
        // A tap on the dimmed area lands on the <dialog> itself; taps on the sheet land inside it.
        if (e.target === e.currentTarget) close.current?.()
      }}
    >
      <div className="pz-sheet">
        <div className="pz-sheet-grabber" aria-hidden="true" />
        {children}
      </div>
    </dialog>
  )
}

// The top of a sheet (Figma "Heading"): an optional round badge with an icon, the title, then
// whatever comes as children (a short body, a link). The title takes focus when it appears, so a
// screen reader starts there.
// tone: the badge colours: 'news' (bell), 'done' (check), 'reward' (star), 'locked' (lock).
export function SheetHeading({ icon: Icon, tone = 'news', titleId, title, children }) {
  const heading = useRef(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="pz-sheet-heading">
      {Icon && (
        <span className={`pz-badge is-${tone}`}>
          <Icon className="pz-icon pz-badge-icon" strokeWidth={2.25} aria-hidden="true" />
        </span>
      )}
      <h2 className="title pz-sheet-heading-title" id={titleId} tabIndex={-1} ref={heading}>
        {title}
      </h2>
      {children}
    </div>
  )
}
