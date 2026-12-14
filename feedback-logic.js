/* VG Cup feedback: what the home page sends and what /v2fb/ shows. Plain ES module, tested in tests/feedback-logic.test.js.
   The Firestore rule for pklmng-vgcup-feedback (pm-products) checks the same limits. */
export const ROLES = ['Player', 'Spectator', 'Official', 'Sponsor'];
export const MAX = 1000;

const text = v => String(v ?? '').trim().slice(0, MAX);

/** Form values -> the entry to save. Throws when the rating is not a whole number 1–5. */
export function cleanFeedback({ rating, liked, suggestion, name, role }) {
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) throw new Error('rating 1–5 required');
  return { rating: r, liked: text(liked), suggestion: text(suggestion), name: text(name), role: ROLES.includes(role) ? role : '' };
}

/** Entry -> Firestore REST fields (for POST …/documents/pklmng-vgcup-feedback). */
export function toFields(e, atIso) {
  return {
    rating: { integerValue: String(e.rating) },
    liked: { stringValue: e.liked }, suggestion: { stringValue: e.suggestion },
    name: { stringValue: e.name }, role: { stringValue: e.role },
    at: { timestampValue: atIso },
  };
}

/** Entries -> { count, avg, by: [count of 1, …, count of 5] }. */
export function summarize(entries) {
  const by = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const e of entries) { by[e.rating - 1]++; sum += e.rating; }
  return { count: entries.length, avg: entries.length ? sum / entries.length : 0, by };
}
