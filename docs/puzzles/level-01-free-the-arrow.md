# Level 1: Free the Arrow

Puzzle id: `arrowEscape` · Stage 1, Level 1

**Objective (shown in the objective pill):** "Slide the gold arrow out of the tray."

## Source

This puzzle is modelled on a real 3D-printed tray puzzle filmed in a short video. The video is not ours.

- The labelled key frames are in `reference/level-01/`. That folder is git-ignored and must never be committed.
- We build our own 3D model. We never ship the video or its frames.

## The pieces

Units are mm. The origin is the tray's top-left inner corner, with x to the right and y downward (top-down view).

- **The tray:**
  - Its inner floor is **101 × 101**, with walls on all 4 sides. The video measures 98; we use 101 (+3%), see "Tray size" below.
  - There is one exit slot in the bottom wall, from x = 41.0 to x = 60.5 (19.5 wide), measured from the left inner wall. The wider tray doesn't move it: it stays where the final upright layout puts the arrow (two oranges against the left wall, then the arrow).
- **3 orange tiles,** 71 × 20 each. When stacked in their start order, their engraved lines form a pyramid (`10_START`).
- **1 arrow tile,** 71 × 18.5, engraved with a double-headed arrow (`00_pieces_closeup`).
- **All tiles:**
  - about 5 thick
  - corners rounded about 1.5
  - a gap of about 0.3 kept between any two surfaces
- **The slot:** only the arrow fits through it (18.5 < 19.5 < 20). It can pass only when standing upright (within 2° of vertical) and fully inside the slot's x range (`01_arrow_fits_slot`, `02_arrow_through_slot`).

All the sizes were measured from the top-down frame `90_measuring_grid_pinwheel_topdown.jpg`. They match the video to within about 2%. Two checks confirm them:

- Orange + orange + arrow + orange, all upright side by side, puts the arrow exactly over the slot.
- The pinwheel layout (a tile length plus a tile width ≤ the tray width) fits with only a little room to spare.

### Tray size: 101, not the measured 98 (owner decision, 2026-12-13)

With the measured 98 mm tray, the video's solution is impossible in our model. The two moves where two tiles turn past each other (step 2, the two middle oranges, and step 3, the arrow and the base orange) have no room, even at the loosest allowed gap (0.2) and corner radius (2.0). The real printed parts are presumably a little looser than our measurements.

- **The fix:** the tray is 101 mm (+3%). Both steps open with the spec's own gap 0.3 and corner radius 1.5, and the extra room helps a finger on a phone.
- **Unchanged:** the tiles stay exactly as measured (71 × 20 and 71 × 18.5), and so do the gap, the corner radius and the slot.
- **Evidence:** run `npm run check:angles` (`tools/checkArrowEscapeAngles.mjs`). It compares tray sizes and tolerances for steps 2 and 3.

## Start layout (`10_START`)

Every tile lies flat and is pushed against the left wall.

- **Stack order:** the arrow on top, touching the top wall. Below it, in order, orange 1, orange 2 and orange 3, each directly under the one before.
- **Spare space:** in the 101 mm tray, an empty column about 29 wide runs down the right side, and a strip about 21 tall runs along the bottom. (In the measured 98 mm tray they were about 27 and 17.) A tile lying flat now just fits in the bottom strip, so the whole stack can slide down a little, but the arrow still can't get out without first moving oranges (tested).

## Goal

Slide the arrow out through the slot. The level is solved when the arrow is fully outside the tray.

It doesn't matter where the oranges are when that happens (owner decision, 2026-12-13). Two endings are possible in principle, and both count as solved as long as the arrow fully leaves the tray:

- **The video's ending:** all three oranges stand upright beside the arrow (left to right: orange, orange, arrow, orange; `40_FINAL_LAYOUT`).
- **"Orange on top":** two oranges stand upright beside the arrow, and the third lies flat across the top of the tray, above the upright arrow. An upright arrow standing on the floor leaves 29.4 mm above it, enough for one flat orange (20 mm) but not two. The real puzzle allows this too.

Nothing else fits: with the arrow upright over the slot, no orange can be beside it or under it in its column (tested).

