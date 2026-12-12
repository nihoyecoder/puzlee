Puzzme is a calm, tactile 3D puzzle game. The look is **stylised premium**: chunky, rounded puzzle pieces in real-looking gold, brass, copper, wood and rope, lit like a studio product shot, sitting on a plinth over a soft, warm blush background. The interface is warm and friendly but restrained.

The Figma file is the source of truth for the look: https://www.figma.com/design/eUBmho3Hh7IhBSRF3lbA44/puzzme (design system page, Launch and Home screens). `src/styles/tokens.css` holds the same values in code. **The puzzle is always the hero**: every screen gives it the middle and keeps the UI to thin bands around it.

## Content fundamentals

- **Voice**: calm, curious and brief. Short sentences, no hype, no exclamation marks. "Solved", not "Awesome!!".
- **Person**: speak to the player as "you"; the game never says "I" or "we".
- **Case**: sentence case everywhere: buttons, titles, chips. "Next puzzle", "Rings and loops".
- **Objectives**: an imperative of five words or fewer that names the piece by the material the player can see: "Free the gold ring", "Take the key off the loop".
- **Wrong moves get no words.** A blocked piece pushes back and springs home; never show an error message, a red flash or "Try again".
- **Numbers**: numerals with tabular figures: "3 / 12", "1:42", "14 moves".
- **No emoji** in UI copy. No currency, prices or rewards language until a product decision adds them.

## Visual foundations

**Colour.** Warm throughout (retheme, 12 Dec 2026). A blush-pink ground, deep brown for the main action and dark amber for the brand, so the wood and metal pieces feel at home and the UI stays quiet.
- Key values: `canvas` #FCEBE8, `surface` #FFFFFF, `surface-subtle` #FEF6F4, `surface-sunken` #F7DFD9, `line` #EFD3CC; stage #FEF4F1 → #F7DCD5; `ink` #0E1317, `ink-secondary` #5A4640, `ink-muted` #6E5852; `brown-50` #F9EDE5, `brown-100` #F2DFCF, `brown-400` #AC7F5E, `brown-700` #5E2A12, `brown-800` #4E200C, `brown-900` #3F1908; `brand` = `focus-ring` = `amber-800` #7A4A05; `danger-50` #FBDAD4.
- Page background `canvas`; cards and sheets `surface`; grouped rows `surface-subtle`; tracks `surface-sunken`; hairlines `line`.
- The gameplay screen is a CSS gradient from `stage-top` to `stage-bottom`, painted behind a transparent 3D canvas.
- Text is `ink`, supporting text `ink-secondary`, captions and counts `ink-muted`. Each token's note lists the backgrounds it is cleared for (4.5:1 or better).
- `brown-*` is the interface's colour: the primary button (`brown-700` → `brown-800` → `brown-900`), selected and solved tints (`brown-50`), info tints (`brown-100`), with text on those tints in `brown-800`.
- `brand` (`amber-800`) is the name's colour ("Puzz" in the logo) and is also used for text buttons, links, the objective icon and the focus ring.
- `sky-600` survives only as `selection-rim`, the 3D highlight on a grabbed piece. No other sky tokens exist.
- `lemon-300`, `amber-400` and `amber-600` mean **reward and help**: the completion button, progress fill, the hint dot and the hint glow on a piece. Don't use them decoratively, or they stop meaning anything.
- Collections each own a tint and ink pair: `metal-tint`/`metal-ink`, `rope-tint`/`rope-ink`, `wood-tint`/`wood-ink`, `lock-tint`/`lock-ink`.
- `danger` is only for destructive confirmations such as erasing progress, never for puzzle moves.

**Type.** Two typefaces, both bundled so they work offline in the Android app.
- **RocknRoll One** (`font-display`, from `@fontsource/rocknroll-one`) for the logo, headings, button labels and completion stat values. It has **one weight, 400. Never set it bolder**: the browser would fake a bold and smear the letters. The display classes also set `font-synthesis: none` as a guard.
  - `hero` 52/49, −0.015em (the Launch logo) · `display` 40/44, −0.015em ("Solved") · `title` 28/32, −0.01em (screen titles) · `heading` 20/26, −0.005em (sections, puzzle name in the top bar) · `button` 17/22 (all `pz-btn` labels) · stat values 20/26.
- **Plus Jakarta Sans** (`font-sans`, variable 200–800, self-hosted from `src/assets/fonts/`) for reading: `body` 16/24 500 for prose, `body-strong` 16/22 700 for the objective, `caption` 13/18 600 for eyebrows, meta and tool labels, chips and badges, `numeral` 15/20 700 for counts with `font-variant-numeric: tabular-nums`.

