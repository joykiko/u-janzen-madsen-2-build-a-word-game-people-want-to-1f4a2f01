// alphabet.js — the pure feedback logic that makes Warm Words different.
//
// For each position, compare the guessed letter with the secret letter at
// the SAME position and measure their distance in the alphabet:
//   distance 0      -> EXACT     (green)  the letter is right, here.
//   distance 1-2    -> HOT       (red)    burning close.
//   distance 3-5    -> WARM      (orange)
//   distance 6-10   -> COOL      (sky)    getting colder.
//   distance 11+    -> FREEZING  (indigo) nowhere near.
// An arrow says which way the secret letter sits: ▲ later in the alphabet,
// ▼ earlier. Together the five bands + arrows turn every guess into a
// per-position binary search, which is the game's twist.

export const BANDS = [
  { id: 'exact', label: 'Exact', max: 0 },
  { id: 'hot', label: 'Hot', max: 2 },
  { id: 'warm', label: 'Warm', max: 5 },
  { id: 'cool', label: 'Cool', max: 10 },
  { id: 'freezing', label: 'Freezing', max: Infinity },
];

export function bandFor(distance) {
  for (const band of BANDS) {
    if (distance <= band.max) return band;
  }
  return BANDS[BANDS.length - 1];
}

// feedbackFor(guess, secret) -> array of { letter, band, arrow }
// arrow: 'up' | 'down' | null (null when exact).
export function feedbackFor(guess, secret) {
  const out = [];
  for (let i = 0; i < secret.length; i++) {
    const g = guess.charCodeAt(i) - 97;
    const s = secret.charCodeAt(i) - 97;
    const d = Math.abs(g - s);
    out.push({
      letter: guess[i],
      band: bandFor(d).id,
      arrow: d === 0 ? null : s > g ? 'up' : 'down',
      distance: d,
    });
  }
  return out;
}

export function isWin(guess, secret) {
  return guess === secret;
}
