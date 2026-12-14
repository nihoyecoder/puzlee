import { createContext, useContext } from 'react'

// The launch-news context, filled by LaunchNewsProvider (kept in its own file so the sheets the
// provider shows can read it without a circular import).
export const LaunchNewsContext = createContext(null)

/**
 * Launch news for any component under <LaunchNewsProvider>:
 * - enabled: false while sign-up is off (the live site today): show nothing about launch news
 * - mode: 'off' | 'preview' | 'live';  news: { email, nudgeShown, bellSeen }
 * - signUp(email): sends it, then remembers it (throws if it couldn't be sent)
 * - openNews({ view }), openLocked({ boss }): open a sheet over the screen (view: 'form' | 'done')
 * - markNudgeShown(), markBellSeen()
 */
export function useLaunchNews() {
  const value = useContext(LaunchNewsContext)
  if (!value) throw new Error('useLaunchNews needs a <LaunchNewsProvider> above it')
  return value
}
