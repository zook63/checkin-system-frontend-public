// Tiny deterministic PRNG (mulberry32). Same seed always produces the same sequence.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build YYYYMMDD as an integer for a given Date (e.g. 2026-05-01 -> 20260501).
export function dateSeed(date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return y * 10000 + m * 100 + d;
}

// FNV-1a hash of a string -> uint32. Used to mix per-employee variance into a date seed.
export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Combine a date and a stable string (e.g. employee id) into a single seed.
export function combinedSeed(date, key) {
  return (dateSeed(date) ^ hashStr(key)) >>> 0;
}
