# Puzzme UI components


## Button

The pill button for screen-level actions: starting a puzzle, moving to the next one, opening the solution replay. Puzzle moves are never buttons: players drag the pieces.

**Variants**
- `primary`: the glossy deep-brown pill (`brown-700` 0% → `brown-800` 32–62% → `brown-900` 100%, label in `on-primary`, glow `shadow-primary`). A white gloss sits on top: 14px in from each side, 3px from the top, 24px tall, white 50% fading to 0. At most one per screen, for the thing the screen is for: "Let’s Solve", "Play Level 3".
- `reward`: the lemon-to-amber pill (`lemon-300` → `amber-400` → `amber-600`, label in `amber-900`, glow `shadow-reward`). Only on the completion sheet, and then it replaces primary as that screen's one main action: "Next puzzle".
- `secondary`: white pill on `surface` with `shadow-sm`, label in `ink`. Every other action: "Watch the solution", "Level select".
  - **Warm** (`warm` prop → `.pz-btn-secondary.is-warm`): `wood-tint` fill, `ink` label, shadow 0 1px 2px and 0 2px 6px in rgba(92,58,4,.35); pressed takes `surface-sunken` with `shadow-pressed`. Used for "Rate us" on Home.
- `text`: `amber-800` label, no fill, 48px tall; pressed shows a `brown-50` fill. Low-stakes exits: "Play again", "Not now".

**States**: pressed scales to 0.96 over `dur-press` and swaps the glow for `shadow-pressed`; focus draws a 3px `focus-ring` outline 2px outside the pill. Don't disable buttons; leave them enabled and explain in place.

**Sizes**: 56px tall (`size-button`), 28px side padding, `button` type style (RocknRoll One 17/22, weight 400 only). Use `pz-btn-block` for full width: on Launch and Home that is 320px at a 360px screen.

**Copy**: verb first, sentence case, one to three words, no exclamation marks.

**React implementation** (`src/components/ui/Button.jsx`): `<Button variant="primary|reward|secondary|text" icon={...} block warm onPress={...}>Label</Button>`. The consumer provides the label, the handler and an optional leading icon. Fire a light haptic tick on press.

## ToolButton

The round tools on the gameplay screen, Reset, Undo and Hint, plus the smaller icon button for the top bar. These are the only buttons during play.

