# VG Cup check-in (`check-in.html`)

Date: 2026-12-11 · Status: approved and built · Mockup: `2026-12-11-checkin-mockup.html` (sample names)

## Intent

Staff at the registration table check players in and hand out their shirts. The organizer sees how many players are
still missing and how many shirts are left per size. Event: Dec 11–13, 2026.

## Decided by the user

- Staff operate it, not players.
- One check-in per player for the whole event.
- Check-in and shirt are separate records: "Check in + shirt" in one tap, or "Check in only" and the shirt later.
- Everyone who gets a shirt is listed: 198 players and 5 committee from the file, plus umpires, line judges and VG staff
  added by hand. Only players count as "not checked in".
- New collection in the current Firestore (`atmos1-de74a`). Players are uploaded from the registration Excel file.
- Page title: "VG Cup 2026 | Registration and Checkin". Categories are filtered with chips.
- Day 1 games: Low Int Men Pool A (32), Low Int Women Pool A (16), High Int Men Pool A (20) = 68 players.
  Day 2 games: everyone else = 130 (Low Int Men B 32, Low Int Women B 18, High Int Men B 24, High Int Women 18,
  Advanced Men 24, Legends Women 14).
- Settings hold the shirt stock. The dashboard shows who is missing.

## Approaches

1. **New page here + one new collection (proposed).** Fits the request; needs one new security rule.
2. Extend the ATMOS check-in kiosk (`picklemanage-v2`, `pklmng-checkin`). It already has login, but it is tied to the active
   session and payments and has no shirts. Changing it during the event risks the running system.
3. Google Sheet with checkboxes. No build, but easy to mis-tap and slow to search on a phone.

## Proposed details

**Login.** One shared account, `checkin@picklemanage.app`, allowed only into this collection (same pattern as the court
accounts in the rules). Normal ATMOS accounts also work. Reason: an ordinary ATMOS account can also change matches.

**Data.** Collection `pklmng-vgcup-checkin`:

| Doc | Fields |
|---|---|
| one per person | `last, first, cat, size, inAtMs, inBy, shirtAtMs, shirtBy` |
| `_settings` | `stock: { XS, S, M, L, XL, 2XL, 3XL, 6XL }` |

- Counters are computed from the people docs, never stored, so they cannot drift. Left = stock − given.
  Still to give = people without a shirt. Short = still to give − left.
- A size with no stock typed in yet is "Not set" and never blocks giving a shirt.
- The game day comes from the category, so it is not stored.
- All tables update live (Firestore SDK listener). Offline cache is on, so a Wi-Fi drop does not lose taps.
  Limit: two tables that give the last shirt of a size at the same moment can push Left below 0; it shows as short.

**Upload.** Reads sheet `Form Responses 1` in the browser and shows a summary before saving.
- Saves only name, category and size. Email, phone, birthday, address and DUPR data never leave the computer.
- Category = skill level + gender. Legends men go to Advanced Men's, as the committee decided.
  Expected: 34 / 64 / 18 / 44 / 24 / 14 = 198, the same as the published list.
- Game day and pool: a player on the Day 1 schedule published by ATMOS is Day 1, Pool A; the rest are Day 2. Names match
  in any word order (the women are published surname first). Checked 2026-12-11: all 68 match one person in the file.
  The file's own pool marks are incomplete for Low Int, so they are not used. If the schedule can't be read or a name
  doesn't match, the summary says so and nothing is saved.
- The page reads the .xlsx itself (`xlsx-read.js`), so no third-party library runs on the signed-in page.
- Sizes are normalized (`XTRA LARGE` → XL, `Xs` → XS). An unknown size or category is listed in the summary, not guessed.
- Uploading again only adds people who are not there yet. Existing check-ins, shirts and size changes stay.

**Filters.** Day 1 / Day 2 / Staff / Everyone, then chips for that day's categories. The page opens on Day 1 on Dec 11 and on
Day 2 from Dec 12. Typing a name searches everyone, because a Day 2 player may come early for the shirt. The dashboard
counts missing players per day and per category.

**Size change.** Staff can change a size until the shirt is given. After that, undo first.

**Security rule** (in `picklemanage-v2/firebase/firestore.rules`): read and write for `licensed()` or the check-in account;
no public access. Before deploying, compare the file with the live rules so nothing else changes mid-event.

## Not included

Daily check-in, self check-in or QR codes, payments, printing, links from the public page.

## Left to the builder

File layout, with the parsing and counting logic in its own module with a Node test, like `results-logic.js`.
