# Puzzle Rot UI components


## Button

The pill button for screen-level actions: starting a puzzle, moving to the next one, opening the solution replay. Puzzle moves are never buttons: players drag the pieces.

**Variants**
- `primary`: the glossy deep-brown pill (`brown-700` 0% → `brown-800` 32–62% → `brown-900` 100%, label in `on-primary`, glow `shadow-primary`). A white gloss sits on top: 14px in from each side, 3px from the top, 24px tall, white 50% fading to 0. At most one per screen, for the thing the screen is for: "Let’s Solve", "Play", "Notify me at launch".
- `reward`: the lemon-to-amber pill (`lemon-300` → `amber-400` → `amber-600`, label in `amber-900`, glow `shadow-reward`). Only on the solve sheet, and then it replaces primary as that screen's one main action: "Next level".
- `secondary`: white pill on `surface` with `shadow-sm`, label in `ink`. Every other action: "Watch the solution", "Level select".
  - **Warm** (`warm` prop → `.pz-btn-secondary.is-warm`): `wood-tint` fill, `ink` label, shadow 0 1px 2px and 0 2px 6px in rgba(92,58,4,.35); pressed takes `surface-sunken` with `shadow-pressed`. No screen uses it right now (it was "Rate us" on the old Home).
- `text`: `amber-800` label, no fill, 48px tall; pressed shows a `brown-50` fill. Low-stakes actions: "Replay", "Not now", "Share with a friend".

**States**: pressed scales to 0.96 over `dur-press` and swaps the glow for `shadow-pressed`; focus draws a 3px `focus-ring` outline 2px outside the pill. Don't disable buttons; leave them enabled and explain in place.
- **Disabled (forms only)**: the one exception, from the Figma note on the launch news form: "Notify me at launch" stays disabled until the email is valid and the consent box is ticked. `disabled` dims the button to 45% with no glow and sets `aria-disabled`; it stays focusable, and pressing it moves focus to whatever is missing (the field, then the box). A screen-reader line says why. Not drawn in Figma yet: the 45% is a stand-in until it is designed.

**Sizes**: 56px tall (`size-button`), 28px side padding, `button` type style (RocknRoll One 17/22, weight 400 only). Use `pz-btn-block` for full width: on Launch and Home that is 320px at a 360px screen.

**Copy**: verb first, sentence case, one to three words, no exclamation marks.

**React implementation** (`src/components/ui/Button.jsx`): `<Button variant="primary|reward|secondary|text" icon={...} block warm disabled type="submit" onPress={...}>Label</Button>`. Other props (such as `aria-label`) pass through to the `<button>`. The consumer provides the label, the handler and an optional leading icon. Fire a light haptic tick on press.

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

**Icon button**: a 48px white disc (`size-touch-min`, `surface`, `shadow-sm`, icon in `ink`) for Back and the launch-news bell in the top bars. It has no visible label, so it must have an `aria-label`. Pressed: `surface-subtle` with `shadow-pressed`, scaled to 0.94.
- **Dot** (`dot` prop): the tools' 14px lemon dot, ringed in `canvas`, at the top right. Something new: the bell on Home shows it after the first solve until the bell is opened (on Home or in the puzzle screen). Say it in the label too ("Launch news, new").

**Focus**: a 3px `focus-ring` outline 2px outside the disc.

**React implementation**: `<ToolButton icon={RotateCcw} label="Reset" ready={false} active={false} onPress={...} />` and `<IconButton icon={ChevronLeft} label="Back" dot={false} onPress={...} />` (`src/components/ui/`). The consumer provides the icon, label, state and handler.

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

## LaunchScreen

The first screen, every time the app opens (Figma "Launch" 20:239): the logo over its soft shadow, the tagline, and one button at the bottom, "Let’s Solve". It waits for the player: no timer, no tap-anywhere.

