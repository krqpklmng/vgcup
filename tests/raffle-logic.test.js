/* Run: node tests/raffle-logic.test.js */
import assert from 'node:assert/strict';
import L from '../xmas2/raffle-logic.js';
const { pickNumber, toDigits, pickOrder, newRound } = L;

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

/* Fairness: 400 000 real draws; every number 1–200 should come up about 2 000 times. */
{
  const N = 400000, cnt = new Array(201).fill(0);
  for (let i = 0; i < N; i++) cnt[L.pickNumber()]++;
  assert.equal(cnt[0], 0);
  const exp = N / 200; let chi = 0;
  for (let n = 1; n <= 200; n++) { assert.ok(cnt[n] > exp * 0.85 && cnt[n] < exp * 1.15, `number ${n} came up ${cnt[n]} times`); chi += (cnt[n] - exp) ** 2 / exp; }
  assert.ok(chi < 270, 'chi-square too high: ' + chi.toFixed(1)); // 199 degrees of freedom, p≈0.001 cut-off ≈ 268
  const firsts = [0, 0, 0]; for (let i = 0; i < 30000; i++) firsts[L.pickOrder()[0]]++;
  firsts.forEach(f => assert.ok(f > 9400 && f < 10600, 'reveal order not even: ' + firsts));
  console.log('fairness: chi-square ' + chi.toFixed(1) + ' (199 df), first-ball counts ' + firsts.join('/'));
}
