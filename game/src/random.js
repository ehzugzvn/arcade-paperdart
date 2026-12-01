// random.js — tiny seeded RNG (mulberry32) so every ?seed=N run is identical.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a fresh seed from the clock when the URL gives none.
export function randomSeed() {
  return (Math.random() * 0xffffffff) >>> 0;
}

export function range(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pick(rng, items) {
  return items[Math.floor(rng() * items.length) % items.length];
}

export function chance(rng, p) {
  return rng() < p;
}

// Whole-number roll in [lo, hi], inclusive — used for wave bonuses.
export function intIn(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}
