// Level 1 "Free the Arrow": the 3D shapes, built from the sizes in arrowEscapeConfig.js. Our own
// model: the tray, three wooden tiles with a pyramid engraved across them, and the gold arrow
// with a double-headed arrow engraved on it (spec: "Look").
//
// Everything is in millimetres. Tray coordinates (x right, y down when seen from above) map to
// the 3D scene as X = x, Z = y, with Y pointing up out of the tray floor (floor top at Y = 0).
// ArrowEscapeScene scales the whole group down to scene units.

import { ExtrudeGeometry, Path, Shape, ShapeGeometry, BufferAttribute } from 'three'
import { TILES, TRAY, TILE_THICKNESS, CORNER_RADIUS } from './arrowEscapeConfig.js'
import { rules } from './arrowEscapeLogic.js'

export const SCENE_SCALE = 0.02 // scene units per mm: the 111 mm tray is 2.22 units across
export const WALL_HEIGHT = 8 // walls stand a little higher than the 5 mm tiles
export const FLOOR_THICKNESS = 3
const BEVEL = 0.6 // rounded top and bottom edges on the tiles (≥ 10% of their 5 mm thickness)
const LINE_WIDTH = 1.3 // the raised engraving lines
const LINE_HEIGHT = 0.6
const RIM_INSET = BEVEL + 0.1 // the selection rim starts where the rounded top edge flattens out
const RIM_WIDTH = 1.2 // about 3–4 px on a phone

/** A rounded rectangle centred on the origin. */
function roundedRect(hx, hy, r) {
  const s = new Shape()
  s.moveTo(-hx + r, -hy)
  s.lineTo(hx - r, -hy)
  s.absarc(hx - r, -hy + r, r, -Math.PI / 2, 0)
  s.lineTo(hx, hy - r)
  s.absarc(hx - r, hy - r, r, 0, Math.PI / 2)
  s.lineTo(-hx + r, hy)
  s.absarc(-hx + r, hy - r, r, Math.PI / 2, Math.PI)
  s.lineTo(-hx, -hy + r)
  s.absarc(-hx + r, -hy + r, r, Math.PI, Math.PI * 1.5)
  return s
}

/**
 * Extrude a flat outline (drawn in tray x/y) upwards: the result stands on Y = 0 and is `height`
 * tall. A bevel rounds the top and bottom edges; it grows the outline by `bevel`, so pass an
 * outline already shrunk by that much.
 */
function extrudeUp(shape, height, bevel = 0, curveSegments = 8) {
  const g = new ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: bevel > 0 ? 3 : 0,
    curveSegments,
  })
  // Extrusion runs along +Z; turn it so it runs up (+Y) and outline y becomes scene Z.
  g.rotateX(Math.PI / 2)
  g.translate(0, height - bevel, 0)
  return g
}

/** Shift a geometry's texture coordinates, so tiles sharing one grain texture don't look cloned. */
function shiftUV(g, du, dv) {
  const uv = g.getAttribute('uv')
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) + du, uv.getY(k) + dv)
  uv.needsUpdate = true
  return g
}

/** Scale texture coordinates (they come out in mm) so one texture repeat covers `mm`. */
function scaleUV(g, mm) {
  const uv = g.getAttribute('uv')
  const out = new Float32Array(uv.count * 2)
  for (let k = 0; k < uv.count; k++) {
    out[2 * k] = uv.getX(k) / mm
    out[2 * k + 1] = uv.getY(k) / mm
  }
  g.setAttribute('uv', new BufferAttribute(out, 2))
  return g
}

/** Move every edge of a simple polygon outwards by d (inwards if d < 0), with mitred corners. */
export function offsetPolygon(points, d) {
  let area = 0
  for (let k = 0; k < points.length; k++) {
    const [x1, y1] = points[k]
    const [x2, y2] = points[(k + 1) % points.length]
    area += x1 * y2 - x2 * y1
  }
  const sign = area > 0 ? 1 : -1
  const normal = (a, b) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy)
    return [(sign * dy) / len, (-sign * dx) / len]
  }
  return points.map((p, k) => {
    const prev = points[(k - 1 + points.length) % points.length]
    const next = points[(k + 1) % points.length]
    const n1 = normal(prev, p)
    const n2 = normal(p, next)
    const dot = n1[0] * n2[0] + n1[1] * n2[1]
    const f = d / (1 + dot)
    return [p[0] + (n1[0] + n2[0]) * f, p[1] + (n1[1] + n2[1]) * f]
  })
}

/** A closed outline drawn as a raised line, sitting on top of a tile. */
function raisedOutline(points, z0) {
  const outer = offsetPolygon(points, LINE_WIDTH / 2 - 0.15)
  const inner = offsetPolygon(points, -LINE_WIDTH / 2 + 0.15)
  const shape = new Shape(outer.map(([x, y]) => ({ x, y })))
  shape.holes.push(new Path(inner.map(([x, y]) => ({ x, y }))))
  const g = extrudeUp(shape, LINE_HEIGHT, 0.15, 4)
  g.translate(0, z0 - 0.05, 0)
  return g
}

// ---------------------------------------------------------------------------------------------
// Engravings

