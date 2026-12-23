/**
 * Seeded pseudo-random generator: mulberry32 (32-bit state), generator id 'mulberry32@1'.
 * Same seed gives the same sequence on every platform. Not cryptographic; used for simulation and assignment only.
 */
export const RNG_VERSION = 'mulberry32@1'

export function createRng(seed: number): () => number {
  if (!Number.isInteger(seed) || seed < 0) throw new Error('createRng: seed must be a non-negative integer')
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fisher-Yates shuffle driven by the seeded generator; returns a new array. */
export function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
