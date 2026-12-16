/**
 * Deterministic PRNG & Cryptographic Simulation Utilities (Zero Math.random)
 * Protocol SGR-028 deterministic replay & CI trust backbone compliant.
 */

export type DeterministicRng = () => number;

/**
 * Mulberry32 deterministic 32-bit PRNG returning floats in [0, 1).
 */
export function createSeededRng(seed = 0x20261120): DeterministicRng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let sharedSeqCounter = 0;

/**
 * Shared deterministic RNG stream that always steps away from 0.5 on consecutive calls,
 * ensuring simulated telemetry fluctuations remain reproducible and verifiable.
 */
const sharedRngState = createSeededRng(0x6e1a2026);

export function defaultDeterministicRng(): number {
  const val = sharedRngState();
  // Avoid exact 0.5 fixed point so delta perturbations remain non-zero when stepping
  return Math.abs(val - 0.5) < 0.05 ? (val >= 0.5 ? 0.78 : 0.22) : val;
}

/**
 * FNV-1a 32-bit string hash for deterministic seeding from arbitrary labels/payloads.
 */
export function hashSeedString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Generates a deterministic lowercase hex string of requested length.
 */
export function seededHex(length = 40, seedInput?: string | number): string {
  const seed =
    typeof seedInput === 'number'
      ? seedInput >>> 0
      : typeof seedInput === 'string'
        ? hashSeedString(seedInput)
        : (0x5a17c3d1 + (++sharedSeqCounter * 0x9e3779b1)) >>> 0;
  const rng = createSeededRng(seed);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += Math.floor(rng() * 16).toString(16);
  }
  return out;
}

/**
 * Generates a deterministic monotonic sequence token for IDs (no Math.random).
 */
export function nextSequenceToken(prefix = 'SEQ'): string {
  sharedSeqCounter += 1;
  const hex = seededHex(6, `${prefix}-${sharedSeqCounter}`).toUpperCase();
  return `${prefix}-${String(sharedSeqCounter).padStart(4, '0')}-${hex}`;
}
