import { Canvas } from '@react-three/fiber'
import { ACESFilmicToneMapping } from 'three'
import { Stage } from '../three/Stage.jsx'
import { Plinth } from '../three/Plinth.jsx'
import { CameraRig } from '../systems/camera/CameraRig.jsx'

// The 3D scene. The canvas is transparent: the stage gradient behind it is CSS (see app.css).
// The puzzle comes in as children; `view` sets up the camera (see CameraRig) and `plinthRadius`
// sizes the plinth under it.
export function GameCanvas({ children, view, plinthRadius }) {
  return (
    <Canvas
      className="game-canvas"
      // Cap the pixel ratio at 2: sharper than 2 costs battery and heat on phones for no visible gain.
      dpr={[1, 2]}
      // Only draw a new frame when something changes (camera moving, etc.), not 60 times a second.
      frameloop="demand"
      camera={{ fov: 30, near: 0.1, far: 100, position: [0, 6, 14] }}
      gl={{ alpha: true, antialias: true }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0) // fully transparent background
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <Stage>
        <Plinth radius={plinthRadius} />
        {children}
      </Stage>
      <CameraRig {...view} />
    </Canvas>
  )
}
