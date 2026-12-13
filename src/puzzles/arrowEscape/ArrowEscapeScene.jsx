import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
} from 'three'
import { TILES, TRAY } from './arrowEscapeConfig.js'
import { rules, copyLayout } from './arrowEscapeLogic.js'
import { poseAlongPath, pathDuration, wrap180 } from './arrowEscapeDrag.js'
import { tileGeometry, trayGeometry, SCENE_SCALE, FLOOR_THICKNESS, WALL_HEIGHT } from './arrowEscapeModels.js'
import { useTileInput } from './useTileInput.js'
import { MATERIALS } from '../../three/materials.js'
import { WOOD, woodGrainTexture, softShadowTexture, SHADOW_CORE } from '../../three/woodTexture.js'

const S = rules.traySize
const D2R = Math.PI / 180
const LIFT_MM = 1.5 // a grabbed tile lifts a little (docs/3d-materials.md: "Selected")
const HOP_LIFT_MM = 9 // Reset, Play again, a tile that can't glide back: lifted this high mid-hop
// Colours from tokens.css (three.js can't read CSS variables).
const SELECTION_RIM = '#0b7bd0' // --selection-rim
const HINT_GLOW = '#f9f387' // --hint-glow (lemon-300)
const HINT_EDGE = '#e8a317' // amber-600: the edge of the hint's ghost
// The hint (docs/3d-materials.md, "Hint"): the tile pulses with the hint glow and lifts a little
// (motion carries the meaning, not colour alone); then a ghost shows where it goes, gliding there.
const HINT_PULSE_S = 1.2
const HINT_LIFT_MM = 2
const GHOST_SPEED = { mm: 60, deg: 90 }
// The release moment (dur-celebrate, 900 ms): gold sparkles burst from the slot and the arrow
// glints. Under Reduce motion the sparkles are left out (the glint is light, not motion).
const SPARKS = 36
const CELEBRATE_S = 1.2
// How strongly the pieces take the studio environment (Stage.jsx), 1 = full. Seen from straight
// above, the flat tops face the big overhead softbox: at full strength the wood washes out to beige
// and the gold mirrors the softbox as pale cream. These keep the wood near its mat-wood tokens and
// the gold reading as gold (tuned by eye and colour samples, December 2026). The plinth and the
// rest of the stage keep the full rig.
const ENVIRONMENT = { wood: 0.35, gold: 0.28 }

