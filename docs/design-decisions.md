# Puzzle Rot — Design Decisions

Running log of confirmed product and gameplay decisions. Newest first.

## 2026-12-16 — Hint is one tap
Owner: "when someone hits hints" the piece should "move to the desired place at one time". One tap on Hint now finds the next move and plays it: the tile glides to its place. The glow (tap 1) and outline (tap 2) steps are gone. Each tap counts as one hint and one move. When no way on is found, Hint still suggests Reset (a dot on Reset; tapping Hint again resets). This replaces the 3-step hint in the earlier entries.

## 2026-12-15 — Play sits higher, and stays full width
Owner: "play button slight up … hugged or this is good". Play (and "Let’s Solve", so the two line up across the fade) now sits 40px above the bottom instead of 24px: easier for a thumb, clear of the phone's gesture bar. It stays full width, not hugged: it is the screen's one main action, and a full-width button is the biggest, easiest target. Hug-width buttons suit secondary actions placed side by side.

## 2026-12-14 — The bell shows on the live site, with a dummy form
Owner: "add it now … on live", then "the bell opens 47:336 … make a dummy as of now". The bell now shows everywhere and opens the launch news sheet as drawn. While sign-up is off, the form is a dummy: a note says "Sign-up isn’t open yet, so nothing is sent.", nothing is saved, and after "Notify me at launch" the sheet says "Thanks! Sign-up opens soon" (never "You're on the list!"). The bell shows no dot. The solve-sheet card, end of demo form and locked sheet stay off until an email service is connected. This replaces "shows only while sign-up is on" from the entry below.

## 2026-12-14 — The bell takes Settings' place; a loading bar on the pre-load screen
From the owner, later the same day: "instead of settings use notification icon" (Figma: Home 45:323 and its bell 55:533, puzzle screen top bar 45:335, launch news sheet 47:336), and a reference image for the loading bar.

- **The bell replaces Settings.** It is now a plain white icon button (Figma 55:533; the wood-tint version is gone), top right on Home and in the puzzle screen's top bar. A tap opens the launch news sheet.
  - It follows the launch-news switch: it shows only while sign-up is on (`?preview` today). On the live site the puzzle screen's top bar keeps an empty space where it goes, so the title stays centred. It appears on the live site once an email service is connected.
  - Its dot (after the first solve) shows on Home only. In the puzzle screen the bell just waits to be tapped, so nothing asks while a puzzle is on screen. Opening it anywhere clears the dot.
  - **Settings has no button now.** It was a placeholder ("coming in a later milestone"). The screen stays in the code for when it has something to set, and its Launch news button is gone. This replaces "Settings stays in the puzzle screen's top bar" from the entry below.
