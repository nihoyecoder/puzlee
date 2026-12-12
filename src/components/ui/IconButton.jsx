// Round 48px icon button for the top bar (Back, Settings). See docs/components.md → ToolButton.
// It has no visible label, so `label` becomes its accessible name.
// warm: wood-tint look (Home Settings).
export function IconButton({ icon: Icon, label, warm = false, onPress }) {
  return (
    <button type="button" className={warm ? 'pz-iconbtn is-warm' : 'pz-iconbtn'} aria-label={label} onClick={onPress}>
      <Icon className="pz-icon" strokeWidth={2.25} aria-hidden="true" />
    </button>
  )
}
