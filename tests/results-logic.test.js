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

console.log('results-logic: ok');
