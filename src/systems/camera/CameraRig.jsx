import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { MathUtils, Spherical } from 'three'

const { ACTION } = CameraControlsImpl

// The defaults below frame a piece standing on the plinth, seen from the side (the ring scene).
// A puzzle can pass its own view: Level 1's tray is seen from almost straight above.
const DEFAULT_VIEW = {
  // What the camera looks at.
  target: [0, 0.55, 0],
  // Radius of an imaginary ball around the puzzle. The camera keeps this whole ball on screen
  // at the default view.
  sceneRadius: 1.75,
  // Default viewing angle, in degrees down from straight overhead.
  polar: 68,
  // Orbit limits (degrees from overhead). The camera can never go under the floor.
  minPolar: 12,
  maxPolar: 82,
  // How far the camera may swing left or right of its default (degrees); Infinity = all round.
  azimuth: Infinity,
  // Glide to the new framing when the HUD changes (a sheet rising). False: jump (Reduce motion).
  animate: true,
}
// Zoom limits, as multiples of the default distance.
const ZOOM_IN_LIMIT = 0.55
const ZOOM_OUT_LIMIT = 1.5
// Screen space (CSS px) the HUD covers: objective pill at the top, tools at the bottom. The
// default view fits the scene between them, so the puzzle doesn't sit behind the buttons.
// A screen can pass the real numbers as `insets` (see useHudInsets); these are the fallback.
const DEFAULT_INSETS = { top: 120, bottom: 120 }
// Double-tap detection
const DOUBLE_TAP_MS = 320
const TAP_MAX_MOVE_PX = 12

// How far back the camera must be for the scene to fit the screen.
// On a tall portrait phone the width is the tight side, so this grows.
function fitDistance(camera, width, height, sceneRadius, insets) {
  const tanV = Math.tan(MathUtils.degToRad(camera.fov / 2))
  const halfH = Math.atan(tanV * (width / height))
  // Only the space between the HUD bands counts vertically.
  const usable = Math.max(0.4, (height - insets.top - insets.bottom) / height)
  const halfV = Math.atan(tanV * usable)
  return sceneRadius / Math.sin(Math.min(halfV, halfH))
}

// Places the camera on the default view at a given distance.
function defaultPosition(view, distance) {
  const polar = MathUtils.degToRad(view.polar)
  return [
    view.target[0],
    view.target[1] + Math.cos(polar) * distance,
    view.target[2] + Math.sin(polar) * distance,
  ]
}

export function CameraRig({ insets: measured, ...props }) {
  const view = { ...DEFAULT_VIEW, ...props }
  const insets = measured ?? DEFAULT_INSETS
  const controls = useRef(null)
  // The picture's vertical shift (CSS px): where it is now and where it's heading.
  const shift = useRef({ now: null, goal: 0 })
  const lastFraming = useRef('')
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const placed = useRef(false)
  const fit = useRef(10)

  // The latest view, for the double-tap handler (set up once).
  const latest = useRef(view)
  latest.current = view

  // Smoothly (or instantly) return to the default view.
  const resetView = (animate) => {
    const c = controls.current
    if (!c) return
    const v = latest.current
    c.setLookAt(...defaultPosition(v, fit.current), ...v.target, animate)
  }

  // Work out the fit distance and zoom limits whenever the screen size or the HUD changes.
  useEffect(() => {
    const c = controls.current
    if (!c || !width || !height) return
    const before = fit.current
    fit.current = fitDistance(camera, width, height, view.sceneRadius, insets)
    // Shift the picture (not the camera) so the target sits in the middle of the space the HUD
    // leaves free. Touches still line up: raycasting uses the same shifted projection.
    const s = shift.current
    s.goal = (insets.bottom - insets.top) / 2
    if (!placed.current || !view.animate || s.now === null) s.now = s.goal
    camera.setViewOffset(width, height, 0, s.now, width, height)
    c.minDistance = fit.current * ZOOM_IN_LIMIT
    c.maxDistance = fit.current * ZOOM_OUT_LIMIT
    const framing = `${view.target.join(',')}|${view.sceneRadius}`
    if (!placed.current) {
      resetView(false)
      placed.current = true
    } else if (framing !== lastFraming.current) {
      resetView(view.animate) // a new default view (a solved puzzle shown whole): go to it
    } else {
      // Keep the current angle and the player's zoom, relative to the new fit. Scaled from where
      // the camera is heading, not where it is: a glide under way (to the solved view, say) must
      // not be cut short when the HUD's new size arrives a moment later.
      const heading = c.getSpherical(new Spherical(), true).radius
      c.dollyTo(MathUtils.clamp((heading * fit.current) / before, c.minDistance, c.maxDistance), view.animate)
    }
    lastFraming.current = framing
    invalidate()
  }, [camera, width, height, insets.top, insets.bottom, view.sceneRadius, ...view.target]) // eslint-disable-line react-hooks/exhaustive-deps

  // The picture's shift glides to its new place (about as long as the sheet takes to rise).
  useFrame((_, delta) => {
    const s = shift.current
    if (s.now === null || s.now === s.goal) return
    const step = 1 - Math.exp(-Math.min(delta, 1 / 20) / 0.09)
    s.now = Math.abs(s.goal - s.now) < 0.5 ? s.goal : s.now + (s.goal - s.now) * step
    camera.setViewOffset(width, height, 0, s.now, width, height)
    invalidate()
  })

  // Double-tap (touch) or double-click (mouse) resets the view.
  // Phones don't reliably fire `dblclick`, so we detect two quick taps ourselves.
  // A drag or a two-finger pinch is not a tap.
  useEffect(() => {
    const el = gl.domElement
    const active = new Map()
    let multiTouch = false
    let lastTap = 0

    const onDown = (e) => {
      active.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: false })
      if (active.size > 1) multiTouch = true
    }
    const onMove = (e) => {
      const p = active.get(e.pointerId)
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > TAP_MAX_MOVE_PX) p.moved = true
    }
    const onUp = (e) => {
      const p = active.get(e.pointerId)
      active.delete(e.pointerId)
      if (!p) return
      const wasTap = !p.moved && !multiTouch
      if (active.size === 0) multiTouch = false
      if (!wasTap) { lastTap = 0; return }
      const now = performance.now()
      if (now - lastTap < DOUBLE_TAP_MS) {
        lastTap = 0
        resetView(true)
      } else {
        lastTap = now
      }
    }
    const onCancel = (e) => { active.delete(e.pointerId); lastTap = 0 }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
    }
  }, [gl]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minPolarAngle={MathUtils.degToRad(view.minPolar)}
      maxPolarAngle={MathUtils.degToRad(view.maxPolar)}
      minAzimuthAngle={view.azimuth === Infinity ? -Infinity : MathUtils.degToRad(-view.azimuth)}
      maxAzimuthAngle={view.azimuth === Infinity ? Infinity : MathUtils.degToRad(view.azimuth)}
      smoothTime={0.35}
      // Mouse: left drag orbits, wheel zooms. No panning, so the puzzle stays centred.
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.NONE, right: ACTION.NONE, wheel: ACTION.DOLLY }}
      // Touch: one finger orbits, two-finger pinch zooms. No panning.
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