// Eases a value towards a goal: a fraction of the way each frame, independent of frame rate.
const approach = (value, goal, dt, seconds) => value + (goal - value) * (1 - Math.exp(-dt / seconds))
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function useMaterials() {
  return useMemo(() => {
    const light = woodGrainTexture('light')
    const dark = woodGrainTexture('dark')
    return {
      tray: new MeshStandardMaterial({ map: dark, roughness: WOOD.dark.roughness, metalness: 0, envMapIntensity: ENVIRONMENT.wood }),
      wood: new MeshStandardMaterial({ map: light, roughness: WOOD.light.roughness, metalness: 0, envMapIntensity: ENVIRONMENT.wood }),
      // The raised engraving lines: the same wood, a shade darker and a little shinier, so they
      // read from straight above as well as from the side.
      woodLines: new MeshStandardMaterial({ map: light, color: '#d8cfc8', roughness: 0.5, metalness: 0, envMapIntensity: ENVIRONMENT.wood }),
      gold: new MeshStandardMaterial({ ...MATERIALS.gold, emissive: '#fff1b8', emissiveIntensity: 0, envMapIntensity: ENVIRONMENT.gold }),
      goldLines: new MeshStandardMaterial({ ...MATERIALS.gold, roughness: 0.5, emissive: '#fff1b8', emissiveIntensity: 0, envMapIntensity: ENVIRONMENT.gold }),
      // The selection rim on a held tile: flat colour, untouched by the lights, drawn over the top face.
      rim: new MeshBasicMaterial({ color: SELECTION_RIM, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }),
      // The hint: a glow added over the whole tile, and a lemon rim on its top face.
      glow: new MeshBasicMaterial({
        color: HINT_GLOW,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      hintRim: new MeshBasicMaterial({ color: HINT_GLOW, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 }),
      // The ghost of the hinted move: where the tile goes, and one gliding there.
      // Flat lemon, untouched by the lights: over the dark tray a lit, see-through tile went grey.
      ghost: new MeshBasicMaterial({ color: HINT_GLOW, toneMapped: false, transparent: true, opacity: 0.55, depthWrite: false }),
      ghostMoving: new MeshBasicMaterial({ color: HINT_GLOW, toneMapped: false, transparent: true, opacity: 0.35, depthWrite: false }),
      ghostEdge: new MeshBasicMaterial({ color: HINT_EDGE, toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }),
      sparkle: new MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
      shadow: new MeshBasicMaterial({
        map: softShadowTexture(),
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    }
  }, [])
}

/** A small four-pointed star, lying flat: one sparkle of the release moment. */
function sparkleGeometry() {
  const star = new Shape()
  const R = 1.6
  const r = 0.35
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    const d = k % 2 === 0 ? R : r
    if (k === 0) star.moveTo(d * Math.cos(a), d * Math.sin(a))
    else star.lineTo(d * Math.cos(a), d * Math.sin(a))
  }
  return new ShapeGeometry(star).rotateX(-Math.PI / 2)
}

// Gold sparkles from the slot: where each starts, how it flies, how long it lives.
function burst() {
  const { x0, x1 } = TRAY.slot
  return Array.from({ length: SPARKS }, () => {
    const a = Math.PI * (0.05 + 0.9 * Math.random()) // mostly away from the tray (downwards on screen)
    const speed = 45 + Math.random() * 75
    return {
      p: [x0 + Math.random() * (x1 - x0), WALL_HEIGHT * (0.4 + 0.6 * Math.random()), S + Math.random() * TRAY.wall],
      v: [Math.cos(a) * speed * (Math.random() < 0.5 ? 1 : -1), 30 + Math.random() * 50, Math.sin(a) * speed],
      life: 0.55 + Math.random() * 0.4,
      size: 0.7 + Math.random() * 0.8,
      spin: (Math.random() - 0.5) * 8,
      warm: Math.random(),
    }
  })
}

const SPARK_COLOURS = [new Color('#fff6c2'), new Color('#f2c255')]

// Each piece material gets its own link to the studio environment: three.js only honours a
// material's envMapIntensity when the material has an envMap of its own (see ENVIRONMENT).
// Returns true when a link changed (that material's shader is then built again).
function linkEnvironment(materials, scene) {
  let changed = false
  for (const m of [materials.tray, materials.wood, materials.woodLines, materials.gold, materials.goldLines]) {
    if (m.envMap !== scene.environment) {
      m.envMap = scene.environment
      m.needsUpdate = true
      changed = true
    }
  }
  return changed
}

/**
 * Level 1's 3D scene: the tray and the four tiles, drawn from the scene store (useArrowEscape.js)
 * every frame, with the hint, the hops of Reset and Undo, and the release moment. Inside,
 * everything is in tray millimetres; the outer group scales it down to scene units and centres
 * the tray on the plinth.
 */
export function ArrowEscapeScene({ store, onDragEnd }) {
  const invalidate = useThree((s) => s.invalidate)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const materials = useMaterials()
  const tray = useMemo(() => trayGeometry(), [])
  const tiles = useMemo(
    () =>
      TILES.map((t, i) => ({
        ...tileGeometry(i),
        // The soft shadow under the tile, sized so its dark core matches the tile's outline.
        shadow: new PlaneGeometry(t.length / SHADOW_CORE[0], t.width / SHADOW_CORE[1]).rotateX(-Math.PI / 2),
      })),
    [],
  )
  const sparkles = useMemo(() => {
    const mesh = new InstancedMesh(sparkleGeometry(), materials.sparkle, SPARKS)
    mesh.frustumCulled = false
    mesh.visible = false
    for (let k = 0; k < SPARKS; k++) mesh.setColorAt(k, SPARK_COLOURS[0])
    return mesh
  }, [materials])
  const pieces = useRef([])
  const rims = useRef([])
  const glows = useRef([])
  const hintRims = useRef([])
  const shadows = useRef([])
  const ghost = useRef(null)
  const ghostMoving = useRef(null)
  const spark = useRef({ list: null, dummy: new Object3D(), colour: new Color() })

  useEffect(() => {
    store.invalidate = invalidate
    invalidate()
  }, [store, invalidate])

  // Build every shader the level needs now, while it loads, so a phone doesn't stall a frame
  // building one at the first hint, the first ghost or the release sparkles. compile() skips
  // hidden things, so everything is shown for that moment (nothing is drawn).
  useEffect(() => {
    linkEnvironment(materials, scene)
    const hidden = []
    scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o)
        o.visible = true
      }
    })
    gl.compile(scene, camera)
    for (const o of hidden) o.visible = false
  }, [gl, scene, camera, materials])

  useTileInput(store, onDragEnd)

  useFrame((_, delta) => {
    if (linkEnvironment(materials, scene)) invalidate()
    const dt = Math.min(delta, 1 / 20)
    let moving = false
    const extraLift = [0, 0, 0, 0]

    // A tile gliding along a path (Undo, a hint's move, the arrow sliding out, the dev viewer).
    const anim = store.anim
    if (anim) {
      anim.elapsed += dt
      const f = anim.duration > 0 ? Math.min(1, anim.elapsed / anim.duration) : 1
      store.layout[anim.tile] = poseAlongPath(anim.poses, f, anim.mmPerSecond, anim.degPerSecond)
      if (f >= 1) {
        store.anim = null
        anim.onDone?.()
      }
      moving = true
    }

    // Tiles hopping: lifted, carried through the air, set down (Reset, Play again, some Undos).
    const hop = store.hop
    if (hop) {
      hop.elapsed += dt
      const f = Math.min(1, hop.elapsed / hop.duration)
      const e = easeInOut(f)
      hop.from.forEach((a, i) => {
        const b = hop.to[i]
        const turn = wrap180(b[2] - a[2])
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6 && Math.abs(turn) < 1e-6) return
        store.layout[i] = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + turn * e]
        extraLift[i] = (HOP_LIFT_MM + 3 * i) * Math.sin(Math.PI * f) // a little higher each, so they pass over one another
      })
      if (f >= 1) {
        store.hop = null
        store.layout = copyLayout(hop.to)
        hop.onDone?.()
      }
      moving = true
    }

    // The hint: the tile to move pulses; then a ghost shows where it goes.
    const hint = store.hint
    let pulse = 0
    if (hint) {
      hint.elapsed += dt
      pulse = 0.5 - 0.5 * Math.cos((2 * Math.PI * hint.elapsed) / HINT_PULSE_S)
      materials.glow.opacity = 0.1 + 0.4 * pulse
      if (!store.reducedMotion) extraLift[hint.tile] += HINT_LIFT_MM * pulse
      moving = true
    }
    const showGhost = hint?.stage === 'ghost'
    ghost.current.visible = showGhost
    ghostMoving.current.visible = showGhost && !store.reducedMotion
    if (showGhost) {
      const t = tiles[hint.tile]
      const end = hint.poses[hint.poses.length - 1]
      ghost.current.children[0].geometry = t.body
      ghost.current.children[1].geometry = t.rim
      ghost.current.position.set(end[0], 0.05, end[1])
      ghost.current.rotation.y = -end[2] * D2R
      // One ghost glides there, rests, fades and starts again.
      const travel = Math.min(2.2, Math.max(0.6, pathDuration(hint.poses, GHOST_SPEED.mm, GHOST_SPEED.deg)))
      const cycle = travel + 0.8
      const c = hint.elapsed % cycle
      const pose = poseAlongPath(hint.poses, easeInOut(Math.min(1, c / travel)), GHOST_SPEED.mm, GHOST_SPEED.deg)
      ghostMoving.current.geometry = t.body
      ghostMoving.current.position.set(pose[0], 0.1, pose[1])
      ghostMoving.current.rotation.y = -pose[2] * D2R
      const fadeIn = Math.min(1, c / 0.15)
      const fadeOut = c > travel ? Math.max(0, 1 - (c - travel) / 0.6) : 1
      materials.ghostMoving.opacity = 0.35 * fadeIn * fadeOut
    }

    // The release moment: sparkles from the slot, and a glint along the arrow.
    const party = store.celebrate
    const sp = spark.current
    if (party) {
      if (party.elapsed === 0) sp.list = store.reducedMotion ? null : burst()
      party.elapsed += dt
      const t = party.elapsed
      const glint = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.65)
      materials.gold.emissiveIntensity = 0.9 * glint
      materials.goldLines.emissiveIntensity = 0.9 * glint
      sparkles.visible = Boolean(sp.list) && t < CELEBRATE_S
      if (sparkles.visible) {
        sp.list.forEach((s, k) => {
          const age = Math.min(t, s.life)
          const fade = Math.max(0, 1 - age / s.life)
          // Flies out, slowing down, with a little gravity.
          const drag = (1 - Math.exp(-2.2 * age)) / 2.2
          sp.dummy.position.set(s.p[0] + s.v[0] * drag, Math.max(0.5, s.p[1] + s.v[1] * drag - 60 * age * age), s.p[2] + s.v[2] * drag)
          sp.dummy.rotation.set(0, s.spin * age, 0)
          sp.dummy.scale.setScalar(s.size * (0.4 + 0.6 * fade) * (1 + 0.25 * Math.sin(age * 30 + k)))
          sp.dummy.updateMatrix()
          sparkles.setMatrixAt(k, sp.dummy.matrix)
          sp.colour.copy(SPARK_COLOURS[0]).lerp(SPARK_COLOURS[1], s.warm).multiplyScalar(fade ** 1.5)
          sparkles.setColorAt(k, sp.colour)
        })
        sparkles.instanceMatrix.needsUpdate = true
        sparkles.instanceColor.needsUpdate = true
      }
      if (t < CELEBRATE_S) moving = true
    } else if (materials.gold.emissiveIntensity !== 0 || sparkles.visible) {
      materials.gold.emissiveIntensity = 0
      materials.goldLines.emissiveIntensity = 0
      sparkles.visible = false
    }

    for (let i = 0; i < TILES.length; i++) {
      const held = store.selected === i
      store.lift[i] = approach(store.lift[i], held ? LIFT_MM : 0, dt, 0.05)
      if (Math.abs(store.lift[i] - (held ? LIFT_MM : 0)) > 0.01) moving = true
      // Let go: the press springs back (dur-spring-back, about a quarter second).
      if (!held) {
        const press = store.press[i]
        if (press[0] || press[1]) {
          press[0] = approach(press[0], 0, dt, 0.05)
          press[1] = approach(press[1], 0, dt, 0.05)
          if (Math.hypot(press[0], press[1]) < 0.005) press[0] = press[1] = 0
          moving = true
        }
      }
      const p = store.layout[i]
      const [px, py] = store.press[i]
      const lift = store.lift[i] + extraLift[i]
      const piece = pieces.current[i]
      piece.position.set(p[0] + px, lift, p[1] + py)
      piece.rotation.y = -p[2] * D2R
      const hinted = hint?.tile === i
      rims.current[i].visible = held
      glows.current[i].visible = hinted
      hintRims.current[i].visible = hinted && !held
      const shadow = shadows.current[i]
      const spread = Math.min(lift, 8) // a hop's shadow spreads only so far
      shadow.position.set(p[0] + px + 0.4 + spread * 0.6, 0.15, p[1] + py + 0.6 + spread * 0.6)
      shadow.rotation.y = -p[2] * D2R
      shadow.scale.setScalar(1 + spread * 0.05)
    }
    if (moving) invalidate()
  })

  return (
    <group position={[(-S / 2) * SCENE_SCALE, FLOOR_THICKNESS * SCENE_SCALE, (-S / 2) * SCENE_SCALE]} scale={SCENE_SCALE}>
      <mesh geometry={tray.floor} material={materials.tray} />
      <mesh geometry={tray.walls} material={materials.tray} />
      {tiles.map((t, i) => {
        const gold = TILES[i].kind === 'arrow'
        return (
          <group key={TILES[i].id}>
            <mesh ref={(m) => (shadows.current[i] = m)} geometry={t.shadow} material={materials.shadow} />
            <group ref={(g) => (pieces.current[i] = g)}>
              <mesh geometry={t.body} material={gold ? materials.gold : materials.wood} />
              <mesh geometry={t.lines} material={gold ? materials.goldLines : materials.woodLines} />
              <mesh ref={(m) => (rims.current[i] = m)} geometry={t.rim} material={materials.rim} visible={false} />
              <mesh ref={(m) => (glows.current[i] = m)} geometry={t.body} material={materials.glow} visible={false} />
              <mesh ref={(m) => (hintRims.current[i] = m)} geometry={t.rim} material={materials.hintRim} visible={false} />
            </group>
          </group>
        )
      })}
      {/* The hint's ghost: where the tile goes (with an amber edge), and one gliding there. */}
      <group ref={ghost} visible={false}>
        <mesh geometry={tiles[0].body} material={materials.ghost} />
        <mesh geometry={tiles[0].rim} material={materials.ghostEdge} />
      </group>
      <mesh ref={ghostMoving} geometry={tiles[0].body} material={materials.ghostMoving} visible={false} />
      <primitive object={sparkles} />
    </group>
  )
}
