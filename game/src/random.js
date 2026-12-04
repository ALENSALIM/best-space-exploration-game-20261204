// random.js — mulberry32 seeded RNG and small helpers. One job: deterministic
// randomness, so a seed fixes every star, rock and drift in the Reach.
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

export function rand(rng, min, max) {
  return min + rng() * (max - min);
}

export function randInt(rng, min, max) {
  return Math.floor(rand(rng, min, max + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A time-based seed for live play (shot mode passes its own seed instead).
export function liveSeed() {
  return (Date.now() % 2147483647) >>> 0;
}
