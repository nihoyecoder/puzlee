// Round 48px icon button for the top bar (Back, Settings). See docs/components.md → ToolButton.
// It has no visible label, so `label` becomes its accessible name.
export function IconButton({ icon: Icon, label, onPress }) {
  return (
    <button type="button" className="pz-iconbtn" aria-label={label} onClick={onPress}>
      <Icon className="pz-icon" strokeWidth={2.25} aria-hidden="true" />
    </button>
  )
}
