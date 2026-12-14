# VG Cup 2026 event page

Date: 2026-12-07 · Status: built on `staging` · Page: `vgcup2026/index.html` (moved from `index.html` on 2026-12-14) in its own repo (`krqpklmng/vgcup`, GitHub Pages; custom domain to come) · Settings: `config.js`

## Intent

Public page for the **Vice Governor's Pickleball Cup 2026 (VG Cup)**, Dec 11–13. Main user: **players at the venue
on their phones**. They need their next game, its court and est. time, and live scores, fast and readable in sunlight.
Light theme, green brand. Players find their games **by category or by searching their name**.

## Data: what ATMOS already publishes (no new collections)

Read over Firestore REST (`events/firestore-rest.js`, no SDK), from every Firebase project in `config.js`:

| Doc | Used for |
|---|---|
| `pklmng-event-pages/<slug>` | setup (title, venue) + days (sessionId, date) from every instance |
| `pklmng-public-schedules/<session>` | games: `no, cat, t1, t2, startMin`, courts, break |
| `pklmng-public-status/<session>` | per game: `s` called/playing/done, **`c` court**, **`q` queue doc id**, scores, winner |
| `pklmng-public-board/<session>` | standings `groups` + **`playoffs`** (brackets, names only) |
| `pklmng-umpire/<court>` | live points when `matchDocId === q` (already public) |

Admin change (`publicSync` in `src/pages/admin/app.js`): status entries now carry `c` and `q`; the board doc carries
`playoffs` (the TV bracket payload `poTvPayload` + `q` per match). Playoff saves also trigger the sync.

Refresh: only the day whose date is today, only while the tab is visible. Status + board every 30 s, umpire scores
every 12 s while a game is playing, schedule every 3 min. About 25–30 reads a minute per open phone.

## Page

- **Hero**: a drawn court (lines draw in, net rises), "VG CUP" letters, venue from setup. Dates, finals date
  and counts (4 courts, 198 players, 6 categories) are typed in the HTML. A ball plays a **random rally**: serves from either side, drives, lobs, dinks,
  cross-courts, random targets, heights and speeds; points end and a new serve starts. Live ticker of every court on the
  bottom edge. GSAP ScrollTrigger folds the hero away on scroll; anime.js v4 runs everything else.
- **Bar**: tabs (bottom bar on phones), days (Day 1 Fri 11 · Day 2 Sat 12 · Day 3 Sun 13), name search, category chips.
- **Schedule**: your next game (when searching), On court now (called first, playoff games included), Up next grouped
  by est. start time with the break, Finished folded.
- **Scoreboard**: a card per court with live points, serve dot and game clock; standings per category/pool.
- **Playoffs**: brackets per category (R16 to Final, 3rd place when on), live games marked with their court.
- **Rules** (`#rules`): fixed text in `renderRules`, shown even when the event can't load. Days, search and categories
  are hidden there.
- `?demo` (or localhost with an empty `config.js`) shows sample data in the same shapes.
- `prefers-reduced-motion`: no motion. Animation libraries are optional; the schedule loads without them.

## Not done

Hosting the libraries ourselves (they load from jsDelivr), a court number for games that are not yet called (the
scheduler only estimates times), other events (this page is VG Cup only; `/events/<other>` keeps the generic page).

## Results sheet (`results.html`)

Printable, certified results of every finished game (A4 landscape, browser print / Save as PDF). Reads the same docs as
the event page (schedule + status + board, playoffs one row per game) and writes nothing. Settings (title, committee,
category long names, umpires with two line-judge pairs) and the random officials are kept in this browser
(localStorage `vgcup-results-v1`); Export / Import moves them to another computer. Officials never share a name word
(4+ letters, or a one-letter typo) with a player in their game. `?demo` shows sample data with separate settings.
Logic: `results-logic.js`, tests: `node tests/results-logic.test.js`. Design: `docs/superpowers/specs/2026-12-08-results-sheet-design.md`.

## Check-in (`check-in.html`)

Staff page: check players in, give shirts, see who is missing and how many shirts are left. Signed-in only. Unlike the other
pages it uses the Firebase SDK and writes, to `pklmng-vgcup-checkin` (rules live in `picklemanage-v2/firebase/firestore.rules`).
Login: `checkin`. Logic: `checkin-logic.js`, tests: `node tests/checkin-logic.test.js`; Excel reader: `xlsx-read.js`.
Local test: `?emulator=<firestore port>,<auth port>` on localhost.
Design: `docs/superpowers/specs/2026-12-11-checkin-design.md`.

## Team draw (`tv/`, `teamsettings/`)

On-stage random teams of 6 (1 each: Low Int Men, Low Int Women, High Int Men, High Int Women, Advanced, Legends Women).
`vgcup.online/teamsettings` (ATMOS username + password) uploads the player list (.xlsx, one sheet
`Category | Number | Name`) and draws one category at a time; `vgcup.online/tv` shows each pick on a 4 s reel. Doc
`pklmng-event-pages/vgcup2026/media/teamdraw` in `atmos1-de74a` (existing rule: public read, ATMOS accounts write). `?demo` on both pages = this
browser only. Delete team, sound effects (`teamdraw-sound.js`, Web Audio; the TV needs one click to allow sound) and
a sound on/off on the operator page. Logic: `teamdraw-logic.js`, tests: `node tests/teamdraw-logic.test.js`.
Design: `docs/superpowers/specs/2026-12-12-team-draw-design.md`.