/**
 * The pyramid: one big triangle across the three stacked oranges (start layout), each orange
 * carrying its own closed slice of it: a small triangle on the top tile, trapezoids below.
 * Returns the slice for orange i (1–3) in that tile's own frame.
 */
function pyramidSlice(i) {
  const start = rules.startLayout()
  const apexY = start[1][1] - 6.5 // in the start layout's tray coordinates
  const baseY = start[3][1] + 6.5
  const halfBase = 27
  const halfAt = (y) => (halfBase * (y - apexY)) / (baseY - apexY)
  const margin = 3
  const top = Math.max(apexY, start[i][1] - TILES[i].width / 2 + margin)
  const bottom = Math.min(baseY, start[i][1] + TILES[i].width / 2 - margin)
  const v = (y) => y - start[i][1]
  const pts = []
  if (halfAt(top) < 0.5) pts.push([0, v(top)])
  else pts.push([-halfAt(top), v(top)], [halfAt(top), v(top)])
  pts.push([halfAt(bottom), v(bottom)], [-halfAt(bottom), v(bottom)])
  return pts
}

/** A double-headed arrow along the tile's length, in its own frame. */
function arrowOutline() {
  const tip = 29
  const neck = 20.5
  const head = 5.6
  const shaft = 1.9
  return [
    [-tip, 0],
    [-neck, -head],
    [-neck, -shaft],
    [neck, -shaft],
    [neck, -head],
    [tip, 0],
    [neck, head],
    [neck, shaft],
    [-neck, shaft],
    [-neck, head],
  ]
}

// ---------------------------------------------------------------------------------------------
// Pieces

/** The body and engraving geometry for tile i, in its own frame (centre at the origin). */
export function tileGeometry(i) {
  const t = TILES[i]
  const body = extrudeUp(roundedRect(t.length / 2 - BEVEL, t.width / 2 - BEVEL, CORNER_RADIUS - BEVEL), TILE_THICKNESS, BEVEL)
  const outline = t.kind === 'arrow' ? arrowOutline() : pyramidSlice(i)
  const lines = raisedOutline(outline, TILE_THICKNESS)
  // One grain repeat per 120 mm, each tile showing a different part of it.
  scaleUV(body, 120)
  scaleUV(lines, 120)
  shiftUV(body, 0.37 * i, 0.21 * i)
  shiftUV(lines, 0.37 * i, 0.21 * i)
  return { body, lines, rim: selectionRim(t) }
}

/**
 * The selection rim: a thin flat ring just inside the top face's edge, shown while the tile is
 * held (docs/3d-materials.md, "Selected"). It sits on the top face, so neighbouring tiles and the
 * walls can never hide it, the way they would hide an outline drawn around the tile.
 */
function selectionRim(t) {
  const hx = t.length / 2
  const hy = t.width / 2
  const ring = roundedRect(hx - RIM_INSET, hy - RIM_INSET, Math.max(0.2, CORNER_RADIUS - RIM_INSET))
  const inner = RIM_INSET + RIM_WIDTH
  ring.holes.push(roundedRect(hx - inner, hy - inner, Math.max(0.2, CORNER_RADIUS - inner)))
  // Laid flat facing up (the ring is symmetric, so turning it this way round mirrors nothing).
  return new ShapeGeometry(ring, 6).rotateX(-Math.PI / 2).translate(0, TILE_THICKNESS + 0.02, 0)
}

/** The tray: a floor slab and the four walls, with the exit slot cut through the bottom wall. */
export function trayGeometry() {
  const S = rules.traySize
  const W = TRAY.wall
  const { x0, x1 } = TRAY.slot
  const R = 4 // outer corner radius
  // Floor: the whole outer square, under the walls too.
  const floor = extrudeUp(roundedRect(S / 2 + W - 0.8, S / 2 + W - 0.8, R - 0.8), FLOOR_THICKNESS, 0.8)
  floor.translate(S / 2, -FLOOR_THICKNESS, S / 2)
  // Walls: one outline that runs round the outside, in through the slot, round the inside and
  // back out, so the slot is a real gap in the wall.
  const arc = (cx, cy, a0, a1) => {
    const pts = []
    for (let k = 0; k <= 6; k++) {
      const a = a0 + ((a1 - a0) * k) / 6
      pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)])
    }
    return pts
  }
  const lo = -W
  const hi = S + W
  const outline = [
    [x1, hi],
    ...arc(hi - R, hi - R, Math.PI / 2, 0),
    ...arc(hi - R, lo + R, 0, -Math.PI / 2),
    ...arc(lo + R, lo + R, -Math.PI / 2, -Math.PI),
    ...arc(lo + R, hi - R, Math.PI, Math.PI / 2),
    [x0, hi],
    [x0, S],
    [0, S],
    [0, 0],
    [S, 0],
    [S, S],
    [x1, S],
  ]
  const bevel = 0.8
  const shrunk = offsetPolygon(outline, -bevel)
  const walls = extrudeUp(new Shape(shrunk.map(([x, y]) => ({ x, y }))), WALL_HEIGHT, bevel, 4)
  scaleUV(floor, 160)
  scaleUV(walls, 160)
  return { floor, walls }
}
