import { useLayoutEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ACESFilmicToneMapping, MathUtils } from 'three'
import { Stage } from '../three/Stage.jsx'
import { Plinth } from '../three/Plinth.jsx'
import { BrassRing } from '../three/BrassRing.jsx'
import { useReducedMotion } from '../systems/motion/useReducedMotion.js'

// The Home screen's hero: the current level's puzzle on its plinth, in live 3D.
// It isn't interactive. It turns slowly (one turn every 20 seconds), and stands
// still with "reduce motion" on. Every level shows the brass ring for now,
// because it is the only puzzle so far.
const TURN_SECONDS = 20
const TARGET_Y = 0.55                    // look at the middle of the plinth and ring
const SCENE_RADIUS = 1.75                // a ball around plinth and ring that must stay in view
const VIEW_ANGLE = MathUtils.degToRad(68) // down from straight overhead, same as gameplay's start

// Points the camera so the plinth and ring fit the hero box, whatever its shape.
function HeroCamera() {
  const camera = useThree((s) => s.camera)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const invalidate = useThree((s) => s.invalidate)

  useLayoutEffect(() => {
    if (!width || !height) return
    const tanV = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const halfV = Math.atan(tanV)
    const halfH = Math.atan(tanV * (width / height))
    const distance = SCENE_RADIUS / Math.sin(Math.min(halfV, halfH))
    camera.position.set(0, TARGET_Y + Math.cos(VIEW_ANGLE) * distance, Math.sin(VIEW_ANGLE) * distance)
    camera.lookAt(0, TARGET_Y, 0)
    invalidate()
  }, [camera, width, height, invalidate])

  return null
}

// Spins its children around the vertical axis, like a turntable.
function Turntable({ spinning, children }) {
  const group = useRef(null)
  useFrame((_, delta) => {
    // Cap the step so the ring doesn't jump after the app was in the background.
    if (spinning && group.current) group.current.rotation.y += Math.min(delta, 0.1) * ((Math.PI * 2) / TURN_SECONDS)
  })
  return <group ref={group}>{children}</group>
}

export function HomeHero() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="home-hero" aria-hidden="true">
      <Canvas
        className="home-hero-canvas"
        dpr={[1, 1.5]} // capped lower than gameplay: it's decoration, keep the phone cool
        // Spinning needs a new frame every time; standing still needs only one.
        frameloop={reduceMotion ? 'demand' : 'always'}
        camera={{ fov: 30, near: 0.1, far: 100, position: [0, 6, 14] }}
        gl={{ alpha: true, antialias: true }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0)
          gl.toneMapping = ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
      >
        <Stage>
          <Turntable spinning={!reduceMotion}>
            <Plinth />
            <BrassRing />
          </Turntable>
        </Stage>
        <HeroCamera />
      </Canvas>
    </div>
  )
}
