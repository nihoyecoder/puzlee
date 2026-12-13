// Level 1 hints, worked out in a web worker: a separate thread, so the screen never freezes while
// a hint is planned (usually a few milliseconds, at most a couple of seconds).
// useHints.js sends { id, layout, history, paths } and gets back { id, plan } (plan or null).

import solution from './solution.json'
import { rules } from './arrowEscapeLogic.js'
import { planHint } from './arrowEscapeHints.js'

const TIME_LIMIT_MS = 2500

self.onmessage = (event) => {
  const { id, layout, history, paths } = event.data
  let plan = null
  try {
    plan = planHint(rules, layout, solution, { history, paths, timeLimitMs: TIME_LIMIT_MS })
  } catch (error) {
    console.error('Hint planning failed', error)
  }
  self.postMessage({ id, plan })
}