In practice, the solver found no route to "orange on top". From the pinwheel, the arrow and the base orange can't swap top and bottom: an exhaustive search of every way the pair can move shows the two layouts aren't connected (`npm run check:endings`). A route to "orange on top" would have to skip the pinwheel entirely, and none is known. It stays a valid solve in the rules, but as far as we know it isn't a shortcut.

## How the video solves it (our hint path)

| Step | What happens | Frames |
|---|---|---|
| 1 | Slide the bottom orange to the bottom-right corner. | `11_…` |
| 2 | Turn the two middle oranges together, with their left ends going down, until one stands upright at the top-right and the other at the bottom-left. This makes the **pinwheel**: the arrow top-left lying flat, an orange top-right upright, an orange at the bottom-right lying flat, and an orange bottom-left upright, with an open square in the middle. | `20_…` to `25_PINWHEEL` |
| 3 | Turn the arrow down into the open middle and stand it upright, while the bottom orange is turned up beside it. The video moves these two together too. | `30_…` to `33_…` |
| 4 | All four tiles stand upright, left to right: orange, orange, arrow, orange. The arrow is directly over the slot. | `40_FINAL_LAYOUT` |
| 5 | Slide the arrow down and out through the slot. | `50_…` to `52_SOLVED` |

The game moves one tile per drag. Steps 2 and 3 therefore become a few alternating drags of the two tiles involved.

`60_storyboard_frames_25-47.jpg` shows the whole solve on one page.

## Rules of play (owner decision, 2026-12-13; log it in docs/design-decisions.md)

This level does **not** use guided rails. Tiles slide and turn freely inside the tray, with real 2D collisions. It uses pure geometry with no physics engine (no Rapier), so it is fully deterministic.

- **Grabbing:** one finger on a tile.
  - Near its middle: the tile slides.
  - Near either end (the outer quarter): the tile turns about its centre while following the finger.
  - A two-finger twist also turns a tile.
  - On desktop, the mouse uses the same end-grab rule.
- **Collisions:**
  - When a tile hits something, it stops at the last valid position. It slides along walls and other tiles rather than sticking.
  - Move it in steps of no more than 0.5 mm or 1°, so it can never tunnel through anything.
  - Show a soft resistance cue. Never show an error message.
- **Exiting:** with the arrow upright over the slot, dragging it downward slides it out. Play the solve snap, with a sound and a vibration.
- **What counts as a move:** one drag that changed a tile by more than 0.5 mm or 2°. The move count appears only on the completion sheet, never during play.
- **Camera:**
  - top-down with a slight tilt
  - pinch to zoom, double-tap to reset
  - orbiting limited to a small tilt range, so dragging tiles never fights the camera

### How the build plays it (Phase 2, December 2026)

- **End grab:** the tile turns about its centre so the grabbed end points at the finger. Moving the finger towards or away from the centre slides the tile along that line, so the grabbed spot stays under the finger. One finger can therefore turn a tile in place, or pull it along like a stick. It can't slide a tile sideways while turning it; two fingers can do any combined move (the midpoint moves the tile, the twist turns it).
- **Target 13** counts each drag in `solution.json` as one move. Several of those drags slide and turn at once, which takes two fingers. With one finger, the same route takes more drags. The owner confirmed keeping Target 13 (2026-12-13).
- **Fast fingers:** every finger movement is followed in order, not just the latest one per frame, so a quick drag on a slow phone can't cut a corner and snag.
- **Turning against a neighbour:** a tile that can't turn because it touches something gets nudged away from it (at most 4 mm) while it turns, like a real tile sliding off a wall.
- **Exit assist:** the arrow dragged down into the bottom wall, within 10° of upright and 5 mm of the slot, straightens and lines up with the slot. Let go with it in the slot and it slides the rest of the way out by itself.
- **Selected:** a held tile lifts 1.5 mm and shows a thin `selection-rim` ring on its top face. An outline drawn around the tile was hidden by its neighbours, which almost always touch it.
- **Soft resistance:** a held tile pushed against something presses up to 1.2 mm towards the finger, with a light vibration, and springs back on release.
- **Light:** seen from straight above, the flat tops face the overhead softbox. At full strength the wood washes out to beige and the gold looks pale cream, so this level's pieces take the studio environment at 0.35 (wood) and 0.28 (gold). The plinth and the stage keep the full rig.
- **Framing:** the camera fits the tray into the space between the top bar and the tool buttons (and the dev viewer, when it is open).

