Puzlee is a calm, tactile 3D puzzle game. The look is **stylised premium**: chunky, rounded puzzle pieces in real-looking gold, brass, copper, wood and rope, lit like a studio product shot, sitting on a plinth over a light, airy sky. The interface is light and friendly but restrained. **The puzzle is always the hero**: every screen gives it the middle and keeps the UI to thin bands around it.

## Content fundamentals

- **Voice**: calm, curious and brief. Short sentences, no hype, no exclamation marks. "Solved", not "Awesome!!".
- **Person**: speak to the player as "you"; the game never says "I" or "we".
- **Case**: sentence case everywhere: buttons, titles, chips. "Next puzzle", "Rings and loops".
- **Objectives**: an imperative of five words or fewer that names the piece by the material the player can see: "Free the gold ring", "Take the key off the loop".
- **Wrong moves get no words.** A blocked piece pushes back and springs home; never show an error message, a red flash or "Try again".
- **Numbers**: numerals with tabular figures: "3 / 12", "1:42", "14 moves".
- **No emoji** in UI copy. No currency, prices or rewards language until a product decision adds them.

## Visual foundations

**Colour.** Warm objects on a cool ground. Puzzle materials sit in the orange family; the interface sits in mint and sky blue, so the puzzle stands out without effort.
- Page background `canvas`; cards and sheets `surface`; grouped rows `surface-subtle`; tracks `surface-sunken`; hairlines `line`.
- The gameplay screen is a CSS gradient from `stage-top` to `stage-bottom`, painted behind a transparent 3D canvas.
- Text is `ink`, supporting text `ink-secondary`, captions and counts `ink-muted`. Each token's note lists the backgrounds it is cleared for (4.5:1 or better).
- `sky-*` is the interface's colour: the primary button, links (`sky-700`), focus and selection (`sky-600`). `sky-300` is decoration only.
- `lemon-300`, `amber-*` mean **reward and help**: the completion button, progress fill, the hint dot and the hint glow on a piece. Don't use them decoratively, or they stop meaning anything.
- Collections each own a tint and ink pair: `metal-tint`/`metal-ink`, `rope-tint`/`rope-ink`, `wood-tint`/`wood-ink`, `lock-tint`/`lock-ink`.
- `danger` is only for destructive confirmations such as erasing progress, never for puzzle moves.

**Type.** One family, Plus Jakarta Sans (variable, 200–800), self-hosted from `fonts/` so it works offline in the Android app. Headings are heavy and tightly tracked; body text is medium weight.
- `display` for one word or short phrase per screen ("Solved"); `title` for screen titles; `heading` for sections and the puzzle name; `body` for prose; `body-strong` for the objective; `button` for button labels; `caption` for eyebrows, meta and tool labels; `numeral` for counts, with `font-variant-numeric: tabular-nums`.

**Layout.** Portrait first, 360px design width. Side margins `space-5`; card padding `space-4`; sheet padding `space-6`. Navigation lives in a top bar; the tools (Reset, Undo, Hint) live at the bottom in the thumb zone. Respect the device safe areas.

**Shape.** Generous and soft: buttons, pills, chips and tool discs are `radius-pill`; cards `radius-lg`; sheet tops `radius-xl`; tiles and thumbnails `radius-md`. 3D pieces follow the same rule: every edge is rounded or bevelled.

**Elevation.** Shadows are blue-tinted, never black: `shadow-sm` for things resting on the stage, `shadow-md` for cards, `shadow-lg` for sheets. Primary and reward buttons add a coloured glow (`shadow-primary`, `shadow-reward`); pressed controls swap to `shadow-pressed`.

**Gradients.** Only three places: the primary button, the reward button and the stage. Everything else is flat. No gradient text, no gradient cards.

**Motion and haptics.** Movement is quick and physical.
- UI: `dur-fast`/`dur-base` with `ease-standard`; sheets `dur-sheet`; leaving elements `ease-exit`.
- Pieces: a move past about 70% snaps into place over `dur-fast` with `ease-snap` (a small overshoot); a move released early springs back over `dur-spring-back` with `ease-standard`.
- Solve: the release moment runs `dur-celebrate`, then the completion sheet rises.
- Haptics (Capacitor Haptics): light impact when a piece is grabbed, medium impact on a snap, success notification when the puzzle is solved. Nothing on a blocked move except the push-back.
- Respect "reduce motion": keep snaps and spring-backs, drop camera flourishes and celebration particles.

**States.** Pressed controls scale to 0.96 (tools 0.94) over `dur-press`. Keyboard and switch focus is a 3px solid `focus-ring` outline with a 2px gap, which clears 3:1 on `surface`, `canvas` and both stage colours. Don't disable buttons; explain in place instead.

**Accessibility.**
- Every tappable thing is at least `size-touch-min` (48px); tool buttons are `size-tool` (56px).
- Never colour alone: puzzle status uses an icon and a word, progress shows its count, a hint is shown by motion (pulse and ghost path) as well as the `hint-glow` colour, and selection adds a small lift to the `selection-rim`.
- Icon-only buttons carry an accessible name.

## Iconography

Lucide icons (ISC licence), version 1.81, at 24px with a 2.25 stroke and round caps and joins. In the game use the `lucide-react` package with `strokeWidth={2.25}`, so icons take their colour from the text (`ink` on white discs, `on-primary` on the primary button, `amber-900` on lemon). The `Icons` asset group holds the set in use: reset (rotate-ccw), undo (undo-2), hint (lightbulb), back (chevron-left), settings, sound (volume-2), locked (lock), solved (check), play, objective (target), star and close (x). No emoji, no filled icon styles, no mixing icon sets.

## Logo

There is no logo yet. Until one is designed, set the name "Puzlee" in Plus Jakarta Sans at weight 800 in `ink`, using the `display` or `title` style.

## The 3D look

The full specification, with material presets, lighting rig, plinth, shadows, geometry rules and performance budget, is in **3D materials and lighting**. In short: use only the `mat-*` presets, light every scene with the studio environment, sit every puzzle on the plinth, compute the soft shadow once rather than every frame, and round every edge.

## Not part of Puzlee

The PicaPlay reference is a mood for colour and buttons only. Puzlee doesn't use its coin counters, avatar shop, promo banners, stat cards, tag pills or mascot. Gameplay screens show no timer, score, currency or ads.
