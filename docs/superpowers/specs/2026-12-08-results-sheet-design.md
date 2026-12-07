# VG Cup results sheet (`results.html`)

Date: 2026-12-08 · Status: design approved (mockup OK'd) · Size: small change, one new page

## Intent

The committee needs one printed, certified record of every game result: game no., category, teams, scores,
umpire and line judges with signature columns, and "Certified by" at the end. Today it is a hand-made sheet
(`VICE GOV CUP - GAME SCHEDULE - RESULTS-PGOM.pdf`). The new page makes it **system-generated, professional,
A4 landscape, ready to print**.

Officials are **filled in after the fact**: nobody tracked who actually umpired or judged lines, so the page
assigns them at random. The only rule: an official must never be assigned to a game where they (or someone
with a near-identical name) play. The PDF breaks this today: game 69, umpire *Jon Jelson Masongsong*, player
*Jelson Masongsong*.

## Goals

- Every finished game, scheduled and playoff, one row per game (a best-of-3 playoff gives up to 3 rows).
- Settings (on screen only, never printed):
  - event title and subtitle
  - certifying committee members (name + position, add/remove)
  - category names: each ATMOS short code → printed long name (blank = short code printed),
    e.g. `Legends Men` → `Legends Mens Doubles (45 and above)`
  - umpires, each with **exactly two line-judge pairs** (Pair 1, Pair 2)
- "Randomly assign officials" button:
  - balanced: every umpire gets about the same number of games (least-loaded umpire first, random tie-break,
    games taken in shuffled order)
  - for the chosen umpire, pick Pair 1 or Pair 2 at random; if that pair clashes use the other; if both clash
    (or the umpire clashes) try the next umpire
  - a game with no clash-free option is left blank and marked red on screen (normal black when printed)
  - assignments stay until the button is pressed again
- Print: browser print (Ctrl+P / Save as PDF), `@page A4 landscape`, table header repeated on every page,
  page numbers, "Certified by" signature lines after the last row, generated date/time.

## Non-goals

- Time or court conflicts for officials (fill-in only).
- Saving anything to ATMOS or Firestore; no login.
- A generated PDF file via a library.

## Anti-goals

- An official assigned to a game where they play (or a relative/typo of their name).
- Settings changing by themselves on reload (assignments must be stable).

## Name rule

Normalize (lowercase, strip accents), split into words, keep words of 4+ letters. Two names clash if they share
a word, or two words of 5+ letters differ by one letter (typo). So shared surnames (relatives: Beredo, Suzara,
Apacible, Abas, Masongsong) also clash. Accepted on purpose.

## Approaches

1. **Standalone `results.html` in this repo** (picked): reads the same public Firestore docs as `index.html`
   with `config.js` + `firestore-rest.js`; settings in localStorage with Export/Import JSON to move computers;
   browser print. Cheapest and no change to ATMOS. Trade-off: settings live on one computer.
2. Inside the ATMOS admin, settings in Firestore: shared across devices, but another repo, login, more work for a
   sheet printed once.
3. jsPDF-generated file: exact PDF, but an extra library and harder layout for no better print.

## Data (decided by the builder, check on real data)

- Event + days: same as `index.html` (`pklmng-event-pages/<slug>` on every instance in `config.js`).
- Scheduled games: `pklmng-public-schedules/<session>` (`no, cat, t1, t2`) + scores from
  `pklmng-public-status/<session>` (`a, b, w`, `s === 'done'`).
- Playoff games: `pklmng-public-board/<session>.playoffs`, each match's `games[]` (`s1, s2`) gives one row per
  game with names `a`/`b` and category `bucketName`. Game no.: the status key linked by `q` when present,
  otherwise numbered after the last scheduled game in bracket order (builder's call).
- Category codes for the settings list: every distinct `cat` / `bucketName` found.
- Sort: by game number (digits of `no`, e.g. `M-093` → 93).

## Left to the builder

Page layout details beyond the approved mockup, Export/Import format, empty/loading/error states,
`?demo` sample data (reuse `index.html`'s style).

## Risks

- ATMOS in `D:\PickleManageV2\picklemanage-v2` is not the `staging` build that publishes `q`/`playoffs`; if the
  live instance lacks `playoffs`, playoff rows will be missing. Verify against the live event before printing.
- Earlier games of a best-of-3 may not be linked by `q` to their M-number; fallback numbering covers it.
