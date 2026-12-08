# VG Cup Results Sheet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new `results.html` that prints every finished game of the VG Cup as a certified A4-landscape results sheet, with on-screen settings and random, name-safe officials.

**Architecture:** Pure logic (name rule, officials assignment, rows from published data) lives in `results-logic.js`, an ES module tested with plain Node. `results.html` loads data exactly like `index.html` (`config.js` + `firestore-rest.js`), keeps settings in localStorage, and prints with the browser (`@page A4 landscape`).

**Tech Stack:** Plain HTML/CSS/ES modules, no build, no new dependencies. Tests: `node` (v24, `node:assert`).

**Spec:** `docs/superpowers/specs/2026-12-08-results-sheet-design.md` · approved look: the mockup (layout, column order, fonts, bold winner, red flagged row on screen only).

## Global Constraints

- No new dependencies; no writes to Firestore; no login.
- Columns, in order: No. · Category · Team 1 · Score · Score · Team 2 · Umpire · Signature · Line judges · Signature.
- `@page { size: A4 landscape }`; table header repeats on every page; settings panel never printed.
- Name rule: lowercase, strip accents, words of 4+ letters; clash = shared word, or two 5+-letter words one edit apart.
- Each umpire has exactly two line-judge pairs.
- localStorage key: `vgcup-results-v1`. Every read/write in try/catch; the page works without it.

## Review Focus

1. A team with one name, `'BYE'`, or empty → row still renders, no crash, no clash false-positive (Task 1, 2).
2. Settings with fewer than 1 umpire or a pair with blank names → assign button gives a clear message, no crash (Task 1, 3).
3. Same game number on two days → both rows kept, ordered by day then number (Task 2).
4. Corrupt or foreign JSON on Import → rejected with a message, old settings kept (Task 3).
5. Unfinished games (`s !== 'done'`, no scores) → not printed (Task 2).

---

### Task 1: Name rule and officials assignment

**Files:**
- Create: `results-logic.js`
- Test: `tests/results-logic.test.js`

**Interfaces:**
- Produces:
  - `nameWords(name: string) -> string[]`
  - `namesClash(a: string, b: string) -> boolean`
  - `officialsClash(officials: string[], players: string[]) -> boolean`
  - `assignOfficials(rows: {key: string, players: string[]}[], umpires: {name: string, pairs: [string[], string[]]}[], rand = Math.random) -> {[key]: {umpire: string, judges: string[]} | {flag: true}}`

- [ ] **Step 1: Write the failing tests**

```js
import assert from 'node:assert/strict';
import { namesClash, officialsClash, assignOfficials } from '../results-logic.js';
assert.ok(namesClash('Jon Jelson Masongsong', 'Jelson Masongsong'));
assert.ok(namesClash('Jedro Vasques', 'Jedro Vasquez'));        // typo
assert.ok(namesClash('José Peña', 'Jose Pena'));                 // accents
assert.ok(!namesClash('Ronaldo Delas Alas', 'Ton Quinton'));
assert.ok(!namesClash('BM RL Leachon', 'VG Jojo Perez'));        // short words ignored
assert.ok(!officialsClash(['Keen Miel Hardin'], ['BYE', '']));
// balanced + never clashing (seeded rand)
const U = [
  { name: 'Jon Jelson Masongsong', pairs: [['Prynce Arvex Aliens', 'Jason Kyle Andalis'], ['Anthon Sean Manalo', 'Gideoni Clarin']] },
  { name: 'Ronaldo Delas Alas', pairs: [['Keen Miel Hardin', 'Angelo Maslian'], ['Kione Caranay', 'Mary Angel Rodil']] },
];
const rows = Array.from({ length: 20 }, (_, i) => ({ key: 'd0:' + i, players: i % 2 ? ['Jelson Masongsong', 'Dewfall Abas'] : ['Ton Quinton', 'Harold Flores'] }));
let s = 1; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
const A = assignOfficials(rows, U, rand);
for (const r of rows) assert.ok(!A[r.key].flag && !officialsClash([A[r.key].umpire, ...A[r.key].judges], r.players));
const n = U.map(u => Object.values(A).filter(a => a.umpire === u.name).length);
assert.ok(Math.abs(n[0] - n[1]) <= 10);  // the 10 Masongsong games all go to Delas Alas; the rest balance
// no valid official -> flag
assert.deepEqual(assignOfficials([{ key: 'x', players: ['Ronaldo Delas Alas', 'Jelson Masongsong'] }], U), { x: { flag: true } });
assert.deepEqual(assignOfficials(rows, []), Object.fromEntries(rows.map(r => [r.key, { flag: true }])));
console.log('results-logic: ok');
```

- [ ] **Step 2: Run** `node tests/results-logic.test.js` → FAIL (module not found).

- [ ] **Step 3: Implement in `results-logic.js`.** Algorithm (fixed by spec): shuffle rows with `rand`; for each row, sort umpires by games-so-far then `rand`; skip an umpire who clashes; pick pair order at random, take the first pair whose two names don't clash; first umpire that works wins and its load goes up; none → `{flag: true}`. Pairs with a blank name are skipped.

- [ ] **Step 4: Run** `node tests/results-logic.test.js` → `results-logic: ok`.

- [ ] **Step 5: Commit** `git add results-logic.js tests/results-logic.test.js && git commit -m "feat(results): name rule and officials assignment"`

