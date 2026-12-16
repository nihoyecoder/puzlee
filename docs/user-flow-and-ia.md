# Puzzle Rot: user flow and information architecture

Visual version (whiteboard, drawn before the 14 Dec 2026 update): https://claude.ai/artifact/HHvdDfdHJrio2go2ME17Vy

## 1. Getting into a level

1. **Open Puzzle Rot** → **Pre-load** (the launch screen with a loading bar, "Loading... 23%", in its button's place, while the game loads) → **Launch** (the bar finishes, then "Let’s Solve" takes its place; every time, first-time players included; decision of 12 Dec 2026). It waits for the player: no timer, no tap-anywhere. No tutorial, no sign-up.
2. **Let’s Solve** → **Home** (a short fade; instant with reduce motion).
3. From Home:
   - **Play** → the current level starts (later: resumes exactly where the player left it). Its spoken name is "Play Level N"; the chest above it shows the level.
   - **The bell** → the launch news sheet (only while sign-up is open; see section 4).
   - Settings has no button for now: the bell took its place in Figma (14 Dec 2026). It comes back when there is something to set.
   - *Stage map and Level list* (Stage map → pick a stage → Level list, Levels 1 to 10, Boss at 10) still belong in the game, but Home doesn't link to them; their entry point waits for the stage map design.
4. Every route ends at **Level starts**, with the objective shown in one line.

## 2. Inside a level

1. **Gameplay screen**: drag pieces, orbit, zoom. Nothing asks for anything while a puzzle is on screen. The bell in the top bar opens the launch news sheet only if the player taps it (while sign-up is open), and never shows a dot here.
2. **Solved?**
   - No → push-back on blocked moves, Reset, Undo, Hint (one tap plays the next move) → keep exploring.
   - Yes → **Release moment** (the piece slides free) → **Solve sheet**: Solved, Level N, Time · Moves · Hints; sometimes the launch nudge card; **Replay** · **Next level**.
3. **Next level**:
   - The next level opens. Levels 2 and 3 aren't built yet: they show "Coming soon" over an empty plinth, with Back to Home.
   - After the demo's last level (Level 3) the **End of demo sheet** replaces the solve sheet.
4. **Boss Level?** (full game)
   - No → the next level unlocks → Level starts.
   - Yes → **Stage complete**, next stage unlocks → back to the Stage map.

## 3. Information architecture

| Screen | Holds | Reached from |
| --- | --- | --- |
| Pre-load | The launch screen with the loading bar ("Loading... 23%") where the button goes | App launch, while the game loads |
| Launch | The Puzzle Rot logo on a soft shadow, "Move, Solve and Unlock / real 3D puzzles.", the loading bar until the game has loaded, then Let’s Solve | App launch, every time |
| Home | Small logo, the launch-news bell (while sign-up is open), the Level 1 chest on its plinth, Play | Launch → Let’s Solve; Back from gameplay |
| Stage map | One card per stage; progress such as 3 / 10; locked stages say what opens them | Not linked yet (waits for its design) |
| Level list (one stage) | 10 level cards: number, name, difficulty; status Solved / New / Locked; Level 10 is the Boss Level | Stage map |
| Gameplay screen | Top bar (Back, "Stage 1 · Level 1" over the level's name, the launch-news bell while sign-up is open); objective pill; 3D puzzle on its plinth; tools Reset, Undo, Hint | Home → Play, Level list, Next level |
| Coming soon level | Top bar ("Stage 1 · Level 2", "Coming soon") over an empty plinth; no objective, no tools | Next level, while the level isn't built |
| Hint (overlay) | One tap: the next move plays, the tile gliding to its place | Gameplay → Hint |
| Solve sheet | Solved, Level N; time, moves and hints used; the launch nudge card (sometimes); Replay; Next level | Gameplay, when solved |
| End of demo sheet | You beat the demo!; Stage 1 progress; the launch news form inline; Replay a level | Gameplay, when Level 3 is solved |
| Launch news sheet | Email, consent, Notify me at launch, Not now; then You’re on the list! with the address and Change it, Back to puzzles, Share | The bell (Home, puzzle screen), solve-sheet card, locked level sheet |
| Locked level sheet | Unlocks at launch (or The Boss Level unlocks at launch); Notify me at launch; Keep playing | Stage map, a level past the demo (not built yet) |
| Solution replay | Plays the verified solution; pause, step, close | Later |
| Boss Level extras | Boss intro before Level 10; Stage complete screen; next stage unlocks | Level 10 only |
| Settings | Sound, vibration; reduce motion, tap-to-select; reset all progress (with confirm); about and licences | Nothing for now: the bell took its button's place (14 Dec 2026) |

**Saved on the phone, no account:** progress per level, the exact state of an unfinished level, hints used, settings, and launch news (the address once signed up, whether the solve-sheet card and the bell's dot have been seen).

**Not in version 1:** accounts, shop, ads, leaderboards. Later: daily puzzle, sharing the release moment.

## 4. Launch news (the email list)

The ask for an email, to hear when the game launches on Android. Built from Figma, **off on the live site until an email service is chosen** (decision log, 14 Dec 2026). While off, nothing below shows. `?preview` in the address turns it on for review and sends nothing.

- **Where it can be asked:** the bell on Home (one small dot after the first solve, until opened) and in the puzzle screen's top bar (no dot there), the card on the solve sheet, the end of demo sheet (inline form) and the locked level sheet. Never asked during play: the puzzle screen's bell waits to be tapped.
- **The solve-sheet card** shows once: after a solve of Level 2 or later, never after a hint-heavy (2+ hints) or reset-heavy (3+ resets) solve.
- **The form:** email only; the consent box starts unticked; a privacy link; an easy "Not now". "Notify me at launch" stays disabled until the email is valid and the box is ticked.
- **After signing up:** the address goes straight onto the list (no confirmation email), the done sheet shows it back with "Change it", and the game stops asking: the bell opens the done sheet and the card becomes a thank-you.

## Open questions (current best guesses)

- Is each stage one collection, such as Rings and loops? *Guess: yes, one stage teaches one mechanism, easier to harder.*
- After all 3 hint steps, can a player move on to the next level? *Guess: yes, and the stuck level stays open to finish later.*
- ~~On launch, open Home or go straight back into the current level?~~ Decided 12 Dec 2026: Launch → Home, with Play as the main button.
- Where does the Stage map open from? *Waits for the stage map design (Figma's note suggests a Stages button next to Play).*
- Which email service keeps the launch list?
- Where does Settings open from once it has something to set (sound, vibration)? *Guess: a button next to the bell on Home, as Figma's Home note says.*
