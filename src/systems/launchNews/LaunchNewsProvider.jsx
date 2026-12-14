import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadNews, saveNews, signupMode, submitSignup } from './launchNews.js'
import { LaunchNewsContext } from './launchNewsContext.js'
import { LaunchNewsSheet } from '../../components/launchNews/LaunchNewsSheet.jsx'
import { LockedLevelSheet } from '../../components/launchNews/LockedLevelSheet.jsx'

// Shares launch news across the app (read it with useLaunchNews, launchNewsContext.js) and shows
// the two sheets that open over any screen: launch news and locked level. See launchNews.js.
export function LaunchNewsProvider({ children }) {
  const mode = useMemo(() => signupMode(), [])
  const enabled = mode !== 'off'
  const [news, setNews] = useState(() => loadNews(mode))
  const [sheet, setSheet] = useState(null) // { kind: 'news', view } | { kind: 'locked', boss }
  // Whatever had focus before the first sheet opened gets it back when the last one closes
  // (one sheet can open another: Locked → Notify me → launch news). If it has gone meanwhile
  // (the solve sheet's card turns into a thank-you), the title of the sheet it was on gets focus.
  const opener = useRef(null)
  const sheetOpen = useRef(false)

  const update = useCallback((patch) => setNews((current) => saveNews(mode, { ...current, ...patch })), [mode])

  const openSheet = useCallback(
    (next) => {
      // While sign-up is off, only the bell's sheet opens (the dummy form).
      if (!enabled && next.kind !== 'news') return
      if (!sheetOpen.current) {
        const element = document.activeElement
        opener.current = { element, sheet: element?.closest?.('[role="dialog"]') ?? null }
      }
      sheetOpen.current = true
      setSheet(next)
    },
    [enabled],
  )
  const closeSheet = useCallback(() => {
    sheetOpen.current = false
    setSheet(null)
  }, [])

  // Runs after the closed sheet has left the page, so the screen behind can take focus again.
  useEffect(() => {
    if (sheet || !opener.current) return
    const { element, sheet: openerSheet } = opener.current
    opener.current = null
    const target = element?.isConnected ? element : openerSheet?.isConnected ? openerSheet.querySelector('h2[tabindex="-1"]') : null
    if (target instanceof HTMLElement) target.focus({ preventScroll: true })
  }, [sheet])

  const value = useMemo(
    () => ({
      enabled,
      mode,
      news,
      signUp: async (email) => {
        await submitSignup(email, mode)
        // Sign-up off: the dummy form saves nothing, so the player is never marked as on the list.
        if (mode !== 'off') update({ email })
      },
      markNudgeShown: () => update({ nudgeShown: true }),
      markBellSeen: () => update({ bellSeen: true }),
      openNews: ({ view } = {}) => openSheet({ kind: 'news', view }),
      openLocked: ({ boss = false } = {}) => openSheet({ kind: 'locked', boss }),
    }),
    [enabled, mode, news, update, openSheet],
  )

  return (
    <LaunchNewsContext.Provider value={value}>
      {children}
      {sheet?.kind === 'news' && <LaunchNewsSheet view={sheet.view} onClose={closeSheet} />}
      {sheet?.kind === 'locked' && <LockedLevelSheet boss={sheet.boss} onClose={closeSheet} />}
    </LaunchNewsContext.Provider>
  )
}
