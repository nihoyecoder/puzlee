// Level 1 "Free the Arrow": every size and rule number in one place.
// Spec: docs/puzzles/level-01-free-the-arrow.md (the source of truth).
//
// Units are millimetres. The origin is the tray's top-left inner corner, x runs right,
// y runs down (a top-down view). A tile's pose is [x, y, angle]: the centre of the tile
// and the angle of its long side in degrees, measured from +x towards +y. So 0 is lying
// flat (long side left–right) and ±90 is standing upright (long side top–bottom).

export const PUZZLE_ID = 'arrowEscape'
export const OBJECTIVE = 'Slide the gold arrow out of the tray.'
export const STAGE = 1
export const LEVEL = 1

export const TRAY = {
  // The inner floor is size × size. Measured from the video: 98. We use 101 (+3%), an owner
  // decision of 2026-12-13: at 98 the real puzzle's solution is impossible in our model (see
  // tools/checkArrowEscapeAngles.mjs), and the extra room helps a finger on a phone.
  size: 101,
  measuredSize: 98,
  wall: 5, // wall thickness: the arrow is out once it has passed the whole wall
  // The exit slot in the bottom wall, measured from the left inner wall. It stays where the final
  // upright layout (orange, orange, arrow, orange, pushed against the left wall) puts the arrow.
  slot: { x0: 41.0, x1: 60.5 },
}

// The tolerances the spec lets us tune if the solver needs it: gap 0.2–0.6, radius 1.0–2.0.
// Never make the tray bigger or the tiles smaller. solution.json records the values it was solved with.
export const GAP = 0.3 // the minimum distance kept between any two surfaces
export const CORNER_RADIUS = 1.5

export const TILE_THICKNESS = 5

export const TILES = [
  { id: 'arrow', kind: 'arrow', length: 71, width: 18.5, name: 'Gold arrow' },
  { id: 'orange1', kind: 'orange', length: 71, width: 20, name: 'Wood tile 1 (pyramid top)' },
  { id: 'orange2', kind: 'orange', length: 71, width: 20, name: 'Wood tile 2 (pyramid middle)' },
  { id: 'orange3', kind: 'orange', length: 71, width: 20, name: 'Wood tile 3 (pyramid base)' },
]
export const ARROW = 0 // index of the arrow in TILES

// A tile moves in steps no bigger than these, each one checked, so nothing can tunnel.
export const STEP_MM = 0.5
export const STEP_DEG = 1

// The arrow can enter the slot only when it is this close to upright.
export const UPRIGHT_TOLERANCE_DEG = 2

// A drag counts as a move only if it changed the tile by more than this.
export const MOVE_MIN_MM = 0.5
export const MOVE_MIN_DEG = 2

// Hints: a layout "matches" a solution waypoint within these.
export const WAYPOINT_MATCH_MM = 2
export const WAYPOINT_MATCH_DEG = 3
