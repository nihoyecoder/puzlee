# Puzlee: user flow and information architecture

Visual version (whiteboard): https://claude.ai/artifact/HHvdDfdHJrio2go2ME17Vy

## 1. Getting into a level

1. **Open Puzlee.**
2. **First time?**
   - Yes → Stage 1, Level 1 starts at once. No tutorial, no sign-up.
   - No → **Home**.
3. From Home:
   - **Continue** → the saved level resumes exactly where the player left it.
   - **Stages** → **Stage map** (one card per stage) → pick a stage → **Level list** (Levels 1 to 10, Boss at 10) → pick an unlocked level.
   - **Settings**.
4. Every route ends at **Level starts**, with the objective shown in one line.

## 2. Inside a level

1. **Gameplay screen**: drag pieces, orbit, zoom.
2. **Solved?**
   - No → push-back on blocked moves, Reset, Undo, Hint in 3 steps → keep exploring.
   - Yes → **Release moment** (the piece slides free) → **Completion sheet**: Next level · Watch the solution · Play again.
3. **Boss Level?**
   - No → the next level unlocks → Level starts.
   - Yes → **Stage complete**, next stage unlocks → back to the Stage map.

## 3. Information architecture

| Screen | Holds | Reached from |
| --- | --- | --- |
| Home | Continue (current level), Stages, Settings | App launch (after first time) |
| Stage map | One card per stage; progress such as 3 / 10; locked stages say what opens them | Home → Stages |
| Level list (one stage) | 10 level cards: number, name, difficulty; status Solved / New / Locked; Level 10 is the Boss Level | Stage map |
| Gameplay screen | Top bar (Back, stage and level, Settings); objective pill; 3D puzzle on its plinth; tools Reset, Undo, Hint | Level list, Continue, first launch, Next level |
| Hint (overlay) | 1. Highlight the piece to grab · 2. Ghost of the next move · 3. Play the move | Gameplay → Hint |
| Completion sheet | Solved, with moves, time and hints used; Next level; Watch the solution; Play again | Gameplay, when solved |
| Solution replay | Plays the verified solution; pause, step, close | Completion sheet |
| Boss Level extras | Boss intro before Level 10; Stage complete screen; next stage unlocks | Level 10 only |
| Settings | Sound, vibration; reduce motion, tap-to-select; reset all progress (with confirm); about and licences | Home or gameplay top bar |

**Saved on the phone, no account:** progress per level, the exact state of an unfinished level, hints used, and settings.

**Not in version 1:** accounts, shop, ads, leaderboards. Later: daily puzzle, sharing the release moment.

## Open questions (current best guesses)

- Is each stage one collection, such as Rings and loops? *Guess: yes, one stage teaches one mechanism, easier to harder.*
- After all 3 hint steps, can a player move on to the next level? *Guess: yes, and the stuck level stays open to finish later.*
- On launch, open Home or go straight back into the current level? *Guess: Home, with Continue as the main button.*
