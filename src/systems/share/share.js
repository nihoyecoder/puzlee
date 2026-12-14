// "Share with a friend": the phone's own share menu, or copying the link where there is none.
//
// It shares the public web demo. Android phase: share the Play Store page instead.
export const GAME_URL = 'https://nihoyecoder.github.io/puzlee/'

/** Resolves to 'shared', 'copied', 'cancelled' (the player closed the share menu) or 'failed'. */
export async function shareGame() {
  const data = { title: 'Puzzle Rot', text: 'Move, solve and unlock real 3D puzzles.', url: GAME_URL }
  if (navigator.share) {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled'
      // Share menu unavailable after all: copy the link instead.
    }
  }
  try {
    await navigator.clipboard.writeText(GAME_URL)
    return 'copied'
  } catch {
    return 'failed'
  }
}