## Look (design system)

| Part | Token or treatment |
|---|---|
| Tray | `--mat-wood-dark`, with a grain texture |
| Orange tiles | `--mat-wood-light`, with a grain texture |
| Arrow | `--mat-gold`, so the goal piece stands out |
| Engravings | shallow raised lines |
| Hint glow | `--hint-glow` |

## Verification (do this before any UI)

### The logic module

Build the geometry and rules as a pure JS module, `src/puzzles/arrowEscape/arrowEscapeLogic.js`. It covers:

- rounded-rectangle collision
- the wall and slot rules
- the solved check

### The solver

Write an offline solver: a Node script in `tools/`, not shipped in the game. It reproduces the video's solution as a list of single-tile drags.

- **One tile moving:** each drag is path-found with RRT-Connect for that tile, with the other tiles held still.
- **Two tiles moving together** (where the video does that): plan both jointly, then turn that into alternating single-tile drags. Cutting the joint path into pieces doesn't work in the tight spots, so a search over drags does it: each drag explores everywhere its tile can reach on its own, and keeps the poses that get furthest along the joint path.
- **Keep it short:** merge drags wherever you can.

Save the result to `src/puzzles/arrowEscape/solution.json`: the waypoint layouts plus every drag's poses. It follows the video's route, because that's the one hints teach. The **Target** move count is the shortest route the solver finds to either ending.

Result (`npm run solve`, 2026-12-13): the video's route takes **13 drags**, so **Target = 13**:

- 1 drag: base orange to the corner
- 7 drags: the two middle oranges turning in turn into the pinwheel
- 5 drags: the arrow and the base orange turning in turn, and the arrow's last drag stands it up and slides it out

No route to "orange on top" was found (see Goal).

### Tests (Vitest)

- The saved solution replays with no collisions and the arrow exits.
- From the start layout, the arrow can't get out without first moving oranges (an arrow-only search fails), so the puzzle isn't trivial.
- With the arrow upright over the slot, no orange can be beside it or under it in its column. Only the space above it is free (room for "orange on top").
- All three oranges must leave their start rows before the arrow can stand upright over the slot. An orange still lying flat in its row (tilted up to 5°, moved up or down by up to 9.5 mm) always blocks it. The top orange is the closest call: it has to rise about 10 mm.
- Orange tiles can never pass through the slot.
- The arrow cannot pass through the slot unless it is upright.
- Undo and reset work.

### Warning: step 2 is tight (resolved)

A quick check during measuring found step 2 (the two middle oranges turning together) very tight with these sizes. The rule was:

- Adjust only the gap (0.2–0.6) and the corner radius (1.0–2.0).
- Report the values that made it solvable.
- If none work, stop and tell the owner. Never fake the solution.

None worked at 98 mm. The owner chose the 101 mm tray instead (see "Tray size" above). If the full solver still can't find the solution at 101 mm, the fallback is a 100 mm tray with gap 0.2 and corner radius 2.0. If neither works, stop and tell the owner.

## Hints (they must always lead to a solve)

**Finding the next step:**
- If the current layout matches a solution waypoint (within 2 mm and 3°), the next step is the next drag in `solution.json`.
- If it doesn't match, find the nearest waypoint. The hint first returns the tiles to that waypoint, gliding them along paths planned at runtime. Plan in a web worker so the screen never freezes.

**The three taps:**
1. Tap 1 glows the tile to move next.
2. Tap 2 shows a ghost tile where it goes.
3. Tap 3 plays that drag for real. It counts as a move.

Hints used are counted for the completion sheet.

### How the build plays the hints (Phase 3, December 2026)

