// Haptic feedback. For now this uses the browser's vibration (Android Chrome; iPhones ignore it).
// The Android app will switch to Capacitor's Haptics plugin in the packaging phase.

const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
const buzz = (pattern) => {
  if (canVibrate()) navigator.vibrate(pattern)
}

let lastBump = 0

export const haptics = {
  /** A piece picked up. */
  tick: () => buzz(8),
  /** A piece pressed against something (at most every 300 ms, so a long push doesn't rattle). */
  bump: () => {
    const now = performance.now()
    if (now - lastBump < 300) return
    lastBump = now
    buzz(5)
  },
  /** The solve snap: the piece comes free. */
  snap: () => buzz([14, 50, 24]),
  /** Success: the completion sheet arrives. */
  success: () => buzz([10, 70, 10, 70, 28]),
}
