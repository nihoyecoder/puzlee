import { memo, useMemo } from 'react'
import { Vector2 } from 'three'
import { ContactShadows } from '@react-three/drei'
import { MATERIALS } from './materials.js'

// Plinth size, in scene units. The top surface sits at y = 0,
// so puzzle pieces stand on y = 0.
export const PLINTH_RADIUS = 1.3
export const PLINTH_HEIGHT = 0.32
const EDGE_RADIUS = 0.12 // the rounded top edge
const BASE_INSET = 0.06  // the base is slightly narrower than the top, so it reads as a pedestal

// Builds the outline of one half of the plinth, from the centre of the base,
// out and up, around the rounded top edge, and back to the centre of the top.
// A lathe spins this outline around the vertical axis to make the round plinth.
function plinthProfile(radius) {
  const points = [new Vector2(0, -PLINTH_HEIGHT), new Vector2(radius - BASE_INSET, -PLINTH_HEIGHT)]
  const cornerX = radius - EDGE_RADIUS
  const cornerY = -EDGE_RADIUS
  const steps = 10
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2) // 0 = side, 90° = top
    points.push(new Vector2(cornerX + Math.cos(a) * EDGE_RADIUS, cornerY + Math.sin(a) * EDGE_RADIUS))
  }
  points.push(new Vector2(0, 0))
  return points
}

// `radius` lets a wide puzzle (Level 1's tray) sit on a bigger plinth. Memoised: drei's
// ContactShadows draws its shadow again each time it re-renders (its frame count starts over),
// so the plinth re-renders only when its radius changes, not on every move of the puzzle.
export const Plinth = memo(function Plinth({ radius = PLINTH_RADIUS }) {
  const profile = useMemo(() => plinthProfile(radius), [radius])

  return (
    <group>
      <mesh>
        <latheGeometry args={[profile, 64]} />
        <meshStandardMaterial {...MATERIALS.plinth} />
      </mesh>

      {/* One soft contact shadow under the plinth, rendered once (frames={1}), not every frame. */}
      <ContactShadows
        frames={1}
        position={[0, -PLINTH_HEIGHT - 0.001, 0]}
        scale={radius * 3.2}
        far={1.5}
        blur={2.5}
        opacity={0.3}
        color="#4e200c"
        resolution={256}
      />
    </group>
  )
})
