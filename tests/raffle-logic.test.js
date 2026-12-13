/* Run: node tests/raffle-logic.test.js */
import assert from 'node:assert/strict';
import { pickNumber, toDigits, pickOrder, newRound } from '../xmas2/raffle-logic.js';

for (let i = 0; i < 10000; i++) { const n = pickNumber(); assert.ok(n >= 1 && n <= 200 && Number.isInteger(n), 'out of range: ' + n); }
assert.equal(pickNumber(() => 0), 1);
assert.equal(pickNumber(() => 0.999999), 200);
assert.deepEqual(toDigits(7), [0, 0, 7]);
assert.deepEqual(toDigits(45), [0, 4, 5]);
assert.deepEqual(toDigits(200), [2, 0, 0]);
for (let i = 0; i < 200; i++) assert.deepEqual([...pickOrder()].sort(), [0, 1, 2]);
assert.deepEqual(pickOrder(() => 0), [1, 2, 0]);
const r = newRound('Grand Prize', () => 0.5);
assert.equal(r.prize, 'Grand Prize'); assert.equal(r.step, 0); assert.equal(r.number, 101);
assert.deepEqual(r.digits, [1, 0, 1]); assert.equal(typeof r.id, 'string');
console.log('raffle-logic: all passed');
