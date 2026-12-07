/* Results sheet logic (results.html). Plain ES module, no DOM: tested with `node tests/results-logic.test.js`. */

/* ---- name rule: same word (4+ letters), or a one-letter typo in a 5+ letter word = same person (or family) ---- */
export function nameWords(name) {
  return String(name || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/).filter(w => w.length >= 4);
}
function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}
export function namesClash(a, b) {
  const wb = nameWords(b);
  return nameWords(a).some(x => wb.some(y => x === y || (x.length >= 5 && y.length >= 5 && oneEdit(x, y))));
}
export const officialsClash = (officials, players) => officials.some(o => players.some(p => namesClash(o, p)));

/* ---- random officials: rows [{key, players}], umpires [{name, pairs: [[a, b], [c, d]]}] ---- */
export function assignOfficials(rows, umpires, rand = Math.random) {
  const ok = (umpires || []).filter(u => u && String(u.name || '').trim());
  const pairsOf = u => (u.pairs || []).filter(p => p && p.length === 2 && p.every(n => String(n || '').trim()));
  const fits = (u, r) => !officialsClash([u.name], r.players) && pairsOf(u).some(p => !officialsClash(p, r.players));
  const load = new Map(ok.map(u => [u, 0])), out = {};
  // shuffle, then the games with the fewest possible umpires first, so the free umpires take the easy games
  const order = rows.map(r => ({ r, k: rand(), n: ok.filter(u => fits(u, r)).length })).sort((a, b) => a.n - b.n || a.k - b.k);
  for (const { r } of order) {
    const u = ok.filter(u => fits(u, r)).map(u => ({ u, k: rand() })).sort((a, b) => load.get(a.u) - load.get(b.u) || a.k - b.k)[0]?.u;
    if (!u) { out[r.key] = { flag: true }; continue; }
    const pairs = pairsOf(u).filter(p => !officialsClash(p, r.players));
    out[r.key] = { umpire: u.name, judges: [...pairs[Math.floor(rand() * pairs.length)]] };
    load.set(u, load.get(u) + 1);
  }
  return out;
}
