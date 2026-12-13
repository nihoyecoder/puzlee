# 3D materials and lighting

Puzzle pieces are **stylised premium**: simplified, chunky shapes in materials that read instantly as metal, wood or rope. They're lit like a studio product shot and shown on a plinth over the light stage. The `MaterialPresets` component renders all of this live; the values below are the same ones it uses.

## Material presets

Use three.js `MeshStandardMaterial` with these values. Colours are the `mat-*` tokens (sRGB hex; three.js converts them).

| Preset | Base colour | Metalness | Roughness | Use for |
| --- | --- | --- | --- | --- |
| Gold | `mat-gold` | 1 | 0.28 | The hero piece: the ring or key the player frees |
| Brass | `mat-brass` | 1 | 0.35 | Standard rings and loops |
| Aged brass | `mat-brass-aged` | 1 | 0.5 | Fixed frames, hooks, bases |
| Warm silver | `mat-silver` | 1 | 0.25 | Chains, wire puzzles |
| Copper | `mat-copper` | 1 | 0.38 | Accent pieces, lock bodies |
| Light wood | `mat-wood-light` with `mat-wood-light-grain` | 0 | 0.62 | Interlocking blocks |
| Dark wood | `mat-wood-dark` with `mat-wood-dark-grain` | 0 | 0.68 | Handles, contrast blocks |
| Rope | `mat-rope` with `mat-rope-twist` | 0 | 0.9 | Rope and string |
| Lacquer | `mat-lacquer` | 0 | 0.3 | Beads and stoppers only |
| Plinth | `mat-plinth` | 0 | 0.9 | The plinth under every puzzle |

- **Wood** is a small generated grain texture (base colour plus wavy grain lines), not a photo.
- **Rope** is a tube with a diagonal stripe texture in `mat-rope` and `mat-rope-twist`, repeated along its length so it reads as twisted cord. It is drawn, not simulated (decision log, 27 Nov 2026).
- **Contrast between pieces**: the piece the player must move should differ in material from what holds it (gold ring on an aged-brass frame), so the objective's words match what the player sees.

## Lighting rig

- **Environment (the main light).** A small studio scene baked once into an environment map: a grey room with a bright white softbox overhead, a warm strip on the left, a cool strip on the right, a dim back panel and a **dark floor**. The dark floor matters: metal looks like metal because it reflects dark as well as light, even when the visible background is pale.
- **Key light.** One warm directional light (`#FFF4E6`, intensity 1.4) from upper left, in front.
- **Fill.** A hemisphere light from `stage-top` (#FEF4F1) down to `stage-bottom` (#F7DCD5) at 0.35.
- **Tone mapping.** ACES Filmic, exposure 1.05, sRGB output.
- **Background.** Transparent canvas; the stage gradient is CSS behind it.

## Plinth and shadow

- Every puzzle sits on a round plinth: a lathe profile with a rounded top edge in `mat-plinth`, about twice the puzzle's width.
- The shadow is one soft contact shadow under the plinth, tinted `brown-800` (#4E200C) at about 0.3 opacity, **computed once** (Drei `ContactShadows` with `frames={1}`, or a pre-blurred blob texture). No real-time shadow maps.

## Geometry rules

- Round every edge. Rings are tori whose tube radius is about a quarter of the ring radius or more; blocks have bevels of at least 10% of their smallest side.
- Keep each puzzle under about 30,000 triangles and three textures, each at most 1024px.
- Make grab targets generous: give thin pieces an invisible, larger hit shape for touch.

## Drawing only when needed (learned in Level 1)

- **The canvas draws on demand** (`frameloop="demand"`): a frame is drawn only when something moves, so a still puzzle costs no battery.
- **"Computed once" needs a memoised component.** Drei's `frames={1}` counts from the component's last re-render: `ContactShadows` draws its shadow again, and `Environment` bakes its map again when its children change, each time they re-render. Keep each in a component wrapped in `React.memo` whose props don't change (`Plinth` and `StudioEnvironment` in `src/three/`), so a move in the puzzle never redraws them.
- **Build every shader at load.** The first time a material (or a variant of one: instanced, vertex colours, transparent) is drawn, the phone compiles its shader, which can stall a frame. A puzzle scene compiles them all once when it loads (`gl.compile`, with hidden pieces shown for that moment; see `ArrowEscapeScene.jsx`), so the first hint and the release moment don't stutter. Note: anything drawn into the contact shadow needs a depth shader too, which `gl.compile` doesn't build. The shadow is drawn once at load, so it only sees what is visible then.

## Interaction signals on 3D pieces

- **Selected** (finger on a piece): lift it slightly and add a `selection-rim` rim light or outline, with a light haptic tick.
- **Hint**: pulse the piece with a `hint-glow` emissive over about 1.2s and show a faint ghost of the move's path. Motion carries the meaning, not colour alone.
- **Blocked move**: the piece presses against what blocks it and springs back over `dur-spring-back`. No colour change.

## React Three Fiber starting point

Unverified in the game so far: these settings match the design system's live three.js preview but haven't been run in the Puzlee app yet.

```jsx
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, ContactShadows } from '@react-three/drei'
import * as THREE from 'three'

export const MATERIALS = {
  gold:      { color: '#F2C255', metalness: 1, roughness: 0.28 },
  brass:     { color: '#D6A85A', metalness: 1, roughness: 0.35 },
  brassAged: { color: '#B8975F', metalness: 1, roughness: 0.5 },
  silver:    { color: '#CFCAC6', metalness: 1, roughness: 0.25 },
  copper:    { color: '#D08A63', metalness: 1, roughness: 0.38 },
  lacquer:   { color: '#DA3622', metalness: 0, roughness: 0.3 },
  plinth:    { color: '#F3E4DF', metalness: 0, roughness: 0.9 },
}

export function Stage({ children }) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 30, position: [0, 2.1, 6.2] }}
      gl={{ alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
    >
      <Environment resolution={256}>
        <color attach="background" args={['#9aa6ae']} />
        <Lightformer form="rect" intensity={3.6} position={[0, 9.8, 0]} rotation-x={Math.PI / 2} scale={[10, 7, 1]} />
        <Lightformer form="rect" intensity={4} color="#fff1dc" position={[-9.8, 2, 2]} rotation-y={Math.PI / 2} scale={[3, 12, 1]} />
        <Lightformer form="rect" intensity={3} color="#dff1ff" position={[9.8, 2, -2]} rotation-y={-Math.PI / 2} scale={[2.5, 12, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[0, 2, -9.8]} scale={[14, 5, 1]} />
        <mesh rotation-x={-Math.PI / 2} position={[0, -9.8, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshBasicMaterial color="#2b3238" />
        </mesh>
      </Environment>
      <directionalLight color="#fff4e6" intensity={1.4} position={[-3, 5, 4]} />
      <hemisphereLight args={['#fef4f1', '#f7dcd5', 0.35]} />
      <ContactShadows frames={1} opacity={0.3} blur={2.5} scale={4} color="#4e200c" />
      {children}
    </Canvas>
  )
}
```
