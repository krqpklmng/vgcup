/* Run: node tests/results-logic.test.js */
import assert from 'node:assert/strict';
import * as L from '../results-logic.js';

/* ---- Task 1: name rule + officials ---- */
const { namesClash, officialsClash, assignOfficials } = L;
assert.ok(namesClash('Jon Jelson Masongsong', 'Jelson Masongsong'));
assert.ok(namesClash('Jedro Vasques', 'Jedro Vasquez'));        // typo
assert.ok(namesClash('José Peña', 'Jose Pena'));                 // accents
assert.ok(!namesClash('Ronaldo Delas Alas', 'Ton Quinton'));
assert.ok(!namesClash('BM RL Leachon', 'VG Jojo Perez'));        // short words ignored
assert.ok(!officialsClash(['Keen Miel Hardin'], ['BYE', '']));
const U = [
  { name: 'Jon Jelson Masongsong', pairs: [['Prynce Arvex Aliens', 'Jason Kyle Andalis'], ['Anthon Sean Manalo', 'Gideoni Clarin']] },
  { name: 'Ronaldo Delas Alas', pairs: [['Keen Miel Hardin', 'Angelo Maslian'], ['Kione Caranay', 'Mary Angel Rodil']] },
];
const rows = Array.from({ length: 20 }, (_, i) => ({ key: 'd0:' + i, players: i % 2 ? ['Jelson Masongsong', 'Dewfall Abas'] : ['Ton Quinton', 'Harold Flores'] }));
let s = 1; const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
const A = assignOfficials(rows, U, rand);
for (const r of rows) assert.ok(!A[r.key].flag && !officialsClash([A[r.key].umpire, ...A[r.key].judges], r.players), r.key);
const n = U.map(u => Object.values(A).filter(a => a.umpire === u.name).length);
assert.deepEqual(n, [10, 10]);  // games with fewer eligible umpires go first, so the 10 Masongsong games go to Delas Alas and the rest balance
assert.deepEqual(assignOfficials([{ key: 'x', players: ['Ronaldo Delas Alas', 'Jelson Masongsong'] }], U), { x: { flag: true } });
assert.deepEqual(assignOfficials(rows, []), Object.fromEntries(rows.map(r => [r.key, { flag: true }])));
// a pair with a blank name is never used
const A2 = assignOfficials([{ key: 'y', players: ['A B'] }], [{ name: 'Keen Miel Hardin', pairs: [['Kione Caranay', ''], ['Angelo Maslian', 'Mary Angel Rodil']] }]);
assert.deepEqual(A2.y.judges, ['Angelo Maslian', 'Mary Angel Rodil']);

/* ---- Task 2: rows from published data ---- */
const { buildRows, numOf } = L;
assert.equal(numOf('M-093'), 93);
assert.equal(numOf('M1'), 1);
const day0 = {
  sch: { games: [
    { no: 'M-001', cat: 'NOV MX', t1: ['A', 'B'], t2: ['C', 'D'] },
    { no: 'M-002', cat: 'NOV MX', t1: ['E', 'F'], t2: ['G', 'H'] },
    { no: 'M-003', cat: 'LI MX', t1: ['BYE'], t2: ['I', 'J'] },
  ] },
  st: { games: { 'M-001': { s: 'done', a: 7, b: 11 }, 'M-002': { s: 'playing' }, 'M-003': { s: 'done', a: 11, b: 0 }, 'M-095': { s: 'done', q: 'qx', a: 4, b: 11 } } },
  bd: { playoffs: [{ bucketName: 'HI MX', matches: { '0-0': { a: ['A1', 'A2'], b: ['B1', 'B2'], q: 'qx', games: [{ s1: 11, s2: 9 }, { s1: 4, s2: 11 }] } } }] },
};
const R = buildRows([day0, { sch: { games: [{ no: 'M-001', cat: 'NOV MX', t1: ['K'], t2: ['L'] }] }, st: { games: { 'M-001': { s: 'done', a: 11, b: 2 } } } }]);
assert.deepEqual(R.map(r => r.num), [1, 3, 95, 96, 1]);
assert.deepEqual(R.slice(2, 4).map(r => [r.cat, r.a, r.b]), [['HI MX', 11, 9], ['HI MX', 4, 11]]);
assert.deepEqual(R[2].t1, ['A1', 'A2']);
assert.deepEqual(R[0].players, ['A', 'B', 'C', 'D']);
assert.equal(new Set(R.map(r => r.key)).size, R.length);       // keys unique across days
assert.deepEqual(buildRows([{}, null]), []);                     // a day with nothing loaded

