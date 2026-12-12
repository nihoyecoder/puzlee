import { useEffect, useState } from 'react'

// True when the phone's "reduce motion" accessibility setting is on.
// Later, the Settings screen will add its own Reduce motion switch.
const QUERY = '(prefers-reduced-motion: reduce)'

function mediaQuery() {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY) : null
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => mediaQuery()?.matches ?? false)

  useEffect(() => {
    const mq = mediaQuery()
    if (!mq) return
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener('change', update) // reacts if the setting changes while the app is open
    return () => mq.removeEventListener('change', update)
  }, [])

  return reduced
}