**Layout.** Portrait first, 360px design width. Side margins `space-5`; card padding `space-4`; sheet padding `space-6`. Navigation lives in a top bar; the tools (Reset, Undo, Hint) live at the bottom in the thumb zone. Respect the device safe areas.

**Shape.** Generous and soft: buttons, pills, chips and tool discs are `radius-pill`; cards `radius-lg`; sheet tops `radius-xl`; tiles and thumbnails `radius-md`. 3D pieces follow the same rule: every edge is rounded or bevelled.

**Elevation.** Shadows are brown-tinted (from `brown-800` #4E200C), never black: `shadow-sm` for things resting on the stage, `shadow-md` for cards, `shadow-lg` for sheets. Primary and reward buttons add a coloured glow (`shadow-primary` uses `brown-400` #AC7F5E; `shadow-reward` stays amber); pressed controls swap to `shadow-pressed` (an inset `brown-900` shade). The warm secondary button ("Rate us") uses its own darker amber shadow, 0 1px 2px and 0 2px 6px in rgba(92,58,4,.35).

**Gradients.** Only three places: the primary button, the reward button and the stage. Everything else is flat. No gradient text, no gradient cards.

**Motion and haptics.** Movement is quick and physical.
- UI: `dur-fast`/`dur-base` with `ease-standard`; sheets `dur-sheet`; leaving elements `ease-exit`.
- Pieces: a move past about 70% snaps into place over `dur-fast` with `ease-snap` (a small overshoot); a move released early springs back over `dur-spring-back` with `ease-standard`.
- Solve: the release moment runs `dur-celebrate`, then the completion sheet rises.
- Haptics (Capacitor Haptics): light impact when a piece is grabbed, medium impact on a snap, success notification when the puzzle is solved. Nothing on a blocked move except the push-back.
- Respect "reduce motion": keep snaps and spring-backs, drop camera flourishes and celebration particles.

**States.** Pressed controls scale to 0.96 (tools 0.94) over `dur-press`. Keyboard and switch focus is a 3px solid `focus-ring` (`amber-800`) outline with a 2px gap, which clears 3:1 with room to spare (5.7:1 or better) on `surface`, `canvas`, `wood-tint` and both stage colours. Don't disable buttons; explain in place instead.

**Accessibility.**
- Every tappable thing is at least `size-touch-min` (48px); tool buttons are `size-tool` (56px).
- Never colour alone: puzzle status uses an icon and a word, progress shows its count, a hint is shown by motion (pulse and ghost path) as well as the `hint-glow` colour, and selection adds a small lift to the `selection-rim`.
- Icon-only buttons carry an accessible name.

## Iconography

Lucide icons (ISC licence), version 1.81, at 24px with a 2.25 stroke and round caps and joins. In the game use the `lucide-react` package with `strokeWidth={2.25}`, so icons take their colour from the text (`ink` on white discs, `on-primary` on the primary button, `amber-900` on lemon). The `Icons` asset group holds the set in use: reset (rotate-ccw), undo (undo-2), hint (lightbulb), back (chevron-left), settings, sound (volume-2), locked (lock), solved (check), play, objective (target), star and close (x). No emoji, no filled icon styles, no mixing icon sets.

## Logo

The name is **Puzzme**, set on two lines in RocknRoll One 400, centred: "Puzz" in `brand` over "me" in `ink`. Mark it up as one heading named "Puzzme" (`<h1 aria-label="Puzzme">`) so screen readers read one word.
- Launch: `hero` style, 52/49.
- Home header: 17px with a 16px line height, in a 68px-wide box.
- The repo, the npm package and the saved-progress key (`puzlee.progress.v1`) keep the old name, "puzlee", so saved progress survives.

## Imagery

Launch and Home show a still photo of a wooden burr puzzle on a transparent background (`src/assets/images/puzzle-hero.webp`, shown at 318 × 212, the file is 3× that). On Launch it sits on a soft oval shadow, 199 × 21 in `brown-800` at 10%.

## The 3D look

The full specification, with material presets, lighting rig, plinth, shadows, geometry rules and performance budget, is in **3D materials and lighting**. In short: use only the `mat-*` presets, light every scene with the studio environment, sit every puzzle on the plinth, compute the soft shadow once rather than every frame, and round every edge.

## Not part of Puzzme

The PicaPlay reference was an early mood for buttons only; the Figma file now sets the look. Puzzme doesn't use its coin counters, avatar shop, promo banners, stat cards, tag pills or mascot. Gameplay screens show no timer, score, currency or ads.
