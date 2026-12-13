// Asks the hint worker (hintWorker.js) for a plan, so the screen never freezes while a hint is
// worked out. One question at a time: asking again drops the old answer.
// Where workers aren't available, it plans on the page instead (a shorter time limit).

import solution from './solution.json'
import { rules } from './arrowEscapeLogic.js'

export function createHintPlanner() {
  let worker = null
  let waiting = null // { id, resolve, message }
  let nextId = 1

  const answer = (plan) => {
    const w = waiting
    waiting = null
    w?.resolve(plan)
  }

  try {
    worker = new Worker(new URL('./hintWorker.js', import.meta.url), { type: 'module' })
    worker.onmessage = (event) => {
      if (waiting && event.data.id === waiting.id) answer(event.data.plan)
    }
    worker.onerror = (event) => {
      // The worker couldn't start or crashed: plan on the page from now on.
      event.preventDefault?.()
      worker?.terminate()
      worker = null
      if (waiting) planHere(waiting.message).then(answer)
    }
  } catch {
    worker = null
  }

  return {
    /** A plan to a solve from this game ({ drags, layouts, via }), or null if none was found. */
    plan(game) {
      if (waiting) answer(null)
      const message = { layout: game.layout, history: game.history, paths: game.paths ?? [] }
      return new Promise((resolve) => {
        const id = nextId++
        waiting = { id, resolve, message }
        if (worker) worker.postMessage({ id, ...message })
        else planHere(message).then((plan) => waiting?.id === id && answer(plan))
      })
    },
    dispose() {
      worker?.terminate()
      worker = null
      answer(null)
    },
  }
}

async function planHere({ layout, history, paths }) {
  try {
    const { planHint } = await import('./arrowEscapeHints.js')
    return planHint(rules, layout, solution, { history, paths, timeLimitMs: 1500 })
  } catch (error) {
    console.error('Hint planning failed', error)
    return null
  }
}
