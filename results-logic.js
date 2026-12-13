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

/* stored officials that clash now (players or umpire names changed after the draw) */
export const clashingKeys = (rows, assigned) => rows.filter(r => {
  const o = (assigned || {})[r.key];
  return o && !o.flag && officialsClash([o.umpire, ...(o.judges || [])], r.players);
}).map(r => r.key);

/* ---- rows: every finished game, scheduled ones and playoff games (one row per game of a series) ---- */
export const numOf = no => parseInt(String(no ?? '').replace(/\D/g, ''), 10) || 0;
const names = v => Array.isArray(v) ? v.map(String) : v === 'BYE' ? ['BYE'] : [];
const isNum = v => typeof v === 'number' && isFinite(v);

/* days: [{ sch, st, bd }] as read from pklmng-public-schedules / -status / -board */
export function buildRows(days) {
  const out = [];
  (days || []).forEach((x, d) => {
    if (!x) return;
    const st = (x.st && x.st.games) || {}, rows = [], dk = x.date || `d${d}`;
    for (const g of (x.sch && x.sch.games) || []) {
      const e = st[g.no];
      if (!e || e.s !== 'done' || !isNum(e.a) || !isNum(e.b)) continue;
      rows.push({ key: `${dk}:${g.no}`, num: numOf(g.no), cat: g.cat || '', t1: names(g.t1), t2: names(g.t2), a: e.a, b: e.b });
    }
    // playoff games: the status entry linked by the queue doc id q gives the game number; the rest are numbered after
    let max = Math.max(0, ...Object.keys(st).map(numOf));
    for (const b of (x.bd && x.bd.playoffs) || []) {
      const keys = Object.keys(b.matches || {}).sort((p, q) => (p === '3rd') - (q === '3rd') || p.localeCompare(q, undefined, { numeric: true }));
      for (const k of keys) {
        const m = b.matches[k], linked = m.q && Object.keys(st).find(no => st[no] && st[no].q === m.q);
        (m.games || []).filter(g => isNum(g.s1) && isNum(g.s2)).forEach((g, i) => {
          const num = i === 0 && linked ? numOf(linked) : ++max;
          rows.push({ key: `${dk}:${b.bucket || b.bucketName}:${k}:${i}`, num, cat: b.bucketName || '', t1: names(m.a), t2: names(m.b), a: g.s1, b: g.s2 });
        });
      }
    }
    rows.sort((p, q) => p.num - q.num).forEach(r => out.push({ ...r, day: d, players: [...r.t1, ...r.t2] }));
  });
  return out;
}

/* ---- printed game numbers: fixed start per day (config gameNumberStarts), then 1, 2, 3… in ATMOS order ---- */
const startOf = (starts, day, prevLast) => isNum((starts || [])[day]) ? starts[day] : prevLast + 1;
export function numberRows(rows, starts) {
  let day = null, n = 1;
  return rows.map(r => {
    if (r.day !== day) { n = startOf(starts, r.day, n - 1); day = r.day; }
    return { ...r, num: n++ };
  });
}
/* days with more games than their number range (would run into the next day's numbers) */
export function dayOverflow(rows, starts) {
  const count = new Map();
  rows.forEach(r => count.set(r.day, (count.get(r.day) || 0) + 1));
  return [...count].filter(([d, c]) => isNum((starts || [])[d]) && isNum(starts[d + 1]) && c > starts[d + 1] - starts[d])
    .map(([day, c]) => ({ day, count: c, room: starts[day + 1] - starts[day] }));
}
/* officials saved under the old keys d{i}:… (i = position among the live ATMOS days) move to date keys */
export function migrateAssigned(assigned, liveDates) {
  const out = {}, old = [];
  for (const [k, v] of Object.entries(assigned || {})) {
    const m = /^d(\d+):(.*)$/.exec(k), date = m && liveDates[+m[1]];
    if (date) old.push([`${date}:${m[2]}`, v]); else out[k] = v;
  }
  for (const [k, v] of old) if (!(k in out)) out[k] = v;
  return out;
}

/* ---- settings (kept in localStorage, moved between computers with Export/Import) ---- */
export const DEFAULT_SETTINGS = {
  title: '', subtitle: '',
  committee: [{ name: '', role: 'Committee' }, { name: '', role: 'Committee' }],
  cats: {},          // ATMOS short code -> printed long name
  umpires: [],       // [{ name, pairs: [[a, b], [c, d]] }]
  assigned: {},      // row key -> { umpire, judges } | { flag: true }
};
export function parseSettings(text) {
  let o;
  try { o = JSON.parse(text); } catch { o = null; }
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  const bad = () => { throw new Error('Not a results settings file'); };
  if (!obj(o) || !Array.isArray(o.umpires) || !Array.isArray(o.committee)) bad();
  for (const k of ['cats', 'assigned']) if (k in o && !obj(o[k])) bad();
  const str = v => v == null ? '' : String(v);
  const pair = p => [str(Array.isArray(p) ? p[0] : ''), str(Array.isArray(p) ? p[1] : '')];
  return {
    title: str(o.title), subtitle: str(o.subtitle),
    committee: o.committee.filter(obj).map(c => ({ name: str(c.name), role: str(c.role) })),
    cats: Object.fromEntries(Object.entries(o.cats || {}).map(([k, v]) => [k, str(v)])),
    umpires: o.umpires.filter(obj).map(u => ({ name: str(u.name), pairs: [pair((u.pairs || [])[0]), pair((u.pairs || [])[1])] })),
    assigned: Object.fromEntries(Object.entries(o.assigned || {}).filter(([, v]) => obj(v)).map(([k, v]) =>
      [k, v.flag ? { flag: true } : { umpire: str(v.umpire), judges: Array.isArray(v.judges) ? v.judges.map(str) : [] }])),
  };
}
export const catName = (settings, code) => String((settings.cats || {})[code] || '').trim() || code;
