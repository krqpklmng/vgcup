/* CCPC Xmas raffle: pure draw logic shared by the TV (index.html) and control.html. */

/** Winning number, 1–200 inclusive, uniform. */
export function pickNumber(rand = Math.random) {
  return Math.min(200, 1 + Math.floor(rand() * 200));
}

/** 137 -> [1,3,7]; 7 -> [0,0,7]. Ball 1 is 0–2, balls 2 and 3 are 0–9. */
export function toDigits(n) {
  return String(n).padStart(3, '0').split('').map(Number);
}

/** Random reveal order of the 3 balls (Fisher–Yates). */
export function pickOrder(rand = Math.random) {
  const a = [0, 1, 2];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A fresh draw; step counts how many balls are revealed (0–3). */
export function newRound(prize, rand = Math.random) {
  const number = pickNumber(rand);
  return { id: Date.now().toString(36) + Math.floor(rand() * 1e6).toString(36), prize: prize || '', number, digits: toDigits(number), order: pickOrder(rand), step: 0 };
}
