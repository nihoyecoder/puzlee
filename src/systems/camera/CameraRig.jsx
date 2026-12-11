import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { MathUtils } from 'three'

const { ACTION } = CameraControlsImpl

// What the camera looks at: the middle of the plinth-and-ring group.
const TARGET = [0, 0.55, 0]
// Radius of an imaginary ball around the plinth and ring. The camera keeps
// this whole ball on screen at the default view.
const SCENE_RADIUS = 1.75
// Default viewing angle: 68° down from straight overhead, so you see the plinth top.
const DEFAULT_POLAR = MathUtils.degToRad(68)
// Zoom limits, as multiples of the default distance.
const ZOOM_IN_LIMIT = 0.55
const ZOOM_OUT_LIMIT = 1.5
// Orbit limits: 12° from overhead, down to 82° (just above the plinth top),
// so the camera can never go under the floor.
const MIN_POLAR = MathUtils.degToRad(12)
const MAX_POLAR = MathUtils.degToRad(82)
// Screen height (px) taken by the HUD bands: objective pill at the top,
// tools at the bottom (about 120px each). The default view keeps the scene
// between them, so the plinth doesn't sit behind the tool buttons.
const HUD_RESERVED_PX = 240
// Double-tap detection
const DOUBLE_TAP_MS = 320
const TAP_MAX_MOVE_PX = 12

// How far back the camera must be for the scene to fit the screen.
// On a tall portrait phone the width is the tight side, so this grows.
function fitDistance(camera, width, height) {
  const tanV = Math.tan(MathUtils.degToRad(camera.fov / 2))
  const halfH = Math.atan(tanV * (width / height))
  // Only the space between the HUD bands counts vertically.
  const usable = Math.max(0.4, (height - HUD_RESERVED_PX) / height)
  const halfV = Math.atan(tanV * usable)
  return SCENE_RADIUS / Math.sin(Math.min(halfV, halfH))
}

// Places the camera on the default view at a given distance.
function defaultPosition(distance) {
  return [
    TARGET[0],
    TARGET[1] + Math.cos(DEFAULT_POLAR) * distance,
    TARGET[2] + Math.sin(DEFAULT_POLAR) * distance,
  ]
}

export function CameraRig() {
  const controls = useRef(null)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const placed = useRef(false)
  const fit = useRef(10)

  // Smoothly (or instantly) return to the default view.
  const resetView = (animate) => {
    const c = controls.current
    if (!c) return
    c.setLookAt(...defaultPosition(fit.current), ...TARGET, animate)
  }

  // Work out the fit distance and zoom limits whenever the screen size changes.
  useEffect(() => {
    const c = controls.current
    if (!c || !width || !height) return
    fit.current = fitDistance(camera, width, height)
    c.minDistance = fit.current * ZOOM_IN_LIMIT
    c.maxDistance = fit.current * ZOOM_OUT_LIMIT
    if (!placed.current) {
      resetView(false)
      placed.current = true
    } else {
      // Keep the current angle, but bring the distance back inside the new limits.
      c.dollyTo(MathUtils.clamp(c.distance, c.minDistance, c.maxDistance), false)
    }
  }, [camera, width, height]) // eslint-disable-line react-hooks/exhaustive-deps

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
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      smoothTime={0.35}
      // Mouse: left drag orbits, wheel zooms. No panning, so the plinth stays centred.
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.NONE, right: ACTION.NONE, wheel: ACTION.DOLLY }}
      // Touch: one finger orbits, two-finger pinch zooms. No panning.
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
    />
  )
}
