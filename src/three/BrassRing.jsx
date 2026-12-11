import { MATERIALS } from './materials.js'

// A chunky brass ring standing upright on the plinth (top of the plinth is y = 0).
// Geometry rule: the tube radius is at least a quarter of the ring radius,
// so the ring reads as solid and catches highlights.
const RING_RADIUS = 0.62
const TUBE_RADIUS = 0.2

export function BrassRing() {
  return (
    <mesh
      position={[0, RING_RADIUS + TUBE_RADIUS, 0]}
      rotation-y={-0.55} // turned a little so you see the ring's depth, not just a flat circle
    >
      <torusGeometry args={[RING_RADIUS, TUBE_RADIUS, 48, 96]} />
      <meshStandardMaterial {...MATERIALS.brass} />
    </mesh>
  )
}
