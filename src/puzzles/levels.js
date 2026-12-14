// Every level in the game so far, per stage. Screens read names and "is it built yet" from here.
//
// A level with a `puzzle` is playable. One without is a placeholder: its screen shows the top bar,
// an empty plinth and "Coming soon". Levels 2 and 3 are in the demo but not designed yet.
// To add a level: give it a name and a puzzle, and teach GameplayScreen to show that puzzle.
const STAGES = {
  1: [
    { level: 1, name: 'Free the Arrow', puzzle: 'arrowEscape' },
    { level: 2, name: null, puzzle: null },
    { level: 3, name: null, puzzle: null },
  ],
}

// The demo (this web build) is Stage 1, Levels 1 to 3. Solving Level 3 shows the end-of-demo
// sheet instead of the usual one.
export const DEMO = { stage: 1, lastLevel: 3 }

/** A level's details, or null if the level isn't in the game: { stage, level, name, puzzle, ready }. */
export function getLevel(stage, level) {
  const entry = STAGES[stage]?.find((l) => l.level === level)
  if (!entry) return null
  return { stage, level, name: entry.name, puzzle: entry.puzzle, ready: Boolean(entry.puzzle) }
}

/** The level after this one, or null when there is none (after the demo's last level). */
export function nextLevel(stage, level) {
  return getLevel(stage, level + 1) ? { stage, level: level + 1 } : null
}

/** Is this the demo's last level? */
export function isDemoEnd(stage, level) {
  return stage === DEMO.stage && level === DEMO.lastLevel
}

/**
 * How many levels of a stage can be played, counting from Level 1 up to the first one not built.
 * Saved progress never moves the player past these (Home's Play stays on a built level).
 */
export function playableLevelCount(stage) {
  let count = 0
  while (getLevel(stage, count + 1)?.ready) count++
  return count
}
