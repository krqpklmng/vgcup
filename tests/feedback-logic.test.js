/* Run: node tests/feedback-logic.test.js */
import assert from 'node:assert/strict';
import { cleanFeedback, toFields, summarize, ROLES } from '../feedback-logic.js';

for (const r of [0, 6, 'x', 3.5, undefined]) assert.throws(() => cleanFeedback({ rating: r }), String(r));
const c = cleanFeedback({ rating: '4', liked: '  ok  ', suggestion: 'x'.repeat(2001), role: 'Hacker' });
assert.deepEqual(c, { rating: 4, liked: 'ok', suggestion: 'x'.repeat(1000), name: '', role: '' });
assert.equal(cleanFeedback({ rating: 5, role: 'Player' }).role, 'Player');
assert.deepEqual(ROLES, ['Player', 'Spectator', 'Official', 'Sponsor']);

const f = toFields(c, '2026-12-14T01:00:00.000Z');
assert.deepEqual(f.rating, { integerValue: '4' });
assert.deepEqual(f.liked, { stringValue: 'ok' });
assert.deepEqual(f.at, { timestampValue: '2026-12-14T01:00:00.000Z' });
assert.deepEqual(Object.keys(f).sort(), ['at', 'liked', 'name', 'rating', 'role', 'suggestion']);

assert.deepEqual(summarize([]), { count: 0, avg: 0, by: [0, 0, 0, 0, 0] });
const s = summarize([{ rating: 5 }, { rating: 4 }, { rating: 4 }]);
assert.equal(s.count, 3);
assert.ok(Math.abs(s.avg - 13 / 3) < 1e-9);
assert.deepEqual(s.by, [0, 0, 0, 2, 1]);
