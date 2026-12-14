// Pill button for screen-level actions. See docs/components.md → Button.
// variant: primary (at most one per screen) | reward | secondary | text
// warm: wood-tint look for a secondary button.
// type: 'submit' for a form's main button (the form then handles the press).
// disabled: looks dimmed and says so to screen readers (aria-disabled), but stays focusable and
//   pressable, so the form can point to what's missing. Only for forms: see docs/components.md.
// describedBy: id of a text that explains the button (for example why it is disabled).
export function Button({ variant = 'primary', icon: Icon, block = false, warm = false, type = 'button', disabled = false, describedBy, onPress, children, ...rest }) {
  const className = ['pz-btn', `pz-btn-${variant}`, block && 'pz-btn-block', warm && 'is-warm', disabled && 'is-disabled'].filter(Boolean).join(' ')
  return (
    <button
      type={type}
      className={className}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      onClick={disabled ? undefined : onPress}
      {...rest}
    >
      {Icon && <Icon className="pz-icon" strokeWidth={2.25} aria-hidden="true" />}
      {children}
    </button>
  )
}
