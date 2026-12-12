/* Run: node tests/teamdraw-logic.test.js */
import assert from 'node:assert/strict';
import { CATS, emptyState, parsePlayers, eligible, currentTeam, nextCat, canStartTeam, startTeam, drawNext, replacePick, maxTeams, deleteTeam } from '../teamdraw-logic.js';

const H = ['Category', 'Number', 'Name'];
const rows = [H];
CATS.forEach((c, i) => { for (let n = 1; n <= (i === 5 ? 2 : 3); n++) rows.push([c, n, `${c} P${n}`]); });
rows.push([], ['', '', '']);

// parse
const ok = parsePlayers(rows);
assert.deepEqual(ok.problems, []);
assert.deepEqual(ok.pool['Legends Women'], ['Legends Women P1', 'Legends Women P2']);
assert.equal(Object.keys(ok.pool).length, 6);
const bad = parsePlayers([H, ['Pro Men', 1, 'A B'], ['Advanced', 1, 'Juan Cruz'], ['Advanced', 2, 'cruz  JUAN'], ['Advanced', 3, '']]);
assert.equal(bad.problems.length, 3);   // unknown category, same person twice, no name
assert.match(parsePlayers([['Name', 'X']]).problems[0], /Category/);

// draw a full team in order, with a fixed "random" source
let s = { ...emptyState(), pool: ok.pool };
assert.equal(currentTeam(s), -1);
assert.equal(maxTeams(s), 2);
assert.throws(() => drawNext(s, () => 0, 'x'), /Start a team/);
s = startTeam(s);
assert.equal(currentTeam(s), 0);
assert.equal(canStartTeam(s).ok, false);       // last team not full
assert.throws(() => startTeam(s), /full/);
for (const c of CATS) {
  assert.equal(nextCat(s.teams[0]), c);
  s = drawNext(s, () => 0, 'id-' + c);
  assert.deepEqual(s.spin, { id: 'id-' + c, team: 0, cat: c, name: `${c} P1`, replace: false });
}
assert.equal(nextCat(s.teams[0]), null);
assert.throws(() => drawNext(s, () => 0, 'y'), /full/);

// used players are not eligible again
assert.deepEqual(eligible(s, 'Advanced'), ['Advanced P2', 'Advanced P3']);
assert.deepEqual(eligible(s, 'Advanced', ['Advanced P2']), ['Advanced P3']);

// replace: never the same name for that slot, old name goes back to the pool
s = replacePick(s, 0, 'Advanced', () => 0, 'r1');
assert.equal(s.teams[0].slots.Advanced, 'Advanced P2');
assert.deepEqual(s.spin, { id: 'r1', team: 0, cat: 'Advanced', name: 'Advanced P2', replace: true });
assert.ok(eligible(s, 'Advanced').includes('Advanced P1'));

// second team, then Legends runs out
s = startTeam(s);
for (const c of CATS) s = drawNext(s, () => 0.99, 'b-' + c);
assert.equal(s.teams[1].slots['Legends Women'], 'Legends Women P2');
assert.equal(canStartTeam(s).ok, false);
assert.match(canStartTeam(s).why, /Legends Women/);
assert.throws(() => replacePick(s, 1, 'Legends Women', () => 0, 'z'), /No other/);
assert.equal(s.teams[1].slots['Legends Women'], 'Legends Women P2');   // unchanged after the failed replace

// inputs are never mutated
const before = JSON.stringify(s);
try { replacePick(s, 0, 'Low Int Men', () => 0, 'q'); } catch {}
startTeam({ ...emptyState(), pool: ok.pool });
assert.equal(JSON.stringify(s), before);

// delete: names go back to the pool, later teams move up, input untouched
const t1 = s.teams[1], snap = JSON.stringify(s);
const d = deleteTeam(s, 0);
assert.equal(JSON.stringify(s), snap);
assert.equal(d.teams.length, 1);
assert.deepEqual(d.teams[0], t1);                       // Team 2 is now Team 1
assert.equal(d.spin, null);
assert.ok(eligible(d, 'Legends Women').includes('Legends Women P1'));
assert.equal(canStartTeam(d).ok, true);
const half = drawNext(startTeam(d), () => 0, 'h');     // an unfinished team can be deleted too
assert.equal(deleteTeam(half, 1).teams.length, 1);
assert.throws(() => deleteTeam(d, 5), /no Team 6/);

console.log('teamdraw-logic: all tests passed');