### Task 2: Result rows from published data

**Files:**
- Modify: `results-logic.js`
- Test: `tests/results-logic.test.js` (append)

**Interfaces:**
- Consumes: day data as loaded by `index.html`: `{ sch: {games: [{no, cat, t1, t2}]}, st: {games: {[no]: {s, a, b, w, q}}}, bd: {playoffs: [{bucketName, matches: {[k]: {a, b, games: [{s1, s2}], q}}}]} }`
- Produces: `buildRows(days: object[]) -> {key: string, num: number, cat: string, t1: string[], t2: string[], a: number, b: number, players: string[]}[]`, sorted by day index then `num`. `key` = `d<dayIndex>:<no or playoff id>`. `numOf(no: string) -> number` (digits of `no`, `'M-093'` → 93).

- [ ] **Step 1: Append failing tests** — fixture with one day: scheduled `M-001` done 7–11, `M-002` with `s: 'playing'` (excluded), `M-003` done with `t1: ['BYE']`; one playoff match `{a: ['A1','A2'], b: ['B1','B2'], q: 'qx', games: [{s1: 11, s2: 9}, {s1: 4, s2: 11}]}` with status `M-095: {s:'done', q:'qx'}`. Assert: rows length 4; nums `[1, 3, 95, 96]` (second playoff game numbered after the highest seen); playoff rows carry `cat === bucketName`; a second day with `M-001` gives a row after day 0's rows.

- [ ] **Step 2: Run** → FAIL (`buildRows` not exported).

- [ ] **Step 3: Implement `buildRows` and `numOf`.** Scheduled: games whose status `s === 'done'` and `a`, `b` are numbers. Playoffs: one row per entry in `games[]` with numbers; first game's number = the status key whose `q` matches the match's `q` (if any); every game without a number gets `max num seen + 1` in bracket key order (`0-0`, `0-1`, … `3rd`).

- [ ] **Step 4: Run** → `results-logic: ok`.

- [ ] **Step 5: Commit** `feat(results): build result rows from published schedule, status and brackets`

### Task 3: Settings (storage, export/import)

**Files:**
- Modify: `results-logic.js`
- Test: `tests/results-logic.test.js` (append)

**Interfaces:**
- Produces:
  - `DEFAULT_SETTINGS = { title: '', subtitle: '', committee: [{name: '', role: 'Committee'}, {name: '', role: 'Committee'}], cats: {}, umpires: [], assigned: {} }`
  - `parseSettings(text: string) -> settings` (throws `Error('Not a results settings file')` on bad JSON or missing `umpires` array / `committee` array; fills missing keys from defaults)
  - `catName(settings, code: string) -> string` (trimmed long name, else `code`)

- [ ] **Step 1: Append failing tests**: `parseSettings('{')` throws; `parseSettings('{"a":1}')` throws; `parseSettings(JSON.stringify({umpires: [], committee: []})).cats` deep-equals `{}`; `catName({cats: {'Legends Men': ' Legends Mens Doubles (45 and above) '}}, 'Legends Men') === 'Legends Mens Doubles (45 and above)'`; `catName({cats: {}}, 'HI MX') === 'HI MX'`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** the three exports.
- [ ] **Step 4: Run** → `results-logic: ok`.
- [ ] **Step 5: Commit** `feat(results): settings parse and category names`

### Task 4: `results.html` page

**Files:**
- Create: `results.html`
- Modify: `design.md` (one short "Results sheet" section: what it reads, where settings live, how to print)

**Interfaces:**
- Consumes: `config.js` default export; `firestore-rest.js` (`getDocRest, slugify, mergeDays, newest`); Task 1–3 exports.

- [ ] **Step 1: Build the page** from the approved mockup (`docs/superpowers/specs/2026-12-08-results-mockup.html` layout and CSS, as in the spec). Data loading copied from `index.html` `load()`/`loadDay()` (same `COLL`, `?e=` link, `LOCAL` → demo), reading only `sch`, `st`, `bd`, no refresh timer. Default title = `EV.setup.title` when settings title is blank. Settings panel: title, subtitle, committee (add/remove), one row per distinct category code from `buildRows`, umpires (name + Pair 1 + Pair 2, add/remove), buttons: Randomly assign officials (confirm if `assigned` is not empty), Print, Export (download `vgcup-results-settings.json`), Import (file input → `parseSettings`, alert on error). Save to localStorage on every change. Status line: how many games are flagged. `?demo` builds 3 days of sample rows incl. a playoff best-of-3 and a Masongsong clash.
- [ ] **Step 2: Verify in the browser** (`npx serve` or the preview pane over localhost, `results.html?demo`): rows render; assign gives no clash (spot-check the Masongsong game); reload keeps settings and assignments; Import of a bad file shows the error and keeps settings; Print preview (Ctrl+P) shows A4 landscape, header on each page, no settings panel, flagged rows black, certified-by after the last row.
- [ ] **Step 3: Verify against the live event** (`results.html` on localhost with real `config.js`): scheduled games appear; note whether playoff rows appear (spec risk).
- [ ] **Step 4: Run** `node tests/results-logic.test.js` → `results-logic: ok`.
- [ ] **Step 5: Commit** `git add results.html design.md && git commit -m "feat(results): printable results sheet page"`
