# VG Cup 2.0 thank-you home page + feedback

Date: 2026-12-14 · Status: design, waiting for approval · Mockup: `2026-12-14-thankyou-home-mockup.html`

## Intent

VG Cup 2026 (VG Cup 2.0) is over. `vgcup.online` becomes a thank-you page: thank players and supporters, send them to
the results, tease VG Cup 3.0, and collect feedback. The old event page keeps living at `vgcup.online/vgcup2026`.
Feedback is read by the organizer only, at `vgcup.online/v2fb`.

## Goals / non-goals

- Goals: thank-you message, one clear link to results (`/vgcup2026`), "VG Cup 3.0 · Coming 2027" teaser, short feedback form.
- Non-goals: countdown, sign-up for updates, photo gallery, replying to feedback, exporting feedback.
- Anti-goal: a long form nobody finishes. Rating alone must be enough to send.

## Pages

### `/` (new `index.html`)
1. **Hero** (green, same brand as the event page): pickleball mark, "Salamat!" kicker, big "THANK YOU" headline,
   "for supporting VG Cup 2.0" + 1–2 lines (players, officials, sponsors, Dec 11–13, 2026).
2. **Results card**: "See the results" button → `/vgcup2026` (schedule, scores, playoffs, winners).
   Small stats row: 196 players · 9 categories · 3 days (typed in HTML, same numbers as the event page).
3. **Feedback card** "How was your experience?":
   - Rating 1–5 balls (required)
   - What did you like? (optional, text)
   - Suggestions for VG Cup 3.0? (optional, text)
   - Name (optional) + I was a: Player / Spectator / Official / Sponsor (optional)
   - Button "Send feedback" → thank-you state "Salamat! Natanggap namin." (form hidden; remembers on this phone via
     localStorage so the card shows "Thanks for your feedback" on return; they can still send another).
4. **3.0 teaser**: dark band, huge outlined "3.0", "VG Cup 3.0 · Coming 2027 · See you on the court."

**Desktop (≥ 900px)**: hero full width with "THANK YOU" on one line and the results card on its right; below it,
two columns: feedback form (fields side by side in pairs) on the left, 3.0 teaser on the right (sticky).
On `/v2fb`: summary + filters in a sticky left column, entries in two columns on the right.

### `/vgcup2026/` (moved event page)
Current `index.html` moved to `vgcup2026/index.html`; its relative links (`config.js`, `firestore-rest.js`,
`atmos-icon.svg`, `data/…`, `results.html`, `check-in.html`) get `../`. `#rules`, `#day-N`, `?demo` keep working there.
Other pages (`results.html`, `tv/`, `election/`, `check-in.html` …) stay where they are.

### `/v2fb/` (secret link, organizer only)
Not linked from anywhere, `noindex`. Shows: average rating + count, rating bars (5→1), then every entry newest first
(stars, name/role or "Anonymous", liked, suggestion, date). Read-only.

## Data

Firestore on **atmos1** (same project the election pages use), collection `pklmng-vgcup-feedback`, one doc per entry:
`{ rating: 1–5, liked, suggestion, name, role, at: phone time }`. Written with the REST API (`POST …/documents/pklmng-vgcup-feedback`),
read in `/v2fb` with `listDocsRest` from `firestore-rest.js` (one page of up to 300 entries).

**Rules change needed** (in the real ATMOS rules repo, pm-products):
`create` allowed for anyone only with exactly those fields, rating 1–5, texts ≤ 1000 chars; `read` allowed
(secret link was chosen over sign-in, so anyone who has the link — or knows the collection name — can read it);
update/delete only for licensed ATMOS users (to remove spam).

## Approaches considered

- **Firestore on atmos1 (picked)**: already used by this site, free, no new service.
- Google Form embedded: zero code, but looks off-brand and leaves the site.
- Sign-in on `/v2fb` (like election settings): truly private; not picked — organizer chose secret link.

## Left to the builder
Exact copy wording (Taglish ok); no entrance animation (dropped: it could leave the hero blank where animations stall), spam guard = one send per
30 s per phone.
