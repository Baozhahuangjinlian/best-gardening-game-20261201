// Sunny Acres — small seeded RNG so staged screenshots are deterministic.
// mulberry32: tiny, fast, good enough for garden randomness.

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

// Read ?seed= from the page URL; fall back to a time-based seed for real play.
export function seedFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('seed');
    if (raw !== null && raw !== '') {
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.floor(n) >>> 0;
    }
  } catch {
    // no URL (tests): fall through
  }
  return (Date.now() ^ 0x9e3779b9) >>> 0;
}

export function pick(rng, array) {
  return array[Math.floor(rng() * array.length)];
}
