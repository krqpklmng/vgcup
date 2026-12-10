/* Run: node tests/checkin-logic.test.js */
import assert from 'node:assert/strict';
import { normSize, nameKey, tidyName, scheduleNames, parseRoster, shirtCounts } from '../checkin-logic.js';

assert.deepEqual(['XTRA LARGE', 'Xs', 'small', 'Medium', '2XL', '6XL', 'huge', '', null].map(normSize), ['XL', 'XS', 'S', 'M', '2XL', '6XL', null, null, null]);
assert.equal(nameKey('Dela Peña  José'), nameKey('JOSE Dela Pena'));
assert.equal(tidyName(' ANTONIO wilfredo III '), 'Antonio Wilfredo III');
assert.equal(tidyName('McArthur'), 'McArthur');
assert.deepEqual(scheduleNames({ games: [{ t1: ['A B', 'C D'], t2: ['BYE', ''] }, { t1: ['A B'] }] }), ['A B', 'C D']);
assert.deepEqual(scheduleNames(null), []);

const H = ['Email Address', 'SURNAME', 'FIRST NAME', 'GENDER', 'SHIRT SIZE', 'SKILL LEVEL'];
const row = (last, first, g, size, lvl) => ['secret@x.test', last, first, g, size, lvl];
const ok = parseRoster([H,
  row('CRUZ', 'ana', 'FEMALE', 'SMALL', 'Low Intermediate'),
  row('Diaz', 'Bea', 'FEMALE', 'Xs', 'Low Intermediate'),
  row('Lim', 'Carl', 'MALE', 'LARGE', 'HIgh Intermediate'),
  row('Uy', 'Dan', 'MALE', 'XTRA LARGE', 'Legends (45 and above)'),
  row('Go', 'Eve', 'FEMALE', '2XL', 'Legends (45 and above)'),
  row('Sy', 'Fe', 'FEMALE', 'MEDIUM', 'High Intermediate'),
  row(null, 'TON', null, 'MEDIUM', 'COMMITTEE'),
  [],
], ['Cruz Ana', 'Carl Lim']);
assert.deepEqual(ok.problems, []);
assert.deepEqual(ok.people.map(p => p.cat), ['Low Int Women · Pool A', 'Low Int Women · Pool B', 'High Int Men · Pool A', 'Advanced Men', 'Legends Women', 'High Int Women', 'Committee']);
assert.deepEqual(ok.people[0], { id: 'ana-cruz', last: 'Cruz', first: 'Ana', cat: 'Low Int Women · Pool A', size: 'S' });   // nothing private

const bad = parseRoster([H, row('A', 'B', 'MALE', '??', 'Low Intermediate'), row('B', 'A', 'MALE', 'LARGE', 'Pro'),
  row('Ng', 'Al', 'MALE', 'LARGE', 'Advanced')], ['No One', 'Al Ng']);
assert.equal(bad.problems.length, 5);   // size, category, same name, Advanced on Day 1, Day 1 name not in file
assert.match(parseRoster([['SURNAME']], []).problems[0], /Missing columns/);

const c = Object.fromEntries(shirtCounts([{ size: 'M', shirtAtMs: 1 }, { size: 'M' }, { size: 'M', shirtAtMs: null }, { size: 'L' }], { M: 2, S: 0 }).map(x => [x.size, x]));
assert.deepEqual(c.M, { size: 'M', stock: 2, given: 1, left: 1, toGive: 2, diff: -1 });
assert.equal(c.S.left, 0);      // 0 in stock is not the same as not set
assert.equal(c.L.left, null);
console.log('checkin-logic: ok');