/* ---- Task 3: settings ---- */
const { parseSettings, catName, DEFAULT_SETTINGS } = L;
assert.throws(() => parseSettings('{'), /Not a results settings file/);
assert.throws(() => parseSettings('{"a":1}'), /Not a results settings file/);
assert.throws(() => parseSettings('null'), /Not a results settings file/);
const P = parseSettings(JSON.stringify({ umpires: [], committee: [] }));
assert.deepEqual(P.cats, {});
assert.equal(P.title, '');
assert.deepEqual(Object.keys(P).sort(), Object.keys(DEFAULT_SETTINGS).sort());
assert.equal(catName({ cats: { 'Legends Men': ' Legends Mens Doubles (45 and above) ' } }, 'Legends Men'), 'Legends Mens Doubles (45 and above)');
assert.equal(catName({ cats: {} }, 'HI MX'), 'HI MX');
assert.equal(catName({ cats: { 'HI MX': '  ' } }, 'HI MX'), 'HI MX');

/* ---- Final review fixes ---- */
// playoff row keys are the game's identity, not its position: a new game in bucket A must not move bucket B's key
const po = (aGames) => ({ st: { games: {} }, bd: { playoffs: [
  { bucketName: 'A', matches: { '0-0': { a: ['P1'], b: ['P2'], games: aGames } } },
  { bucketName: 'B', matches: { '0-0': { a: ['P3'], b: ['P4'], games: [{ s1: 11, s2: 3 }] } } }] } });
const k1 = buildRows([po([{ s1: 11, s2: 5 }])]).find(r => r.cat === 'B').key;
const k2 = buildRows([po([{ s1: 11, s2: 5 }, { s1: 3, s2: 11 }])]).find(r => r.cat === 'B').key;
assert.equal(k1, k2);
// stored officials that now clash (names edited after the draw) are found
const { clashingKeys } = L;
assert.deepEqual(clashingKeys([{ key: 'a', players: ['Jelson Masongsong'] }, { key: 'b', players: ['Ton Quinton'] }],
  { a: { umpire: 'Jon Jelson Masongsong', judges: ['X Yyyy', 'Z Wwww'] }, b: { umpire: 'Jedro Vasques', judges: ['Kione Caranay', 'Angelo Maslian'] } }), ['a']);
// import: broken insides are rejected or normalised, never saved half-broken
assert.throws(() => parseSettings(JSON.stringify({ umpires: [], committee: [], assigned: null })), /Not a results settings file/);
assert.throws(() => parseSettings(JSON.stringify({ umpires: [], committee: [], cats: [] })), /Not a results settings file/);
const N = parseSettings(JSON.stringify({ umpires: [{ name: 5 }, null], committee: [null, { name: 'A' }] }));
assert.deepEqual(N.umpires, [{ name: '5', pairs: [['', ''], ['', '']] }]);
assert.deepEqual(N.committee, [{ name: 'A', role: '' }]);

/* ---- 2026-12-13: sequential numbers per day, date keys, officials migration ---- */
const { numberRows, dayOverflow, migrateAssigned } = L;
const mk = days => days.map((day, i) => ({ key: 'k' + i, day, num: 900 + i }));
assert.deepEqual(numberRows(mk([0, 0, 0, 2, 2]), [1, 69, 213]).map(r => r.num), [1, 2, 3, 213, 214]);
assert.deepEqual(numberRows(mk([0, 0, 0, 2, 2]), [1]).map(r => r.num), [1, 2, 3, 4, 5]);        // no start: continue
assert.deepEqual(numberRows(mk([1, 1]), []).map(r => r.num), [1, 2]);
assert.deepEqual(numberRows(mk([0, 1]), [1, 69]).map(r => r.key), ['k0', 'k1']);
assert.deepEqual(dayOverflow(mk([0, 0, 0, 1]), [1, 3]), [{ day: 0, count: 3, room: 2 }]);
assert.deepEqual(dayOverflow(mk([0, 0, 1]), [1, 69, 213]), []);
const x = { umpire: 'U' }, y = { umpire: 'V' }, z = { umpire: 'W' };
assert.deepEqual(migrateAssigned({ 'd1:G-1': x, 'd5:G-2': y, 'd0:G-3': z }, ['2026-12-11', '2026-12-13']),
  { '2026-12-13:G-1': x, 'd5:G-2': y, '2026-12-11:G-3': z });
assert.deepEqual(migrateAssigned({ 'd0:G-1': x, '2026-12-11:G-1': y }, ['2026-12-11']), { '2026-12-11:G-1': y });  // new key wins
assert.deepEqual(migrateAssigned(undefined, []), {});
const RD = buildRows([{ date: '2026-12-11', sch: { games: [{ no: 'G-001', t1: ['A'], t2: ['B'] }] }, st: { games: { 'G-001': { s: 'done', a: 11, b: 3 } } } }]);
assert.equal(RD[0].key, '2026-12-11:G-001');
assert.equal(RD[0].day, 0);

console.log('results-logic: ok');