- **One hint = one tap** (owner, 16 Dec 2026; replaces the 3-tap glow → outline → play sequence): the hinted tile glides to its place at once. It counts as a hint and a move. Undo and Reset never take hints back.
- **The glow:** the tile pulses in `hint-glow` with a lemon rim and lifts up to 2 mm on each pulse (every 1.2 s). The lift is motion, so the hint never relies on colour alone. With Reduce motion on, it pulses without lifting.
- **The ghost:** a see-through lemon copy with an amber edge sits where the tile goes. A second one glides there along the move's path, then starts again. With Reduce motion on, only the still ghost shows.
- **The Hint button:** while a hint shows, the disc turns lemon (`active`) and the lemon dot says the next step is ready. Screen readers hear each step ("Hint: move the wood tile on the bottom right").
- **A real move clears the hint.** A nudge too small to count leaves it showing.
- **Planning** runs in a web worker (`hintWorker.js`), usually in a few milliseconds, at most a couple of seconds. The plan is kept, so the following hints are instant while the player follows it.
- **Off the route:**
  - it returns the moved tiles to the nearest saved layout;
  - if tiles block each other's way back, it retraces the player's own moves, newest first.
  - Each move is recorded exactly as the tile went (`game.paths`). Played backwards, a move touches nothing, so retracing always works. Before this, about 1 messy layout in 100 had no plan.
- **Tiny corrections:** a planned move too small to see (under 0.5 mm and 2°) is made silently instead of being shown as a hint.
- **Fallback:** if nothing is found in time, the hint suggests Reset: a note "Try Reset, then ask again" and a lemon dot on Reset. Tapping Hint again resets. From the start, the saved route always works.
- **Evidence:**
  - `npm run test`: `arrowEscapeHints.test.js`.
  - `npm run check:hints -- 500 2500 random 23` (and `mid`): 3,300 messy layouts in December 2026, every one solved, the slowest in 1.5 s.

### Undo and Reset (Phase 3)

- **Undo:** the last move's tile glides back the way it came. If that path is blocked (only after a tiny nudge of another tile), it hops back instead: it lifts, crosses through the air and sets down.
- **Reset:** every moved tile hops back to the start. Undo right after a Reset brings everything back, moves included.
- **Nothing to do:** tools are never disabled. Undo with no moves shakes a little and says "Nothing to undo yet"; Reset at the start says "Already at the start".
- **While something is moving:** tiles can't be grabbed and tool taps are ignored.

## Solved

When the arrow is fully outside the tray:

1. Lock input.
2. Play the celebration.
3. Show the solve sheet with Time, Moves and Hints. Its buttons are **"Replay"** and **"Next level"** (revised 14 Dec 2026, from Figma; it used to show "Target: N" under Moves, with "Play again" and "Home").
4. Save progress for Stage 1, Level 1.

### How the build does it (Phase 3, December 2026)

- **Release moment (900 ms, `dur-celebrate`):**
  - a rising chime, made live with Web Audio (no sound file, works offline);
  - the solve vibration;
  - the arrow glints;
  - gold sparkles burst from the slot (left out under Reduce motion).
- **The sheet** then rises (`dur-sheet`; it fades in under Reduce motion), with a success vibration.
  - "Solved", then "Level 1" under it.
  - Stats: Time (m:ss, paused while the app is in the background), Moves, Hints. The Target (13) is no longer shown: the revised sheet has no target line.
  - "Replay" (text button) above "Next level" (reward). Next level opens Level 2, which shows "Coming soon" until it is built.
  - No launch-news card after Level 1 (it starts from Level 2).
  - The top bar reads "Stage 1 · Level 1" over "Free the Arrow".
  - The camera pulls back so the whole tray and the freed arrow show above the sheet (a glide; a jump under Reduce motion), and the tools hide.
- **Progress:** Stage 1 Level 1 is saved as solved in `puzlee.progress.v1`. Home's Play keeps starting Level 1 until Level 2 is built.
- **Replay:** the tiles hop back to the start. Moves, hints, resets and the clock start from zero.

## Owner's checklist (on a phone-sized screen)

- [ ] **Look:** the tray, the three wooden tiles and the gold arrow match the start frame.
- [ ] **Collisions:** tiles slide and turn smoothly, and never pass through each other or the walls.
- [ ] **The slot:** an orange tile can never go through it. The arrow can't either, unless it's upright and lined up.
- [ ] **Solvable:** you can do the video's solution by hand, and the dev viewer (`?dev`) steps through `solution.json` matching the frames.
- [ ] **Tools:** Undo, Reset and each Hint tap plays one move. Hints always get you to a solve.
- [ ] **Completion:** solving shows the solve sheet with Time, Moves and Hints. "Replay" restarts the level; "Next level" opens Level 2 ("Coming soon").