**Loading bar** (from the owner's reference image, 14 Dec 2026; not drawn in Figma yet): while the game loads, the button's slot holds "Loading... 23%" over a bar. At 100%, "Let’s Solve" fades in in its place, so nothing moves.
- Label: RocknRoll One 15/20 in `brown-800`, centred, `space-3` above the bar. Use three full stops, not "…": RocknRoll One draws "…" at mid-height.
- Bar: 272px wide (never wider than the screen allows), 20px tall, `radius-pill`. The track is `brown-700` with a soft inner shadow at the top; the fill is a gradient from `amber-400` to `amber-600` with a light top edge. The fill eases to each new value over `dur-base`; with Reduce motion it jumps.
- It measures real loading (`src/systems/boot/bootProgress.js`). The first 90% is the game's code downloading, byte by byte, through a script that `tools/bootProgressPlugin.js` adds to the built page. The last 10% is the two fonts and the pictures of the launch screen and Home. If something is still missing after 10 seconds, the bar finishes anyway.
- The pre-load screen in `index.html` (Figma "Pre-load Screen" 40:244) is this screen with the bar at 0%, shown before any of the game's code runs.
- If the code can't load (no connection), the bar gives way to "Couldn’t load the game. Check your connection, then reload the page." (RocknRoll One 15/20, `ink-secondary`).
- Screen readers: the bar is a `progressbar` named "Loading the game", and the screen is `aria-busy` until the button shows.

## GameplayScreen

The layout of every puzzle screen, portrait first. The puzzle owns the middle of the screen. The UI keeps to two thin bands: navigation at the top, tools at the bottom where the thumb reaches.

1. **Stage**: the whole screen is a CSS gradient from `stage-top` to `stage-bottom`. The 3D canvas sits on top of it with a transparent background, so the gradient costs nothing to render.
2. **Top bar** (Figma "Top bar"): Back icon button left, the launch-news bell right (Figma 45:335), and in the centre the stage and level in `caption`/`ink-muted` ("Stage 1 · Level 1") over the level's name in `heading` (RocknRoll One 20/26, 400): "Free the Arrow". A level that isn't built yet says "Coming soon". Side margin `space-3`, `space-2` between the parts, top `space-4` plus the device's safe area.
3. **Objective**: the `ObjectivePill`, centred, `space-4` under the top bar.
4. **Puzzle**: the plinth and puzzle are centred in the remaining space. The camera may orbit and zoom, but within limits, so the plinth never leaves the screen.
5. **Tools**: Reset, Undo and Hint `ToolButton`s, centred with `space-8` gaps, `space-8` above the bottom safe area.

Rules:
- Nothing else goes on this screen during play: no timer, move counter, currency, banner or launch-news ask. The bell only waits to be tapped: it never shows its dot here.
- One finger on a piece moves it; one finger on empty stage orbits the camera; pinch zooms; double-tap resets the view (decision log, 27 Nov 2026).
- When the puzzle is solved, play the release moment (`dur-celebrate`), then raise the `CompletionSheet`.
- The preview's puzzle art is a placeholder render.

## CompletionSheet

The solve sheet: the bottom sheet that rises after a puzzle's release animation (Figma "Level 2 Solve · revised"). It confirms the solve and offers the next step.

- `surface` sheet with `radius-xl` top corners and `shadow-lg`, rising over `dur-sheet` with `ease-standard`. The solved puzzle stays visible above it. Padding 12 / 24 / 32, `space-4` between the parts.
- From the top: the grabber (40 × 5, `surface-sunken`); "Solved" in `display` with "Level N" under it (Plus Jakarta Sans 16/24 at 500, `ink-muted`, `space-1` apart); three stat tiles in a row.
- Stat tile (Figma "Stat tile"): `surface-subtle`, `radius-md`, padding 12 / 16, left-aligned: the value in RocknRoll One 20/26 at 400 over the label in `caption`/`ink-muted`, `space-1` apart. Time, Moves, Hints.
- Then, sometimes, the launch nudge card (see Launch news below).
- Actions, `space-1` apart: `text` "Replay" above `reward` "Next level" (the one main action, so the ask never blocks progress).
- Stats are a record, never a score: no stars, grades or "par". (Level 1 showed "Target: 13" under Moves until the revised sheet, 14 Dec 2026.)
- Haptics: success pattern when the sheet arrives. No confetti over the puzzle; celebration belongs in the release moment.

**React implementation**: `<CompletionSheet subtitle="Level 2" stats={[{ label, value }]} extra={card}>` with the action `Button`s as children, in screen order (`src/components/CompletionSheet.jsx`).
- It marks itself `data-hud="bottom"`, so the camera glides to frame the solved puzzle above it.
- Focus moves to "Solved" (no focus ring: the title isn't a button).
- "Next level" opens the next level even if it isn't built yet: Levels 2 and 3 show "Coming soon".
- After the demo's last level (Level 3) the end of demo sheet takes its place.

## Launch news

Everything that asks for an email to hear when the game launches on Android (Figma section "Launch updates CTA · revised"). **Off on the live site until an email service is chosen**: while off, none of it shows. `?preview` in the address turns it on for review: it works but sends nothing, and each form says so. `?preview&sheet=news|done|locked|boss|demo-end|solve` opens one sheet over Home.

**Sheet over the screen** (`src/components/ui/Sheet.jsx`): the launch-news sheets open over whatever screen is up. A modal bottom sheet: same look as the solve sheet, with the screen behind dimmed by `scrim`. Escape, the back gesture or a tap on the dimmed area closes it, and focus goes back to what opened it.
- `SheetHeading`: a 64px round badge with a 28px icon, the title in `title` (RocknRoll One 28/32), then a body line in `body`/`ink-secondary`, `space-2` apart, centred. Badge colours: bell in `amber-800` on `surface-subtle` (launch news), check in `amber-800` on `amber-50` (done), star in `amber-900` on `amber-400` (end of demo), lock in `ink-muted` on `surface-sunken` (locked).

**Bell** (`src/components/launchNews/LaunchNewsBell.jsx`): a white icon button with the Bell icon, top right on Home (Figma 55:533) and in the puzzle screen's top bar (Figma 45:335), where Settings used to be. A tap opens the launch news sheet (Figma 47:336), or the done sheet once on the list. Always shown. While sign-up is off the form is a dummy: a note says nothing is sent, nothing is saved, and it ends on "Thanks! Sign-up opens soon" (Back to puzzles, Share) instead of the done view. No dot while off. Spoken name: "Launch news", "Launch news, new" (with the dot, Home only) or "Launch news: you’re on the list".

**Launch news sheet** (Figma "Launch news sheet", "· done"): opened by the bell, the solve-sheet card and the locked sheet.
- Form: "Get launch news", the email field, the consent row, `primary` "Notify me at launch" (disabled until the email is valid and the box is ticked), `text` "Not now".
- Done: "You’re on the list!", the address shown back ("We’ll email you@example.com when…"), the small `amber-800` link "Wrong email? Change it" (back to the form, address filled in), `primary` "Back to puzzles", `text` "Share with a friend" (the phone's share menu, or the link copied). No confirmation email.

**Email field** (Figma "Email field"): label "Email" (13/18, 700, `ink`); a 56px box in `surface-subtle` with a 1.5px `line` border, `radius-md`, the Mail icon in `ink-muted`, placeholder "you@example.com" in `ink-muted`, typed text in `ink`. `type=email`, `autocomplete=email`. Focus: the 3px `focus-ring` around the box.

**Consent** (Figma "Consent"): a 22px box (2px `ink-muted` border, radius 6) that starts unticked, then "Email me launch news and the odd playtest invite. Unsubscribe anytime." and an underlined `amber-800` "Privacy policy" link (opens `privacy.html` in a new tab). Tapping anywhere on the row ticks it. Ticked: `brand` fill with a white tick (not drawn in Figma yet).

**Launch nudge card** (Figma "Launch nudge"): on the solve sheet, a `surface-subtle` card (`radius-lg`, padding 12 / 16): bell in `amber-800`, "Want more puzzles?" (16/22, 700) over "Get launch news by email." (`caption`, `ink-secondary`), and "Notify me" (13/18, 700, `amber-800`). The whole card is one button.
- Shown once, after a solve of Level 2 or later, never after a hint-heavy (2+ hints) or reset-heavy (3+ resets) solve, never to someone on the list (`shouldShowNudge` in `src/systems/launchNews/launchNews.js`).
- Once the player is on the list it turns into a thank-you: check icon, "You’re on the list", "We’ll email … at launch." The same card replaces the form on the end of demo and locked sheets (not drawn in Figma yet).

**End of demo sheet** (Figma "End of demo sheet"): replaces the solve sheet after Level 3. Star badge, "You beat the demo!", the Stage 1 progress bar, then the form inline (one tap fewer), with `text` "Replay a level". Already on the list: the thank-you card, `primary` "Share with a friend". Sign-up off: only "Replay a level".

**Locked level sheet** (Figma "Locked level sheet"): for a tap on a level past the demo on the stage map. Lock badge, "Unlocks at launch" ("The Boss Level unlocks at launch" for the Boss Level), `primary` "Notify me at launch" (opens the launch news sheet), `text` "Keep playing". Already on the list: the thank-you card and one "OK". No entry point until the stage map is built.

## MaterialPresets

Every 3D material in Puzzle Rot, rendered live with the game's studio lighting on the plinth material. Shows a saved still if WebGL is unavailable.

- Use only these presets for puzzle pieces; each maps to a `mat-*` colour token plus the metalness and roughness given in its usage note and in the 3D materials and lighting section.
- Metals (gold, brass, aged brass, warm silver, copper) are for rings, loops, keys, chains and frames. Woods are for interlocking blocks and handles. Rope is for strings and loops. Lacquer is only for small beads and stoppers.
- Give the piece the player must free or move a different material from the fixed frame (gold ring on an aged-brass frame), so the objective's words and the object agree.
- The preview loads three.js r159's plain-script build because a preview can't import modules. The game itself uses `three` from npm through React Three Fiber.