- **Loading bar on the pre-load screen** (owner's reference image; not in Figma yet): "Loading... 23%" over a dark wood bar with a golden fill, in the button's place. At 100%, "Let’s Solve" takes its place.
  - It shows real progress, not a timer. The first 90% is the game's code downloading, measured byte by byte. The last 10% is the fonts and the pictures of the launch screen and Home, so Home is complete when it opens. If something is still missing after 10 seconds, the bar finishes anyway.
  - If the game can't load (no connection), a short message replaces the bar, so the bar never sits stuck.
  - Labels in RocknRoll One use "..." rather than "…", because the font draws "…" at mid-height. "Sending…" on the sign-up button changed too.

## 2026-12-14 — Puzzle Rot: new name, Home as drawn, revised solve sheet, launch news off until connected
From the Figma update (section "Launch updates CTA · revised", node 45-322; Launch 20-239; Pre-load 40-244) and the owner's answers.

- **Name: Puzzle Rot.** It replaces Puzzme everywhere players see it: tab title, logo, screen-reader names. The repo, the npm package and the saved keys keep "puzlee" (`puzlee.progress.v1`; the new `puzlee.launchNews.v1` uses the same prefix).
- **The logo is now a picture** (Figma's badge with two rings), on Launch with the ribbon "The good kind of brain rot." and the tagline "Move, Solve and Unlock / real 3D puzzles.", and small in the Home header.
- **Pre-load screen**: the launch screen without its button, written straight into index.html so it shows while the game loads. Its display font is preloaded, so the tagline never flashes in another font.
- **Home, as drawn** (owner's choice): small logo, the launch-news bell, the Level 1 chest on its plinth, and one button, **Play**.
  - "Rate us" and Settings are off Home. Settings stays in the puzzle screen's top bar.
  - Figma's note suggests a Stages button as the second button; it waits for the stage map design.
  - Before the first solve nothing competes with Play. After it, the bell shows one small dot until it is opened.
- **Puzzle screen top bar**: "Stage 1 · Level 1" over the level's name, "Free the Arrow". Nothing about launch news while a puzzle is on screen.
- **Solve sheet, revised**: "Solved" with "Level N" under it; Time, Moves, Hints in left-aligned tiles; "Replay" (text button) above **"Next level"** (reward, the main action).
  - **"Target: 13" is no longer shown.** The revised sheet has no target line, so this replaces the 13 Dec decision to show it under Moves. 13 stays the level's target in the spec and the solver.
  - "Play again" and "Home" become "Replay" and "Next level". Back in the top bar still goes Home.
- **Levels 2 and 3 are blank for now** (owner). "Next level" opens Level 2: its top bar ("Stage 1 · Level 2", "Coming soon") over an empty plinth, no objective, no tools. Back goes Home, and Home's Play keeps starting Level 1 until Level 2 is built. Level 3 is the same.
- **The demo is Stage 1, Levels 1 to 3.** Solving Level 3 will show the end of demo sheet instead of the solve sheet.
- **Launch news (the email list) is built but off on the live site until an email service is chosen** (owner: "decide later").
  - While off: no bell, no solve-sheet card, no sheets. Nobody can be told "You're on the list!" when nothing was saved.
  - `?preview` in the address turns it all on for review. Nothing is sent, each form says so, and preview sign-ups last only for that browser tab, never in the real saved data. `?preview&sheet=news|done|locked|boss|demo-end|solve` opens one sheet over Home.
  - Built from Figma: the launch news sheet (form and done), the end of demo sheet, the locked level sheet (normal and Boss), and the solve-sheet card.
  - Rules from the Figma notes:
    - email only; the consent box starts unticked; a privacy link; an easy "Not now";
    - the button stays disabled until the email is valid and the box is ticked;
    - no confirmation email; the address is shown back with "Change it";
    - after signing up, stop asking: the bell opens the done sheet and the card becomes a thank-you.
  - The solve-sheet card shows once, after a solve of Level 2 or later, never after a hint-heavy (2+ hints) or reset-heavy (3+ resets) solve. Figma gives no numbers: these thresholds are ours (`NUDGE` in `src/systems/launchNews/launchNews.js`).
  - **Disabled buttons, for forms only.** An addition: the Button component had no disabled state, and components.md said "don't disable buttons". Disabled dims to 45% and stays focusable; pressing it moves focus to what's missing. It needs a proper design in Figma.
  - Privacy page added (`public/privacy.html`). It is true to today (nothing collected yet) and must name the email service before sign-up opens.
  - The locked level sheet has no entry point until the stage map exists.
- **Open:**
  - Which email service. Then: write and test `submitSignup` for it, set `SIGNUP_URL`, name the service on the privacy page, add a contact line.
  - Designs still missing: the disabled button, the ticked consent box, the "You're on the list" thank-you card.
  - Home art for later levels (the chest says LEVEL 1).
  - The stage map, and with it where the locked level sheet opens from.

## 2026-12-13 — Level 1: keep Target 13; hints, tools and the completion sheet
- **Target stays 13** (owner, after Phase 2). It counts each drag of the saved route as one move, and some of those drags take two fingers.
- **The completion sheet shows "Target: 13" under Moves.**
  - It comes from the Level 1 spec, so it is an exception to "no par" in docs/components.md.
  - It is information, not a grade: no stars, no colours for over or under.
- **Level 1's sheet buttons are "Play again" (reward) and "Home" (secondary).** "Next puzzle" and "Watch the solution" wait until Level 2 and a solution replay exist.
- **Hints count once per 3-tap sequence**, and Undo or Reset never take them back.
- **If no hint is found, the hint suggests Reset.** From the start, the saved route always works.
- **Reset can be undone:** Undo right after a Reset brings the last state back.

## 2026-12-13 — Level 1 is "Free the Arrow": free-sliding tiles in a 101 mm tray
Spec: `docs/puzzles/level-01-free-the-arrow.md`. It replaces "The Hook", which was dropped because its reference video turned out to be AI-generated.

- **Rules of play: no guided rails for this level.** It is an exception to the "guided, not free physics" rule.
  - Tiles slide and turn freely inside the tray, with real 2D collisions. Pure geometry: no physics engine, no Rapier, fully deterministic.
  - One finger near a tile's middle slides it. Near either end (the outer quarter), it turns the tile about its centre. A two-finger twist also turns it, and the mouse uses the same end-grab rule.
  - A tile that hits something stops at the last valid position and slides along walls and other tiles. It moves in checked steps of at most 0.5 mm or 1°, so nothing can tunnel through anything.
  - A soft resistance cue plays when a tile is blocked. There are no error messages.
  - With the arrow upright over the slot, dragging it down slides it out and plays the solve snap (sound + vibration).
  - A move is one drag that changed a tile by more than 0.5 mm or 2°. The move count shows only on the completion sheet.
  - Camera: top-down with a slight tilt, pinch to zoom, double-tap to reset. Orbiting is limited to a small tilt range so dragging tiles never fights the camera.
- **Tray 101 mm, not the measured 98 (+3%).**
  - At 98 mm the real puzzle's solution is impossible in our model. The two "turn together" steps have no room, even at the loosest allowed gap (0.2) and corner radius (2.0).
  - At 101 mm both steps open with the spec's gap 0.3 and corner radius 1.5, and there is room for a finger on a phone.
  - The tiles stay exactly as measured (71 × 20 and 71 × 18.5). The exit slot stays at x 41.0–60.5 from the left wall, where the final upright layout puts the arrow.
  - Evidence: `npm run check:angles`.
- **Fallback:** if the full solver can't find the video's solution at 101 mm, try 100 mm with gap 0.2 and radius 2.0. If neither works, stop and rethink the level.
- **Either ending counts.** The level is solved when the arrow fully leaves the tray, wherever the oranges are. That includes "orange on top": one orange lying flat above the upright arrow, which the real puzzle allows too. Hints teach the video's route. The Target move count is the shortest route the solver finds to either ending. The solver found no route to "orange on top" (from the pinwheel it's unreachable, `npm run check:endings`), so in practice Target comes from the video's route.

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
