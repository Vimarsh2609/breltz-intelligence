/**
 * Deterministic seeded PRNG (Mulberry32 with FNV-1a string hashing).
 * Guarantees bit-for-bit reproducible synthetic datasets across refreshes and runtimes.
 */

export const DEFAULT_SYNTHETIC_SEED = 'BRELTZ-SYNTH-2026-V1';
export const DATASET_VERSION = '2.1.0';
export const SYNTHETIC_REFERENCE_DATE = '2026-11-27';

/**
 * Fixed deterministic reference timestamp used for dataset metadata and temporal generation.
 * Never depends on wall-clock time so identical seeds always generate identical records.
 */
export const SYNTHETIC_GENERATION_TIMESTAMP = '2026-11-27T09:00:00.000Z';
export const SYNTHETIC_WINDOW_START = '2025-12-01';
export const SYNTHETIC_WINDOW_END = '2026-11-26';

export function hashSeedToUint32(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export interface WeightedOption<T> {
  value: T;
  weight: number;
}

export class SeededRandom {
  private state: number;
  public readonly seed: string;

  constructor(seed: string = DEFAULT_SYNTHETIC_SEED) {
    this.seed = seed;
    this.state = hashSeedToUint32(seed) || 0x9e3779b9;
  }

  /** Returns a deterministic float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns a deterministic integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    const low = Math.ceil(min);
    const high = Math.floor(max);
    return Math.floor(this.next() * (high - low + 1)) + low;
  }

  /** Returns a deterministic rounded float in [min, max]. */
  float(min: number, max: number, decimals = 2): number {
    const raw = min + this.next() * (max - min);
    const factor = 10 ** decimals;
    return Math.round(raw * factor) / factor;
  }

  /** Returns true with probability p (0..1). */
  chance(probability: number): boolean {
    return this.next() < probability;
  }

  /** Picks one item uniformly from a non-empty array. */
  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }

  /** Picks one item according to positive weights. */
  weightedPick<T>(options: readonly WeightedOption<T>[]): T {
    let totalWeight = 0;
    for (const opt of options) {
      totalWeight += opt.weight;
    }
    let threshold = this.next() * totalWeight;
    for (const opt of options) {
      threshold -= opt.weight;
      if (threshold <= 0) {
        return opt.value;
      }
    }
    return options[options.length - 1].value;
  }

  /** Returns a deterministically shuffled copy of an array. */
  shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }
}

/** Formats a UTC Date to YYYY-MM-DD deterministically. */
export function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses YYYY-MM-DD into a UTC midnight Date. */
export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Adds days to a YYYY-MM-DD string, returning a YYYY-MM-DD string. */
export function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return toIsoDate(dt);
}

/** Returns whole-day difference (b - a) between two YYYY-MM-DD strings. */
export function diffDaysIso(startIso: string, endIso: string): number {
  const ms = parseIsoDate(endIso).getTime() - parseIsoDate(startIso).getTime();
  return Math.round(ms / 86_400_000);
}
