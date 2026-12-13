import { useEffect, useRef } from 'react'

// The bottom sheet that rises after a puzzle's release moment. See docs/components.md →
// CompletionSheet. It confirms the solve, keeps a record (never a score) and offers the next step.
// - eyebrow: which puzzle ("Stage 1 · Level 1")
// - stats: up to three { label, value, note } (note: a small line under the label, "Target: 13")
// - children: the action buttons, main one first
// It marks itself data-hud="bottom", so the camera frames the solved puzzle in the space above it.
export function CompletionSheet({ eyebrow, title = 'Solved', stats, children }) {
  const heading = useRef(null)

  // Screen readers land on "Solved", and keyboard focus moves into the sheet.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section className="pz-sheet game-sheet" role="dialog" aria-labelledby="completion-title" data-hud="bottom">
      <p className="pz-sheet-eyebrow">{eyebrow}</p>
      <h2 className="pz-sheet-title" id="completion-title" tabIndex={-1} ref={heading}>
        {title}
      </h2>
      <dl className="pz-stats">
        {stats.slice(0, 3).map(({ label, value, note }) => (
          <div className="pz-stat" key={label}>
            <dt className="pz-stat-label">{label}</dt>
            <dd className="pz-stat-value">{value}</dd>
            {note && <dd className="pz-stat-note">{note}</dd>}
          </div>
        ))}
      </dl>
      <div className="game-sheet-actions">{children}</div>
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
