// How many levels of a stage are solved. See docs/components.md → ProgressBar.
// The count beside the bar carries the meaning; the yellow fill only reinforces it.
export function ProgressBar({ value, max, label }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  return (
    <div className="pz-progress">
      <div
        className="pz-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} of ${max}`}
      >
        <div className="pz-progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <span className="pz-progress-count" aria-hidden="true">
        {value} / {max}
      </span>
    </div>
  )
}
