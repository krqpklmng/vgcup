/* CCPC Xmas raffle: pure draw logic shared by the TV (index.html) and xmas2-control/index.html.
   Plain script (works when the pages are opened straight from a folder) + CommonJS for the node test. */
(function (root) {
  /** Fair whole number 0..n-1 from the browser's cryptographic random source, with no modulo bias:
      values from the uneven tail of the 32-bit range are thrown away and drawn again. */
  function secureInt(n) {
    const c = (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto : null;
    if (!c) return Math.floor(Math.random() * n);
    const lim = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1);
    do { c.getRandomValues(a); } while (a[0] >= lim);
    return a[0] % n;
  }
  /** Winning number, 1–200 inclusive; every number has exactly a 1-in-200 chance.
      `rand` is only for tests; the draw itself uses secureInt. */
  function pickNumber(rand) { return rand ? Math.min(200, 1 + Math.floor(rand() * 200)) : 1 + secureInt(200); }
  /** 137 -> [1,3,7]; 7 -> [0,0,7]. Ball 1 is 0–2, balls 2 and 3 are 0–9. */
  function toDigits(n) { return String(n).padStart(3, '0').split('').map(Number); }
  /** Random reveal order of the 3 balls (Fisher–Yates). */
  function pickOrder(rand) {
    const a = [0, 1, 2];
    for (let i = a.length - 1; i > 0; i--) { const j = rand ? Math.floor(rand() * (i + 1)) : secureInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /** A fresh draw; step counts how many balls are revealed (0–3). */
  function newRound(prize, rand) {
    const number = pickNumber(rand);
    return { id: Date.now().toString(36) + secureInt(1e6).toString(36), prize: prize || '', number, digits: toDigits(number), order: pickOrder(rand), step: 0 };
  }
  const api = { secureInt, pickNumber, toDigits, pickOrder, newRound };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.RaffleLogic = api;
})(this);
