# VG Cup team draw (`/tv`, `/teamsettings`)

Date: 2026-12-12 · Status: approved ("build, commit, live") · Mockup: `2026-12-12-team-draw-mockup.html`

## Intent

On stage, draw random teams of 6 from the VG Cup players and show each pick on a TV. The crowd watches each name land,
one category at a time. Expect about 3–4 teams, but the count is open.

## Decided by the user

- One team = 1 each of Low Int Men, Low Int Women, High Int Men, High Int Women, Advanced, Legends Women.
- Picks are revealed **one category at a time** (slot-machine reel).
- **Replace** a specific player: the new pick comes from the same category.
- **No fixed number of teams.** Keep drawing until there are enough.
- Firebase, two pages: `vgcup.online/tv` (display only) and `vgcup.online/teamsettings` (operator).
- Login: an ATMOS (atmos1) username and password, no Google sign-in. (First asked for a passcode; changed on 12 Dec.) The UI is in English.
- Player list: `Players.xlsx` merged into one sheet, `Category | Number | Name` (both days, one row per person per category).

## Approaches

1. **Static pages in this repo + Firestore SDK, like `check-in.html` (chosen).** Same hosting, brand and login pattern; live sync.
2. One page on a laptop with no Firebase. Faster, but the user asked for Firebase and two pages.
3. Hand the draw to ATMOS. It changes the running system mid-event.

## Design

- **Data:** one doc, `pklmng-event-pages/vgcup2026/media/teamdraw` (the ATMOS rules already allow public read and `licensed()` write there, so no rule change):
  `{ pool: {cat: [names]}, file, uploadedAtMs, teams: [{ slots: {cat: name|null} }], spin: {id, team, cat, name, replace} | null, show: 'draw'|'all' }`.
  The operator page computes each change and writes the whole doc. There is one operator, so last write wins.
- **Login:** username → `<username>@picklemanage.app` with email/password, like check-in. Any active ATMOS account can save.
- **Draw rules:** a player is in at most one team. Replace: the old name goes back to the pool and is left out only of that
  slot's re-draw. A new team can start only when the last one is full and every category still has someone left.
  The most teams possible = the smallest category (Legends Women, 14). Random numbers come from `crypto.getRandomValues`.
- **TV:** shows the team being drawn (6 rows), with finished teams beside it. A new `spin.id` plays a 4 s reel on that row.
  A TV that opens mid-draw shows the current state with no spin. Clocks are not compared. "Show all teams" puts every team in one grid.
- **Operator:** sign in → upload the .xlsx (shows counts, saves only valid files) → "Start Team N" / "Draw: <category>"
  (locked for 4.5 s while the TV spins) → Replace (with inline confirm) on any filled slot → Show all teams / Back to draw → Reset (with confirm).
- `?demo` on both pages: no Firebase; the state lives in this browser (localStorage), so two tabs can be tested.

## Left to the builder

Layout details beyond the mockup; error copy.

## Added 12 Dec: sound and delete team (decided by the user)

- **Delete team:** any team, full or not, with an inline confirm. Its players go back to the pool and can be drawn again.
  Later teams move up one number (Team 3 becomes Team 2). `deleteTeam(state, i)` in the logic module.
- **Sound on the TV:** game-show / slot-machine style, made with Web Audio in `teamdraw-sound.js` (no audio files).
  Ticks follow the reel and slow down with it, a bell plays when a name lands, and a fanfare plays when a team is complete
  and on "Show all teams". Browsers allow sound only after a click, so the TV shows "Click anywhere to turn on sound"
  until it is clicked once.
- **Sound on/off** is on the operator page (`state.sound`, default on).
