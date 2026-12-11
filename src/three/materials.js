// Material presets for puzzle pieces, from docs/3d-materials.md.
// Use these with <meshStandardMaterial {...MATERIALS.brass} />.
//
// The colours are copies of the mat-* tokens in src/styles/tokens.css.
// three.js can't read CSS variables, so if a mat-* token changes, change it here too.
//
// Wood and rope are not here yet: they need small generated textures
// (grain lines, rope twist). They'll be added when a puzzle first uses them.
export const MATERIALS = {
  gold:      { color: '#f2c255', metalness: 1, roughness: 0.28 }, // --mat-gold: the hero piece
  brass:     { color: '#d6a85a', metalness: 1, roughness: 0.35 }, // --mat-brass: standard rings and loops
  brassAged: { color: '#b8975f', metalness: 1, roughness: 0.5 },  // --mat-brass-aged: fixed frames, hooks, bases
  silver:    { color: '#cfcac6', metalness: 1, roughness: 0.25 }, // --mat-silver: chains, wire
  copper:    { color: '#d08a63', metalness: 1, roughness: 0.38 }, // --mat-copper: accents, lock bodies
  lacquer:   { color: '#da3622', metalness: 0, roughness: 0.3 },  // --mat-lacquer: beads and stoppers only
  plinth:    { color: '#e4ecf2', metalness: 0, roughness: 0.9 },  // --mat-plinth: the plinth under every puzzle
}
