# Results sheet: sequential game numbers, all 3 days, taller rows

Approved in chat 2026-12-13.

## Intent
The printed results sheet must number games the way the committee's paper scoresheets do:
Day 1 = 1–68, Day 2 = 69–212, Day 3 = 213 onwards, with no gaps. Rows need room for a signature.

## Goals
- Day 2 (Sat Dec 12, `data/day2.json` frozen day) appears on `results.html`; day labels are right (Day 1 Fri, Day 2 Sat, Day 3 Sun).
- Fixed start number per day, from `config.js` (`gameNumberStarts: [1, 69, 213]`); inside a day, games keep ATMOS order (ascending ATMOS number), numbered start, start+1, …
- If a day has more games than its range, warn in the settings panel (numbers are not changed).
- ATMOS number not printed.
- Row height ≈ 13mm (~50px on screen) with a signature line in both Signature columns.

## Non-goals
- No change to ATMOS, scheduler, index.html or game numbers anywhere else.

## Constraints
- Officials already assigned are stored per row key `d{index}:{no}`. Inserting Day 2 shifts Day 3's index.
  Row keys become date-based `{date}:{no}`; old `d{i}:` keys are migrated using the live (non-frozen) days in date order, the order the old keys were made with.

## Approaches
1. Renumber in results sheet only (picked) — smallest change, nothing else affected.
2. Renumber in ATMOS — touches the live system mid-event; rejected.
3. Continuous count from previous day — numbers shift if a day changes; user picked fixed starts.

## Left to the builder
- Exact CSS for row height and signature line.
