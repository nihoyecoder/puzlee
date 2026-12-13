import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

// Small generated textures (docs/3d-materials.md: "Wood is a small generated grain texture, base
// colour plus wavy grain lines, not a photo"). Drawn once on a canvas, so nothing is downloaded
// and they work offline in the Android app. Budget: three textures per puzzle, 1024 px at most.

// The colours are copies of the mat-wood-* tokens in src/styles/tokens.css.
// three.js can't read CSS variables, so if a token changes, change it here too.
export const WOOD = {
  light: { base: '#d98c55', grain: '#a8602f', roughness: 0.62 }, // --mat-wood-light, --mat-wood-light-grain
  dark: { base: '#7a3a1e', grain: '#4e200c', roughness: 0.68 }, // --mat-wood-dark, --mat-wood-dark-grain
}

// Tiny seeded random numbers, so the grain looks the same every time.
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const cache = new Map()

/**
 * Wood grain: the base colour with wavy lines running left to right. The lines repeat exactly
 * across the width, so the texture tiles without a seam along the grain.
 */
export function woodGrainTexture(kind = 'light', size = 512) {
  const key = `${kind}:${size}`
  if (cache.has(key)) return cache.get(key)
  const { base, grain } = WOOD[kind]
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const rnd = seeded(kind === 'light' ? 11 : 29)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)
  // Broad soft bands first (growth rings seen from the side), then fine grain lines.
  const line = (y0, amp, waves, phase, width, alpha) => {
    ctx.beginPath()
    for (let x = 0; x <= size; x += 4) {
      const t = (x / size) * Math.PI * 2
      const y = y0 + amp * Math.sin(t * waves + phase) + amp * 0.35 * Math.sin(t * (waves + 2) + phase * 1.7)
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.globalAlpha = alpha
    ctx.lineWidth = width
    ctx.strokeStyle = grain
    ctx.stroke()
  }
  for (let k = 0; k < 9; k++) line(rnd() * size, 6 + rnd() * 10, 1 + Math.floor(rnd() * 2), rnd() * 6, 10 + rnd() * 18, 0.05 + rnd() * 0.05)
  for (let k = 0; k < 46; k++) line(rnd() * size, 2 + rnd() * 6, 1 + Math.floor(rnd() * 3), rnd() * 6, 0.8 + rnd() * 1.8, 0.1 + rnd() * 0.2)
  ctx.globalAlpha = 1
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.anisotropy = 4
  cache.set(key, texture)
  return texture
}

/** The share of the shadow texture (width, height) that the dark rectangle fills. */
export const SHADOW_CORE = [204 / 256, 76 / 128]

/**
 * A soft shadow blob: a blurred rounded rectangle, dark in the middle and fading to nothing at
 * the edges. Laid flat under a piece it reads as contact shadow without real-time shadow maps.
 */
export function softShadowTexture() {
  if (cache.has('shadow')) return cache.get('shadow')
  const w = 256
  const h = 128
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const pad = 26
  // Draw the shape off-canvas and keep only its blurred shadow, moved back into view. Tinted
  // --brown-800 (#4e200c), the shadow colour of docs/3d-materials.md.
  ctx.shadowColor = '#4e200c'
  ctx.shadowBlur = 18
  ctx.shadowOffsetX = w
  ctx.fillStyle = '#000'
  ctx.beginPath()
  ctx.roundRect(pad - w, pad, w - 2 * pad, h - 2 * pad, 10)
  ctx.fill()
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  cache.set('shadow', texture)
  return texture
}
