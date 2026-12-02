import { hash32, seededShuffle } from './prng.ts';
import type { Station, StationVersion, TrackRef } from './types.ts';

export const FREQ_MIN = 87.5;
export const FREQ_MAX = 107.9;

/**
 * A station's frequency is assigned once from its identity and then never changes.
 * It is a number, not a radio band — but it has to *look* like a dial position and be unique
 * inside the family, so collisions walk forward along the band.
 */
export function assignFrequency(identity: string, taken: readonly number[] = []): number {
  const steps = Math.round((FREQ_MAX - FREQ_MIN) * 10) + 1; // 205 positions incl. both ends
  const start = hash32(identity) % steps;
  for (let i = 0; i < steps; i++) {
    const index = (start + i * 37) % steps; // 37 is coprime with 205 → visits every slot
    const value = Math.round((FREQ_MIN * 10 + index)) / 10;
    if (!taken.some((t) => Math.abs(t - value) < 0.05)) return value;
  }
  return FREQ_MIN;
}

export function formatFrequency(f: number): string {
  return f.toFixed(1);
}

export interface CreateStationInput {
  slug: string;
  name: string;
  description: string;
  seed: number;
  tracks: readonly TrackRef[];
  epochMs: number;
  number?: number;
  takenFrequencies?: readonly number[];
  source?: Station['source'];
}

/**
 * Builds a station: identity, frequency, stable seed, shuffled pool, epoch.
 * Throws on an empty pool — a station with nothing to play isn't a station yet.
 */
export function createStation(input: CreateStationInput): Station {
  if (input.tracks.length === 0) throw new Error(`Station ${input.slug} has no tracks`);
  const id = `${input.slug}`;
  const order = seededShuffle(input.tracks, input.seed);
  const version: StationVersion = { fromMs: input.epochMs, order };
  return {
    id,
    number: input.number ?? 176,
    slug: input.slug,
    name: input.name,
    description: input.description,
    frequency: assignFrequency(id + input.name, input.takenFrequencies ?? []),
    seed: input.seed,
    epochMs: input.epochMs,
    versions: [version],
    source: input.source ?? 'spotify'
  };
}

/**
 * Pool refresh: append a new version that takes over at `cutoverMs`.
 * Tracks already in the pool keep their relative order; new tracks are interleaved
 * deterministically from a derived seed, so a refresh is reproducible too.
 */
export function refreshStation(
  station: Station,
  added: readonly TrackRef[],
  cutoverMs: number
): Station {
  const current = station.versions[station.versions.length - 1];
  if (!current) throw new Error('Station has no versions');
  const known = new Set(current.order.map((t) => t.id));
  const fresh = added.filter((t) => !known.has(t.id));
  if (fresh.length === 0) return station;

  const merged = [...current.order, ...seededShuffle(fresh, station.seed ^ fresh.length)];
  const version: StationVersion = { fromMs: cutoverMs, order: merged };
  return { ...station, versions: [...station.versions, version] };
}

export function stationDuration(station: Station): number {
  const last = station.versions[station.versions.length - 1];
  return last ? last.order.reduce((sum, t) => sum + t.durationMs, 0) : 0;
}
