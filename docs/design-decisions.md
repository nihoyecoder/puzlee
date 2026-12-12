# Puzzme — Design Decisions

Running log of confirmed product and gameplay decisions. Newest first.

## 2026-12-12 — Name Puzzme, warm retheme, RocknRoll One, new launch flow
Source of truth for the look: the Figma file (https://www.figma.com/design/eUBmho3Hh7IhBSRF3lbA44/puzzme).

- **Name: Puzzme.** The name players see (tab title, logo, favicon). The repo, the npm package and the saved-progress key `puzlee.progress.v1` keep "puzlee", because renaming the key would wipe saved progress.
- **Warm retheme.** Replaces the interface colours of the 11 Dec art direction (mint canvas, sky-blue primary, blue-tinted shadows):
  - blush canvas #FCEBE8;
  - deep-brown primary button (`brown-700` → `brown-800` → `brown-900`);
  - `brand` = `amber-800` for the name, links, text buttons, the objective icon and the focus ring;
  - `brown-50`/`brown-100` tints with `brown-800` text;
  - brown-tinted shadows.
  - The sky tokens are gone except `sky-600`, kept only for the 3D `selection-rim`.
  - Lemon, amber, danger, the collection tints and the puzzle materials are unchanged.
  - In 3D only the stage fill light, the plinth colour and the contact-shadow tint follow the warm palette.
  - All text pairs stay at 4.5:1 or better.
- **Type: RocknRoll One + Plus Jakarta Sans.** RocknRoll One (weight 400 only) for the logo, headings, button labels and stat values; Plus Jakarta Sans for everything people read.
- **Launch flow: everyone goes Launch → Home.** Replaces "first time → straight into Level 1".
  - The Launch screen shows every time the app opens and waits for the player to tap **Let’s Solve**: no timer, no tap-anywhere.
  - Then it fades to Home (instant with reduce motion). `firstRunDone` stays in saved progress but no longer changes the flow.
- **Home is pared back.** Small logo, Settings, the puzzle image, **Play Level N** (primary) and **Rate us** (the store's in-app review, wired in the Android phase).
  - The progress bar, the live 3D hero and the Stages button are off Home for now.
  - Open: where the Stage map opens from.

## 2026-12-11 — Progression: stages of 10 levels, ending in a Boss Level
- The game is organised into **stages**. Each stage has **10 levels**, ordered from easier to harder.
- **Level 10 of every stage is the Boss Level.**
- **Linear unlocking:** solving a level unlocks the next one. Beating the Boss Level unlocks the next stage, which also has 10 levels.

Open points to settle (from the research doc, not yet decided):
- Because one unsolved level blocks everything after it, progressive hints must always lead to a solve.
- To test: once a player has used every hint step on a level, let them move on while the stuck level stays open.
- What makes a Boss Level distinct (suggested: a finer, harder version of the stage's mechanism, with a bigger release moment and a stage-complete screen; same calm rules, no timers).

## 2026-12-11 — Art direction: "stylised premium" 3D, light interface
Replaces the brief's earlier "dark, restrained UI with realistic materials" direction.

- **3D objects: stylised premium.** Materials are clearly gold, brass, copper, warm silver, wood and rope, but shapes are simplified and chunky, and every edge is rounded so it catches a highlight. Not low-poly cartoon, not photoreal.
- **Lighting: soft studio.** A studio environment map lights and reflects on the objects, with a dark floor and darker panels so metal still reads as metal against a light background. One soft contact shadow, computed once, not every frame.
- **Gameplay stage.** The puzzle sits on a small plinth over a soft, light background (a CSS gradient behind a transparent 3D canvas).
- **Interface: light and airy.** Mint-white canvas, sky-blue primary, lemon and amber reserved for rewards, progress and hints. Heavy headings, large corner radii, soft blue-tinted shadows.
- **Restraint.** Gradients only on the primary button, the reward button and the stage. No currency, avatar shop, promo banners, stat cards, tag pills or mascot.
- **Accessibility.** Primary button runs sky-500 → sky-700 → sky-800 (label contrast 5.2:1 at worst). All text tokens are 4.5:1 or better on the backgrounds their notes name.
- **Collections are colour-coded** by a tint and ink pair (metal, rope, wood, locks).
- **Type and icons.** Plus Jakarta Sans (variable, OFL licence, self-hosted). Lucide icons at stroke 2.25 via lucide-react.

## 2026-11-27 — Game name: Puzlee
Previously the working name "UNLOCKED". (Renamed Puzzme on 12 Dec 2026.)

## 2026-11-27 — Core interaction model: drag the actual pieces
- **Players solve puzzles by dragging the real 3D pieces.** No action buttons for puzzle moves.
- **Guided, not free physics.** Each puzzle is a set of defined states with valid moves between them. A grabbed piece can only travel along a hidden rail for a valid move.
- **Snap or spring back.** Past about 70% of a move the piece snaps into the new state, with sound and vibration. Released earlier, it springs back.
- **Invalid moves meet soft resistance.** The piece pushes against what blocks it and bounces back. No error messages.
- **Rope is drawn, not simulated.** A smooth tube through moving control points.
- **Gestures:** one finger on a piece moves it; one finger on empty space rotates the camera; pinch zooms; double-tap resets the view.
- **Buttons only for tools:** Reset, Undo, Hint. A hint highlights the part to grab and shows a faint ghost of the move.
- **Later, possibly:** a tap-to-select accessibility mode.

Why: action buttons reveal which moves exist and remove the "aha"; free physics is unreliable on phones and breaks the rule that every puzzle has a verified, deterministic solved state.
