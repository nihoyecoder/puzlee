import { useLayoutEffect, useState } from 'react'

/** How far `el` sits below the top of `root`, by layout (CSS transforms, like a sheet rising, ignored). */
function layoutTop(el, root) {
  let y = 0
  for (let node = el; node && node !== root; node = node.offsetParent) y += node.offsetTop
  return y
}

/**
 * Measures how much of the screen the HUD covers at the top and at the bottom, so the camera can
 * frame the puzzle in the space between (CameraRig's `insets`). Any element inside `rootRef` marks
 * itself with data-hud="top" or data-hud="bottom", including ones that appear later (the
 * completion sheet). Returns { top, bottom } in CSS pixels, or null before the first measurement.
 *
 * It measures where each band sits in the layout, not where an animation has it right now, so a
 * sheet that is still rising already counts at its full height: the camera moves with it.
 */
export function useHudInsets(rootRef) {
  const [insets, setInsets] = useState(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const measure = () => {
      const height = root.clientHeight
      let top = 0
      let bottom = 0
      for (const el of root.querySelectorAll('[data-hud="top"]')) {
        top = Math.max(top, layoutTop(el, root) + el.offsetHeight)
      }
      for (const el of root.querySelectorAll('[data-hud="bottom"]')) {
        bottom = Math.max(bottom, height - layoutTop(el, root))
      }
      top = Math.round(top)
      bottom = Math.round(bottom)
      setInsets((old) => (old && old.top === top && old.bottom === bottom ? old : { top, bottom }))
    }
    // Again whenever the screen or a HUD band changes size (rotation, fonts loading…).
    const resize = new ResizeObserver(measure)
    const watch = () => {
      resize.observe(root)
      for (const el of root.querySelectorAll('[data-hud]')) resize.observe(el)
    }
    // And whenever a band comes or goes (the completion sheet, the dev viewer).
    const mutations = new MutationObserver(() => {
      watch()
      measure()
    })
    measure()
    watch()
    mutations.observe(root, { childList: true, subtree: true })
    return () => {
      resize.disconnect()
      mutations.disconnect()
    }
  }, [rootRef])

  return insets
}
