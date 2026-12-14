// The loading bar on the pre-load and launch screens ("Loading... 23%"). See docs/components.md →
// Launch screen. It measures real work, in two parts:
// 1. The game's code: one file of about 1.3 MB, most of the wait on the web. Before any of the
//    game runs, a small script in the built index.html downloads it and moves the bar as the
//    bytes arrive, up to CODE_SHARE (tools/bootProgressPlugin.js).
// 2. Once the game runs (src/screens/LaunchScreen.jsx): the two fonts and every picture of the
//    launch screen and of Home underneath it, so Home is complete when "Let’s Solve" opens it.
//    Each one that is ready moves the bar on, up to 100%.

// The code's share of the bar.
export const CODE_SHARE = 0.9

// After this long the bar finishes anyway: one slow picture never keeps the player from starting.
export const FILES_TIMEOUT_MS = 10000

const clamp01 = (n) => Math.min(1, Math.max(0, n))

// The whole percentage the bar shows once the code runs: `ready` of `total` fonts and pictures in.
export function filesPercent(ready, total) {
  const done = total > 0 ? clamp01(ready / total) : 1
  return Math.round((CODE_SHARE + (1 - CODE_SHARE) * done) * 100)
}

// Waits for the fonts and every picture on the page (browser only). Calls onProgress(ready, total)
// at the start and as each one is ready (a picture that fails counts as done: there's nothing more
// to wait for). Resolves when all are in, or after timeoutMs.
export function waitForFirstScreens(onProgress, timeoutMs = FILES_TIMEOUT_MS) {
  const root = getComputedStyle(document.documentElement)
  // The font tokens, e.g. "RocknRoll One", "Plus Jakarta Sans", system-ui, sans-serif
  const fonts = document.fonts ? ['--font-display', '--font-sans'].map((token) => document.fonts.load(`16px ${root.getPropertyValue(token)}`)) : []
  // decode(): loaded and ready to draw, so Home shows complete at once
  const pictures = Array.from(document.images, (img) => (img.decode ? img.decode() : null))
  const tasks = [...fonts, ...pictures]

  let ready = 0
  onProgress(0, tasks.length)
  const all = Promise.all(
    tasks.map((task) =>
      Promise.resolve(task)
        .catch(() => {})
        .then(() => onProgress(++ready, tasks.length)),
    ),
  )
  let timer
  const timeout = new Promise((resolve) => {
    timer = setTimeout(resolve, timeoutMs)
  })
  return Promise.race([all, timeout]).finally(() => clearTimeout(timer))
}
