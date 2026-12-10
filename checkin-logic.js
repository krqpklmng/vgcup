/* Logic of check-in.html: registration file -> people, and shirt counts. Tests: node tests/checkin-logic.test.js */

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '6XL'];
export const STAFF = ['Umpire', 'Line judge', 'VG staff', 'Committee'];
/** player category -> game day */
export const DAY = {
  'Low Int Men · Pool A': 1, 'Low Int Women · Pool A': 1, 'High Int Men · Pool A': 1,
  'Low Int Men · Pool B': 2, 'Low Int Women · Pool B': 2, 'High Int Men · Pool B': 2,
  'High Int Women': 2, 'Advanced Men': 2, 'Legends Women': 2,
};
export const CATS = Object.keys(DAY);

const SIZE_WORDS = { XSMALL: 'XS', SMALL: 'S', MEDIUM: 'M', LARGE: 'L', XLARGE: 'XL', XTRALARGE: 'XL', EXTRALARGE: 'XL', XXL: '2XL', XXXL: '3XL' };
/** "XTRA LARGE" -> "XL"; null when unknown */
export function normSize(s) {
  const k = String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), v = SIZE_WORDS[k] || k;
  return SIZES.includes(v) ? v : null;
}

/** Same key for "Reyes Tricia" and "Tricia  REYES". Also the doc id, so one name is one person. */
export const nameKey = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .split(/[^a-z0-9]+/).filter(Boolean).sort().join('-');

/** Words typed all in capitals or all in small letters become Title Case. */
export const tidyName = s => String(s ?? '').trim().split(/\s+/).map(w =>
  /^(II|III|IV)$/i.test(w) ? w.toUpperCase()
    : w === w.toUpperCase() || w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w).join(' ');

/** Player names on a published ATMOS schedule */
export const scheduleNames = sch => [...new Set((sch?.games || []).flatMap(g => [...(g.t1 || []), ...(g.t2 || [])])
  .map(n => String(n || '').trim()).filter(n => n && !/^(bye|tbd)$/i.test(n)))];

function category(level, gender, day1) {
  const l = String(level ?? '').toLowerCase(), g = String(gender ?? '').trim().toUpperCase();
  if (l.trim() === 'committee') return 'Committee';
  const sex = { MALE: 'Men', FEMALE: 'Women' }[g];
  if (!sex) return null;
  // Legends Men was dissolved; the committee moved those players to Advanced Men
  const base = /^low int/.test(l) ? 'Low Int' : /^high int/.test(l) ? 'High Int' : /^adv/.test(l) || (/^legend/.test(l) && sex === 'Men') ? 'Advanced' : /^legend/.test(l) ? 'Legends' : null;
  const name = `${base} ${sex}`;
  return [`${name} · Pool ${day1 ? 'A' : 'B'}`, ...(day1 ? [] : [name])].find(c => c in DAY) || null;
}

/** rows: the sheet as arrays, header row first. day1: names on the Day 1 schedule (those are Pool A).
    Returns { people: [{ id, last, first, cat, size }], problems: [text] }. Save only when there are no problems. */
export function parseRoster(rows, day1) {
  const head = (rows[0] || []).map(h => String(h ?? '').trim().toUpperCase());
  const col = Object.fromEntries(['SURNAME', 'FIRST NAME', 'GENDER', 'SHIRT SIZE', 'SKILL LEVEL'].map(h => [h, head.indexOf(h)]));
  const missing = Object.keys(col).filter(h => col[h] < 0);
  if (missing.length) return { people: [], problems: [`Missing columns: ${missing.join(', ')}`] };
  const onDay1 = new Set(day1.map(nameKey)), people = [], problems = [], seen = new Map();
  rows.slice(1).forEach((r, i) => {
    const v = h => String(r[col[h]] ?? '').trim(), last = tidyName(v('SURNAME')), first = tidyName(v('FIRST NAME'));
    if (!last && !first) return;
    const where = `Row ${i + 2}, ${[last, first].filter(Boolean).join(', ')}`, id = nameKey(`${last} ${first}`);
    const size = normSize(v('SHIRT SIZE')), cat = category(v('SKILL LEVEL'), v('GENDER'), onDay1.has(id));
    if (!size) problems.push(`${where}: unknown shirt size “${v('SHIRT SIZE')}”`);
    if (!cat) problems.push(`${where}: unknown category “${v('SKILL LEVEL')} ${v('GENDER')}”`);
    if (seen.has(id)) problems.push(`${where}: same name as row ${seen.get(id)}`);
    seen.set(id, i + 2);
    people.push({ id, last, first, cat, size });
  });
  for (const n of day1) if (!seen.has(nameKey(n))) problems.push(`${n} is on the Day 1 schedule but not in the file`);
  return { people, problems };
}

/** One line per size. stock/left/diff are null until that size's stock is typed in. diff < 0 = short. */
export function shirtCounts(people, stock) {
  return SIZES.map(size => {
    const of = people.filter(p => p.size === size), given = of.filter(p => p.shirtAtMs).length, toGive = of.length - given;
    const st = Number.isInteger(stock?.[size]) ? stock[size] : null, left = st === null ? null : st - given;
    return { size, stock: st, given, left, toGive, diff: left === null ? null : left - toGive };
  });
}
