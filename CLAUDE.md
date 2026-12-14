# Puzzle Rot — project context for Claude

Puzzle Rot (earlier names: Puzlee, then Puzzme) is a premium 3D mechanical puzzle game for Android. The repo, the npm package and the saved keys (`puzlee.progress.v1`, `puzlee.launchNews.v1`) keep the first name on purpose: renaming a key would wipe players' progress. Players drag real 3D pieces (rings, loops, ropes, keys, blocks) to free or unlock them. Core loop: INSPECT → EXPERIMENT → SOLVE → UNLOCK → PROGRESS.

The owner is a UX/UI and product designer with basic React/JavaScript knowledge, new to game development. Explain in beginner-friendly language, give exact commands and file paths, and say how to test every change.

## Stack (do not change without a clear reason)
- React + Vite + JavaScript
- Three.js + React Three Fiber + @react-three/drei
- Rapier physics only if truly needed (default: deterministic puzzle logic)
- Capacitor for Android packaging, Android Studio for builds (later phase)
- No Unity, no backend, accounts, ads, payments or multiplayer until the core game is validated

## Read these before working
- `docs/design-decisions.md` — confirmed decisions (newest first). Follow them.
- `docs/design-system.md` — colours, type, spacing, shape, motion, accessibility rules.
- `docs/components.md` — UI components: Button, ToolButton, ObjectivePill, ProgressBar, CollectionChip, PuzzleCard, LaunchScreen (loading bar), GameplayScreen, CompletionSheet, Launch news (bell, sheets, email field, consent).
- `docs/3d-materials.md` — 3D material presets, lighting rig, plinth, shadows, performance budget.
- `docs/research-summary.md` — market, competitors, personas, journeys.
- `docs/user-flow-and-ia.md` — how players move through the game and every screen with what it holds. Build screens to match it.

## Styling
- `src/styles/tokens.css` holds every design token as a CSS variable (`--brown-800`, `--space-4`, `--radius-pill`…). Import it once in `src/main.jsx`. Never hard-code a colour or size that has a token.
- `src/styles/components.css` holds the reference component styles (`pz-` class prefix).
- Fonts (both bundled, so they work offline in the Android app):
  - RocknRoll One (`--font-display`, npm `@fontsource/rocknroll-one`, imported in `src/main.jsx`) for the logo, headings, button labels and stat values. Weight 400 only: never set it bolder, or the browser fakes a bold.
  - Plus Jakarta Sans (`--font-sans`, self-hosted at `src/assets/fonts/`) for body text, captions, labels, chips, badges and numerals.
- Icons: `lucide-react`, `strokeWidth={2.25}`, size 24.

## Core interaction rules (from the decision log)
- Players drag the actual 3D pieces. No buttons for puzzle moves.
- Guided, not free physics: each puzzle is a set of defined states; a grabbed piece moves along a hidden rail for a valid move.
- Past ~70% of a move the piece snaps into the new state (sound + vibration); released earlier, it springs back.
- Invalid moves meet soft resistance and bounce back. No error messages.
- One finger on a piece moves it; one finger on empty space orbits the camera; pinch zooms; double-tap resets the view.
- Only tool buttons: Reset, Undo, Hint. No timers, lives or move limits.

## Progression
- Stages of 10 levels, easier to harder. Level 10 is the Boss Level.
- Solving a level unlocks the next; beating the Boss Level unlocks the next stage.
- Hints must always lead to a solve, so no level is a permanent wall.
- Every level is listed in `src/puzzles/levels.js`. The web demo is Stage 1, Levels 1 to 3; only Level 1 is built, and Levels 2 and 3 show "Coming soon".

## Launch news (email list)
- Off on the live site until the owner chooses an email service (`SIGNUP_URL` and `submitSignup` in `src/systems/launchNews/launchNews.js`). `?preview` in the address shows it all and sends nothing.
- Never tell a player "You're on the list!" unless the address was really saved. Never ask while a puzzle is on screen.

## Puzzle engineering rules
Every puzzle needs: a clear objective (one short sentence), a known initial state, defined movable and fixed parts, valid movement constraints, a verified solution sequence, a reliable solved condition, a reset, and testable invalid states. Keep puzzle logic separate from rendering and UI. Never treat visual overlap or physics as "solved".

## How to work
- Build one milestone at a time. Inspect the project before changing it; make focused changes.
- Never claim something works until it has been run. Label unverified code clearly.
- After each milestone: exact commands to run and a short manual test checklist.
- Test on a real mid-range Android phone before visual polish.

## Roadmap
1. Project setup and 3D scene  2. Camera controls and object manipulation  3. First fully playable puzzle (ring disentanglement)  4. Validation, reset, hints  5. Visual polish, animation, sound  6. Stages and progression  7. Android optimisation and packaging

## Suggested structure
```
src/
  app/            App.jsx, routes
  components/     GameCanvas.jsx, GameHUD.jsx, ui/ (Button, ToolButton…)
  screens/        HomeScreen, LevelSelectScreen, GameplayScreen, CompletionScreen
  puzzles/
    ringEscape/   RingEscapePuzzle.jsx, ringEscapeConfig.js, ringEscapeLogic.js, ringEscape.test.js
  systems/        input/, camera/, progress/, audio/
  three/          materials.js, Stage.jsx (lighting, plinth, shadow)
  styles/         tokens.css, components.css
  assets/fonts/
```

## Online references
- Figma (source of truth for the look: design system, Launch, Home): https://www.figma.com/design/eUBmho3Hh7IhBSRF3lbA44/puzzme?node-id=0-1
  - Launch screen: node-id=20-239 · Pre-load screen: node-id=40-244 · Home and the launch-news sheets (section "Launch updates CTA · revised"): node-id=45-322 · Launch news sheet (opened by the bell): node-id=47-336

Owner's claude.ai account:
- Design system (older blue theme; where it differs, Figma and `docs/design-system.md` win): https://claude.ai/artifact/VRPEmHTEnFF2FqSoUzztjd
- Research doc: https://claude.ai/artifact/CeXaYMwM6gmnksNpi3q8hq
