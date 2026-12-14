// Round 48px icon button (Back, Settings, the Home bell). See docs/components.md → IconButton.
// It has no visible label, so `label` becomes its accessible name.
// warm: wood-tint look (the Home bell).
// dot: a small lemon dot for something new (say it in the label too, e.g. "Launch news, new").
export function IconButton({ icon: Icon, label, warm = false, dot = false, onPress }) {
  return (
    <button type="button" className={warm ? 'pz-iconbtn is-warm' : 'pz-iconbtn'} aria-label={label} onClick={onPress}>
      <Icon className="pz-icon" strokeWidth={2.25} aria-hidden="true" />
      {dot && <span className="pz-iconbtn-dot" />}
    </button>
  )
}