**Tool button**: a 56px white disc (`size-tool`, `surface`, `shadow-sm`) with a 24px icon in `ink`, and a label underneath in `caption` and `ink-secondary`. Always show the label: icons alone are not enough on the gameplay screen.
- Order, left to right: Reset, Undo, Hint, centred in the bottom thumb zone with `space-8` between them.
- `ready` state (Hint only): a 14px `lemon-300` dot ringed in `amber-600` means the next hint is ready. Pair it with the accessible name "Hint, new hint ready".
- `active` state (Hint only): the disc fills with `lemon-300` and the icon turns `amber-900` while the hint is showing on the puzzle.
- Pressed: the disc scales to 0.94 and takes `surface-subtle` with `shadow-pressed`.
- Reset asks nothing: the puzzle returns to its start with a short animation, and Undo can bring the last state back.
- In the game, the Hint button is `active` from the first tap until the hinted move has played. It shows the `ready` dot while the next step of that hint waits for a tap (Level 1: see the spec's "How the build plays the hints"). When the hint suggests Reset, the dot moves to Reset.
- Nothing to do (Undo with no moves, Reset at the start): the disc gives a small shake and a short note appears above it for about 2 seconds ("Nothing to undo yet"). Tools are never disabled. Under Reduce motion the note appears without the shake.

**Icon button**: a 48px disc (`size-touch-min`) for Back, Settings and Sound in the top bar. It has no visible label, so it must have an `aria-label`.
- **Warm** (`warm` prop → `.pz-iconbtn.is-warm`): `wood-tint` disc, icon in `amber-900`, `shadow-sm`; pressed takes `surface-sunken` with `shadow-pressed`. Used for Settings on Home.

**Focus**: a 3px `focus-ring` outline 2px outside the disc.

**React implementation**: `<ToolButton icon={RotateCcw} label="Reset" ready={false} active={false} onPress={...} />` and `<IconButton icon={ChevronLeft} label="Back" warm={false} onPress={...} />` (`src/components/ui/`). The consumer provides the icon, label, state and handler.

## ObjectivePill

The puzzle's goal in one short sentence, pinned under the top bar for the whole puzzle. It is how a new player understands what to do without a tutorial.

- A white pill (`surface`, `shadow-sm`, `radius-pill`) with a 32px `brown-50` disc holding the target icon in `amber-800`, then the goal in `body-strong` and `ink`.
- Write the goal as an imperative of five words or fewer that names the piece by its material: "Free the gold ring", "Take the key off the loop". Name the material the player can see, so the text and the 3D object agree.
- One goal per puzzle. It never changes to say whether the player is close or wrong.
- Announce it once when the puzzle opens (`role="status"`).

**React implementation (to build in the game)**: `<ObjectivePill>Free the gold ring</ObjectivePill>`. The consumer provides the goal text from the puzzle's config.

## ProgressBar

How many puzzles of a collection the player has solved, on level select and on a collection's intro screen.

- Track: 10px tall, `surface-sunken`, `radius-pill`. Fill: `lemon-300` → `amber-400` with a 1.5px `amber-600` lower edge.
- Always show the count beside it in `numeral` and `ink-muted` ("3 / 12"). The yellow fill doesn't contrast enough with the track on its own, so the count carries the meaning, which also keeps it readable without colour.
- Never use it as a timer or a "closeness to solution" meter during play: the brief rules out timers and pressure.
- Expose it as `role="progressbar"` with min, max, current value and a label.

**React implementation (to build in the game)**: `<ProgressBar value={3} max={12} label="Rings and loops solved" />`.

## CollectionChip

A label naming which collection a puzzle belongs to. Each collection owns a tint and an ink colour pair, taken from the isometric-cube reference where every material sits on its own matching background.

| Collection | Background | Text |
| --- | --- | --- |
| Rings and loops | `metal-tint` | `metal-ink` |
| Rope and knots | `rope-tint` | `rope-ink` |
| Wood and blocks | `wood-tint` | `wood-ink` |
| Keys and locks | `lock-tint` | `lock-ink` |

- 32px tall `radius-pill`, `caption` weight 700, an 8px dot in the text colour before the name.
- The name always appears in words; the colour only reinforces it.
- As a filter it must be tappable across 48px (`size-touch-min`): keep the 32px pill visible and pad the hit area around it.
- The same tint fills that collection's `PuzzleCard` thumbnails.

**React implementation (to build in the game)**: `<CollectionChip collection="metal|rope|wood|lock">Rings and loops</CollectionChip>`.

## PuzzleCard

A tile on level select: the puzzle on its plinth, its number and name, and its status. Tapping an unlocked card opens the puzzle.

- A 164px-wide `surface` card, `radius-lg`, `shadow-md`, `space-3` padding, in a 2-column grid with `space-4` gaps.
- Thumbnail: a square at `radius-md` filled with the collection tint (`metal-tint` and so on), showing a still render of the puzzle on its plinth with a transparent background. Render it with the same lighting as the game (see 3D materials and lighting) so the card shows exactly what the player will hold.
- Then `caption` "Puzzle 3" in `ink-muted` and the name in 16px/700 `ink`.
- Status is always an icon and a word, never colour alone: **Solved** (check, `brown-50` with `brown-800`), **New** (`amber-50` with `amber-800`), **Locked** (lock, `surface-subtle` with `ink-muted`; the thumbnail drops to 35% opacity in greyscale under a white lock disc).
- The art and names in the preview are placeholders ("Twin rings" is an illustration, not a designed puzzle).

**React implementation (to build in the game)**: `<PuzzleCard number={3} name="Hook and loop" collection="metal" status="solved|new|locked" thumbnail={url} onPress={...} />`.

## GameplayScreen

The layout of every puzzle screen, portrait first. The puzzle owns the middle of the screen. The UI keeps to two thin bands: navigation at the top, tools at the bottom where the thumb reaches.

1. **Stage**: the whole screen is a CSS gradient from `stage-top` to `stage-bottom`. The 3D canvas sits on top of it with a transparent background, so the gradient costs nothing to render.
2. **Top bar**: Back icon button left, Settings right, and in the centre the collection and position in `caption`/`ink-muted` ("Rings and loops · 3 of 12") over the puzzle name in `heading` (RocknRoll One 20/26, 400). Side margin `space-5`, top `space-4` plus the device's safe area.
3. **Objective**: the `ObjectivePill`, centred, `space-4` under the top bar.
4. **Puzzle**: the plinth and puzzle are centred in the remaining space. The camera may orbit and zoom, but within limits, so the plinth never leaves the screen.
5. **Tools**: Reset, Undo and Hint `ToolButton`s, centred with `space-8` gaps, `space-8` above the bottom safe area.

Rules:
- Nothing else goes on this screen during play: no timer, move counter, currency or banner.
- One finger on a piece moves it; one finger on empty stage orbits the camera; pinch zooms; double-tap resets the view (decision log, 27 Nov 2026).
- When the puzzle is solved, play the release moment (`dur-celebrate`), then raise the `CompletionSheet`.
- The preview's puzzle art is a placeholder render.

## CompletionSheet

The bottom sheet that rises after a puzzle's release animation. It confirms the solve and offers the next step.

- `surface` sheet with `radius-xl` top corners and `shadow-lg`, rising over `dur-sheet` with `ease-standard`. The solved puzzle stays visible above it.
- Content, centred: `caption` eyebrow (puzzle and collection) in `ink-muted`, then "Solved" in `display`, then up to three stats in `surface-subtle` tiles (value in RocknRoll One 20/26 at 400, label in `caption`/`ink-muted`).
- Actions, stacked full width: `reward` "Next puzzle" (the one main action), `secondary` "Watch the solution" (solution replay), `text` "Play again".
- Stats are a record, never a score: no stars, grades or "par" until a design decision adds them.
- Haptics: success pattern when the sheet arrives. No confetti over the puzzle; celebration belongs in the release moment.

**React implementation (built, December 2026)**: `<CompletionSheet eyebrow stats={[{ label, value, note }]}>` with the action `Button`s as children, main one first (`src/components/CompletionSheet.jsx`).
- It marks itself `data-hud="bottom"`, so the camera glides to frame the solved puzzle above it.
- Focus moves to "Solved".
- `note` is a small line under a stat's label. Level 1 uses it for "Target: 13", an exception to "no par" logged in docs/design-decisions.md.
- Level 1's actions are "Play again" (reward) and "Home" (secondary), until there is a next level and a solution replay.

## MaterialPresets

Every 3D material in Puzzme, rendered live with the game's studio lighting on the plinth material. Shows a saved still if WebGL is unavailable.

- Use only these presets for puzzle pieces; each maps to a `mat-*` colour token plus the metalness and roughness given in its usage note and in the 3D materials and lighting section.
- Metals (gold, brass, aged brass, warm silver, copper) are for rings, loops, keys, chains and frames. Woods are for interlocking blocks and handles. Rope is for strings and loops. Lacquer is only for small beads and stoppers.
- Give the piece the player must free or move a different material from the fixed frame (gold ring on an aged-brass frame), so the objective's words and the object agree.
- The preview loads three.js r159's plain-script build because a preview can't import modules. The game itself uses `three` from npm through React Three Fiber.
