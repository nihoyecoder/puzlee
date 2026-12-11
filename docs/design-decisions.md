# Puzlee — Design Decisions

Running log of confirmed product and gameplay decisions. Newest first.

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
Previously the working name "UNLOCKED".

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
