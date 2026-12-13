import { memo } from 'react'
import { Environment, Lightformer } from '@react-three/drei'

// Studio lighting from docs/3d-materials.md.
//
// The environment map is the main light. It is a small studio scene built here
// from Lightformers (glowing panels) and baked ONCE into a reflection map, so
// nothing is downloaded: it works offline in the Android app.
// The dark floor matters: metal looks like metal because it reflects dark as well as light.
//
// The studio has a memoised component of its own: drei bakes the map again whenever
// <Environment>'s children change, and JSX children are new on every render, so inside Stage
// every move in a puzzle would re-bake it.
const StudioEnvironment = memo(function StudioEnvironment() {
  return (
    <Environment resolution={256} frames={1}>
      {/* Grey studio room */}
      <color attach="background" args={['#9aa6ae']} />
      {/* Bright white softbox overhead */}
      <Lightformer form="rect" intensity={3.6} position={[0, 9.8, 0]} rotation-x={Math.PI / 2} scale={[10, 7, 1]} />
      {/* Warm strip on the left */}
      <Lightformer form="rect" intensity={4} color="#fff1dc" position={[-9.8, 2, 2]} rotation-y={Math.PI / 2} scale={[3, 12, 1]} />
      {/* Cool strip on the right */}
      <Lightformer form="rect" intensity={3} color="#dff1ff" position={[9.8, 2, -2]} rotation-y={-Math.PI / 2} scale={[2.5, 12, 1]} />
      {/* Dim back panel */}
      <Lightformer form="rect" intensity={1.6} position={[0, 2, -9.8]} scale={[14, 5, 1]} />
      {/* Dark floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -9.8, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshBasicMaterial color="#2b3238" />
      </mesh>
    </Environment>
  )
})

export function Stage({ children }) {
  return (
    <>
      <StudioEnvironment />

      {/* Key light: one warm directional light from upper left, in front */}
      <directionalLight color="#fff4e6" intensity={1.4} position={[-3, 5, 4]} />
      {/* Fill: hemisphere light from --stage-top down to --stage-bottom (warm) */}
      <hemisphereLight args={['#fef4f1', '#f7dcd5', 0.35]} />

      {children}
    </>
  )
}
