# VG Cup 2.0 thank-you home + feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** `vgcup.online` becomes a thank-you page with a feedback form; the event page moves to `/vgcup2026/`; feedback is read at `/v2fb/`.

**Architecture:** Static GitHub Pages files, no build. Feedback is one Firestore doc per entry in `pklmng-vgcup-feedback` on atmos1, written with a REST POST and read with `listDocsRest`. Pure helpers live in `feedback-logic.js` (tested with node).

**Tech Stack:** plain HTML/CSS/ES modules, Firestore REST, `node:assert`.

**Spec:** `docs/superpowers/specs/2026-12-14-thankyou-home-design.md` · Mockup: `docs/superpowers/specs/2026-12-14-thankyou-home-mockup.html`

## Global Constraints
- Brand tokens, fonts and the `#pball` symbol copied from the event page; light theme.
- Rating 1–5 required; liked / suggestion / name ≤ 1000 chars; role one of `Player | Spectator | Official | Sponsor | ''`.
- `/v2fb/` has `<meta name="robots" content="noindex">` and is linked from nowhere.
- `prefers-reduced-motion`: no motion.

## Review Focus
- Sending with no rating → button stays disabled, nothing posted.
- Network/rules failure on send → form keeps the text, shows "Hindi na-send, try again".
- Texts longer than 1000 chars → cut to 1000 before sending (rules would refuse).
- `/vgcup2026/` frozen Day 2 file (`data/day2.json`) still loads from the subfolder.
- `/v2fb/` with zero entries → "No feedback yet", no NaN average.

---

### Task 1: Move the event page
**Files:** `git mv index.html vgcup2026/index.html`; in it, `atmos-icon.svg` → `../atmos-icon.svg`, `./firestore-rest.js` → `../firestore-rest.js`, `./config.js` → `../config.js`, `fetch(d.file)` → `fetch('../' + d.file)`.
- [ ] Open `/vgcup2026/?demo` and `/vgcup2026/` → schedule loads, Day 2 loads, no 404 in console.

### Task 2: `feedback-logic.js`
**Produces:**
- `cleanFeedback({rating, liked, suggestion, name, role}) -> {rating, liked, suggestion, name, role}` — trims, cuts texts to 1000, unknown role → `''`; throws when rating is not an integer 1–5.
- `toFields(entry, atIso) -> Firestore REST fields` (`integerValue` rating, `stringValue` texts, `timestampValue` at).
- `summarize(entries) -> {count, avg, by:[n1..n5]}`; avg `0` when empty.
- [ ] `tests/feedback-logic.test.js`: rating 0/6/'x' throws; 2001-char text → 1000; role 'Hacker' → ''; `summarize([])` → `{count:0,avg:0,by:[0,0,0,0,0]}`; `summarize` of ratings 5,4,4 → avg 4.33…, by `[0,0,0,2,1]`.
- [ ] Run `node tests/feedback-logic.test.js` → no output, exit 0.

### Task 3: New `index.html` (home)
Mobile + desktop layout from the mockup. Form posts `toFields(cleanFeedback(form), new Date().toISOString())` to
`https://firestore.googleapis.com/v1/projects/<atmos1>/databases/(default)/documents/pklmng-vgcup-feedback?key=<apiKey>` (CFG from `config.js`).
Success → "Salamat!" state + `localStorage.vgFeedbackSent = 1`. Results button → `vgcup2026/`.
- [ ] Browser: send with no rating impossible; send with rating shows thank-you (with rules not yet deployed: shows the error and keeps the text).

### Task 4: `/v2fb/index.html`
`listDocsRest(atmos1, 'pklmng-vgcup-feedback')` → newest first, `summarize` header, filters (All, With suggestions, per role, 1–3 ★). Text inserted with `textContent`/escaped (feedback is untrusted).
- [ ] Browser with `?demo` sample data renders; empty list shows "No feedback yet".

### Task 5: Firestore rule
Add to pm-products `atmos/firebase/firestore.rules` next to the other vgcup rules:
`pklmng-vgcup-feedback`: read if true; create if keys are exactly the six, rating int 1–5, texts strings ≤ 1000, role in the list; no update/delete.
- [ ] Commit in pm-products; deploy to atmos1 only after the organizer says yes.
