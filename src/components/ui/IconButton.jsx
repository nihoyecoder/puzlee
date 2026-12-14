// Round 48px white icon button (Back, the launch-news bell). See docs/components.md → IconButton.
// It has no visible label, so `label` becomes its accessible name.
// dot: a small lemon dot for something new (say it in the label too, e.g. "Launch news, new").
export function IconButton({ icon: Icon, label, dot = false, onPress }) {
  return (
    <button type="button" className="pz-iconbtn" aria-label={label} onClick={onPress}>
      <Icon className="pz-icon" strokeWidth={2.25} aria-hidden="true" />
      {dot && <span className="pz-iconbtn-dot" />}
    </button>
  )
}
