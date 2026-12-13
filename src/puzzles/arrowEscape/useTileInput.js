import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { ARROW, TILE_THICKNESS } from './arrowEscapeConfig.js'
import { rules, copyLayout } from './arrowEscapeLogic.js'
import {
  hitTile,
  startGrab,
  grabTarget,
  startTwist,
  twistTarget,
  exitAssist,
  arrowInSlot,
  exitPose,
  dragTile,
  simplifyPath,
  pathDuration,
} from './arrowEscapeDrag.js'
import { FLOOR_THICKNESS, SCENE_SCALE } from './arrowEscapeModels.js'
import { haptics } from '../../systems/haptics/haptics.js'

const S = rules.traySize
// The visual push while a tile is held against something: at most this many mm, growing as the
// finger keeps pushing. It springs back on release (ArrowEscapeScene).
const PRESS_MAX_MM = 1.2

/**
 * Turns pointer events on the 3D canvas into tile drags (rules in arrowEscapeDrag.js).
 *
 * It listens before the camera does (capture phase on the canvas's wrapper), so a finger that
 * lands on a tile moves the tile and never the camera. A finger on empty space is left alone,
 * and the camera orbits as usual. While a tile is held, a second finger anywhere twists it.
 */
export function useTileInput(store, onDragEnd) {
  const gl = useThree((s) => s.gl)
  const get = useThree((s) => s.get)

  useEffect(() => {
    const el = gl.domElement.parentElement
    const raycaster = new Raycaster()
    const ndc = new Vector2()
    const hit = new Vector3()
    // The tiles' top faces: touches are measured on this plane.
    const plane = new Plane(new Vector3(0, 1, 0), -(FLOOR_THICKNESS + TILE_THICKNESS) * SCENE_SCALE)
    const pointers = new Map() // pointerId → latest { x, y } on screen, as far as the tile has followed
    const samples = [] // finger moves not followed yet, in order: { id, x, y }
    let drag = null
    let frame = 0

    const trayPoint = ({ x, y }) => {
      const rect = gl.domElement.getBoundingClientRect()
      ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, get().camera)
      if (!raycaster.ray.intersectPlane(plane, hit)) return null
      return [hit.x / SCENE_SCALE + S / 2, hit.z / SCENE_SCALE + S / 2]
    }

    const own = (e) => {
      e.stopPropagation()
      e.preventDefault()
      el.setPointerCapture?.(e.pointerId)
    }

    // Move the held tile one step towards where the finger(s) want it now.
    const step = () => {
      const i = drag.tile
      const current = store.layout[i]
      let target
      if (drag.mode === 'twist') {
        const [a, b] = drag.ids.map((id) => trayPoint(pointers.get(id)))
        if (!a || !b) return
        target = twistTarget(drag.twist, a, b)
      } else {
        const pt = trayPoint(pointers.get(drag.ids[0]))
        if (!pt) return
        target = grabTarget(drag.grab, current, pt)
      }
      target = exitAssist(rules, i, current, target)
      const { pose, blocked, trail } = dragTile(rules, store.layout, i, target)
      store.layout[i] = pose
      for (const p of trail) drag.trail.push(p)
      // Soft resistance: the tile presses a little towards the finger, never an error.
      const ex = target[0] - pose[0]
      const ey = target[1] - pose[1]
      const excess = Math.hypot(ex, ey)
      if (blocked && excess > 0.3) {
        const push = PRESS_MAX_MM * (1 - Math.exp(-excess / 4))
        store.press[i] = [(ex / excess) * push, (ey / excess) * push]
        if (!drag.pressing) haptics.bump()
        drag.pressing = true
      } else {
        store.press[i] = [0, 0]
        drag.pressing = false
      }
    }

    // Follow every finger move since the last frame, in order. Runs at most once per frame. Using
    // only the latest position would make the tile jump on a slow frame, and a straight jump can
    // cut a corner the finger went round: in a tray with 0.3 mm gaps, that snags the tile.
    const update = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      if (samples.length === 0) return
      for (const { id, x, y } of samples.splice(0)) {
        if (!pointers.has(id)) continue
        pointers.set(id, { x, y })
        if (drag) step()
      }
      store.invalidate()
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      update() // catch up first: a second finger starts from where the first one really is
      if (drag) {
        // Another finger while a tile is held: twist with two fingers (more are ignored).
        own(e)
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (drag.ids.length === 1) {
          const a = trayPoint(pointers.get(drag.ids[0]))
          const b = trayPoint(pointers.get(e.pointerId))
          if (a && b) {
            drag.ids.push(e.pointerId)
            drag.mode = 'twist'
            drag.twist = startTwist(drag.tile, store.layout[drag.tile], a, b)
          }
        }
        return
      }
      if (store.locked || store.anim || store.hop) return // solved, or tiles moving on their own
      const pt = trayPoint({ x: e.clientX, y: e.clientY })
      const i = pt ? hitTile(rules, store.layout, pt) : -1
      if (i < 0) return // empty space: the camera's
      own(e)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const grab = startGrab(i, store.layout[i], pt)
      // trail: every pose the tile steps through, so the move can be played back (Undo, hints).
      drag = { tile: i, ids: [e.pointerId], grab, mode: grab.mode, pressing: false, start: store.layout[i].slice(), trail: [] }
      store.selected = i
      store.invalidate()
      haptics.tick()
    }

    const onMove = (e) => {
      if (!pointers.has(e.pointerId)) return
      e.stopPropagation()
      // The browser may merge several moves into one event: take them all.
      const merged = e.getCoalescedEvents?.() ?? []
      for (const m of merged.length ? merged : [e]) samples.push({ id: e.pointerId, x: m.clientX, y: m.clientY })
      schedule()
    }

    const finish = () => {
      const i = drag.tile
      const path = { tile: i, poses: simplifyPath(rules, store.layout, i, drag.start, drag.trail) }
      drag = null
      store.selected = -1
      const pose = store.layout[i]
      // The arrow let go inside the slot slides the rest of the way out by itself.
      if (i === ARROW && arrowInSlot(rules, pose)) {
        const out = exitPose(rules, pose)
        if (rules.moveValid(store.layout, ARROW, pose, out)) {
          store.locked = true
          const poses = [pose.slice(), out]
          path.poses.push(out.slice())
          store.anim = {
            tile: ARROW,
            poses,
            mmPerSecond: 140,
            duration: pathDuration(poses, 140),
            elapsed: 0,
            onDone: () => onDragEnd(copyLayout(store.layout), path),
          }
          store.invalidate()
          return
        }
      }
      store.invalidate()
      onDragEnd(copyLayout(store.layout), path)
    }

    const onUp = (e) => {
      if (!pointers.has(e.pointerId)) return
      e.stopPropagation()
      update() // follow the finger all the way before letting go
      pointers.delete(e.pointerId)
      el.releasePointerCapture?.(e.pointerId)
      if (!drag) return
      drag.ids = drag.ids.filter((id) => id !== e.pointerId)
      if (drag.ids.length === 0) {
        finish()
        return
      }
      if (drag.mode === 'twist') {
        // One finger of two lifted: carry on sliding with the one that's left.
        const pt = trayPoint(pointers.get(drag.ids[0]))
        drag.mode = 'slide'
        drag.grab = { ...startGrab(drag.tile, store.layout[drag.tile], pt), mode: 'slide' }
      }
    }

    el.addEventListener('pointerdown', onDown, { capture: true })
    el.addEventListener('pointermove', onMove, { capture: true })
    el.addEventListener('pointerup', onUp, { capture: true })
    el.addEventListener('pointercancel', onUp, { capture: true })
    return () => {
      if (frame) cancelAnimationFrame(frame)
      el.removeEventListener('pointerdown', onDown, { capture: true })
      el.removeEventListener('pointermove', onMove, { capture: true })
      el.removeEventListener('pointerup', onUp, { capture: true })
      el.removeEventListener('pointercancel', onUp, { capture: true })
    }
  }, [gl, get, store, onDragEnd])
}
