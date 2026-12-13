# Results Sheet Sequential Numbering Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** results.html shows all 3 days with fixed-start sequential game numbers (1 / 69 / 213), date-based row keys with migration of old officials, and taller rows for signatures.

**Architecture:** Pure logic in `results-logic.js` (tested with node); `results.html` loads frozen days like `index.html` and calls the new helpers.

**Tech Stack:** Plain HTML/CSS/ES modules, no build. Tests: `node tests/results-logic.test.js`.

**Spec:** `docs/superpowers/specs/2026-12-13-results-numbering-design.md`

## Global Constraints
- `config.js`: `gameNumberStarts: [1, 69, 213]` (index = day position in date order).
- Inside a day, order = ascending ATMOS number (current `buildRows` order).
- ATMOS number not printed.
- Row height 13mm; signature cells show a bottom line.
- No change outside results.html, results-logic.js, config.js, tests.

## Review Focus
1. Day with no start in config → continue from previous day's last number + 1 (test in Task 1).
2. A day with more games than its range → numbers still assigned as starts say; `dayOverflow` reports it (Task 1).
3. Old key `d1:G-213` with live dates [Dec 11, Dec 13] → `2026-12-13:G-213` (Task 1).
4. Old key whose index has no live day → kept as is, not dropped (Task 1).
5. Day with zero finished games → next day still starts at its configured start (Task 1).

---

### Task 1: Logic — keys, numbering, overflow, migration

**Files:** Modify `results-logic.js`, `tests/results-logic.test.js`

**Interfaces (Produces):**
- `buildRows(days)`: each day may carry `date`; row key prefix = `date` if present else `d{index}`; each row gets `day: index`. `num` stays the ATMOS number.
- `numberRows(rows, starts: number[]) -> rows` (new objects, `num` replaced by sequential number; per day: `starts[day]` if a number, else previous day's last+1, first day default 1).
- `dayOverflow(rows, starts) -> [{ day, count, room }]` where `room = starts[day+1] - starts[day]` and `count > room`.
- `migrateAssigned(assigned, liveDates: string[]) -> object`: keys `d{i}:{rest}` → `{liveDates[i]}:{rest}` when `liveDates[i]` exists; other keys unchanged; never overwrites an existing new-style key.

- [ ] Step 1: Tests: `numberRows` on rows days [0×3, 2×2] with starts [1,69,213] → nums [1,2,3,213,214]; starts [1] → [1,2,3,4,5]; `dayOverflow` with day 0 count 3, starts [1,3] → [{day:0,count:3,room:2}]; `migrateAssigned({'d1:G-1':x,'d5:G-2':y}, ['2026-12-11','2026-12-13'])` → `{'2026-12-13:G-1':x,'d5:G-2':y}`; `buildRows([{date:'2026-12-11', ...}])` key starts `2026-12-11:` and `day === 0`.
- [ ] Step 2: Run, expect FAIL.
- [ ] Step 3: Implement.
- [ ] Step 4: Run, expect `results-logic: ok`.
- [ ] Step 5: Commit.

### Task 2: Page — frozen days, numbering, migration, row height

**Files:** Modify `results.html`, `config.js`

- [ ] Step 1: `load()`: add `CFG.frozenDays` exactly like index.html (push if no live day with that date, sort by date); fetch `d.file` for sch/st, `bd` live. Pass `date` into each day's data.
- [ ] Step 2: `ready()`: before officials use, `S.assigned = migrateAssigned(S.assigned, liveDates)` where liveDates = non-frozen `EV.days` dates in date order (save if changed); `ROWS = numberRows(buildRows(data), CFG.gameNumberStarts || [])`. Demo passes dates too.
- [ ] Step 3: `render()`: day header from `r.day`; settings status shows `dayOverflow` warning.
- [ ] Step 4: CSS: `tbody td { height: 13mm }` (not on `tr.day`), `td.sig` bottom line.
- [ ] Step 5: Verify in a local server with `?demo` and live data: 3 day headers, numbers 1–68 / 69–212 / 213…, screenshot print preview. Commit.
