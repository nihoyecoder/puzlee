import { useEffect, useRef } from 'react'

// The bottom sheet that rises after a puzzle's release moment (Figma "Level 2 Solve · revised").
// See docs/components.md → CompletionSheet. It confirms the solve, keeps a record (never a score)
// and offers the next step. It leaves the solved puzzle in view above it.
// - subtitle: which level ("Level 2"), under "Solved"
// - stats: up to three { label, value } tiles (Time, Moves, Hints)
// - extra: an optional card between the stats and the buttons (the launch nudge)
// - children: the buttons, in screen order ("Replay" text button above "Next level")
// It marks itself data-hud="bottom", so the camera frames the solved puzzle in the space above it.
export function CompletionSheet({ title = 'Solved', subtitle, stats, extra = null, children }) {
  const heading = useRef(null)

  // Screen readers land on "Solved", and keyboard focus moves into the sheet.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section className="pz-sheet game-sheet" role="dialog" aria-labelledby="completion-title" data-hud="bottom">
      <div className="pz-sheet-grabber" aria-hidden="true" />
      <div className="pz-sheet-heading is-tight">
        <h2 className="pz-sheet-title" id="completion-title" tabIndex={-1} ref={heading}>
          {title}
        </h2>
        {subtitle && <p className="pz-sheet-subtitle">{subtitle}</p>}
      </div>
      <dl className="pz-stats">
        {stats.slice(0, 3).map(({ label, value }) => (
          <div className="pz-stat" key={label}>
            <dt className="pz-stat-label">{label}</dt>
            <dd className="pz-stat-value">{value}</dd>
          </div>
        ))}
      </dl>
      {extra}
      <div className="pz-sheet-actions">{children}</div>
    </section>
  )
}

/** Play time as m:ss (h:mm:ss from an hour). */
export function formatTime(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}
