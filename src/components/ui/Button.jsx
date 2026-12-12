// Pill button for screen-level actions. See docs/components.md → Button.
// variant: primary (at most one per screen) | reward | secondary | text
// warm: wood-tint look for a secondary button (Home "Rate us").
export function Button({ variant = 'primary', icon: Icon, block = false, warm = false, onPress, children }) {
  const className = ['pz-btn', `pz-btn-${variant}`, block && 'pz-btn-block', warm && 'is-warm'].filter(Boolean).join(' ')
  return (
    <button type="button" className={className} onClick={onPress}>
      {Icon && <Icon className="pz-icon" strokeWidth={2.25} aria-hidden="true" />}
      {children}
    </button>
  )
}
