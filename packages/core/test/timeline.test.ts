import { describe, it, expect } from 'vitest';
import { Timeline, timelineOf, formatClock } from '../src/timeline.ts';
import { createStation, refreshStation, assignFrequency, formatFrequency } from '../src/station.ts';
import type { TrackRef } from '../src/types.ts';

const tr = (id: string, minutes: number): TrackRef => ({
  id,
  title: id.toUpperCase(),
  artist: 'Artist',
  album: 'Album',
  durationMs: minutes * 60_000
});

const POOL = [tr('a', 3), tr('b', 4), tr('c', 5), tr('d', 2)]; // 14-minute lap
const EPOCH = 1_700_000_000_000;

describe('Timeline', () => {
  it('is deterministic across instances — the broadcast exists without state', () => {
    const t1 = timelineOf(POOL, EPOCH);
    const t2 = timelineOf(POOL, EPOCH);
    for (let i = 0; i < 500; i++) {
      const at = EPOCH + i * 7_919;
      expect(t1.at(at)?.track.id).toBe(t2.at(at)?.track.id);
      expect(t1.at(at)?.offsetMs).toBe(t2.at(at)?.offsetMs);
    }
  });

  it('joins mid-track at the correct offset', () => {
    const tl = timelineOf(POOL, EPOCH);
    const head = tl.at(EPOCH + 90_000); // 1:30 into the first track
    expect(head?.track.id).toBe(POOL[0]?.id);
    expect(head?.offsetMs).toBe(90_000);
    expect(head?.startsAt).toBe(EPOCH);
    expect(head?.endsAt).toBe(EPOCH + 180_000);
  });

  it('has no gaps and no overlaps', () => {
    const tl = timelineOf(POOL, EPOCH);
    let cursor = EPOCH;
    for (let i = 0; i < 200; i++) {
      const head = tl.at(cursor);
      expect(head, `no playhead at ${cursor}`).not.toBeNull();
      expect(head?.startsAt).toBe(cursor);
      cursor = head!.endsAt;
    }
    expect(cursor).toBeGreaterThan(EPOCH + 3 * 3_600_000);
  });

  it('advances exactly with the wall clock', () => {
    const tl = timelineOf(POOL, EPOCH);
    const a = tl.at(EPOCH + 200_000);
    const b = tl.at(EPOCH + 200_000 + 60_000);
    if (a?.track.id === b?.track.id) {
      expect(b!.offsetMs - a!.offsetMs).toBe(60_000);
    } else {
      expect(b!.startsAt).toBe(a!.endsAt);
    }
  });

  it('crosses laps without drifting', () => {
    const tl = timelineOf(POOL, EPOCH);
    const lapMs = 14 * 60_000;
    const first = tl.at(EPOCH + 30_000);
    const nextLap = tl.at(EPOCH + lapMs + 30_000);
    expect(nextLap?.track.id).toBe(first?.track.id);
    expect(nextLap?.lap).toBe(1);
    expect(nextLap?.offsetMs).toBe(first?.offsetMs);
  });

  it('returns null before the station exists', () => {
    const tl = timelineOf(POOL, EPOCH);
    expect(tl.at(EPOCH - 1)).toBeNull();
  });

  it('lists upcoming tracks without duplicates at boundaries', () => {
    const tl = timelineOf(POOL, EPOCH);
    const up = tl.upcoming(EPOCH + 1_000, 4);
    expect(up).toHaveLength(4);
    expect(up[0]?.id).toBe(tl.at(EPOCH + 1_000)?.track.id);
  });

  it('cuts over to a refreshed pool at the given instant, leaving the past untouched', () => {
    const station = createStation({
      slug: 'night-drive',
      name: 'Night Drive',
      description: 'test',
      seed: 176,
      tracks: POOL,
      epochMs: EPOCH
    });
    const after = EPOCH + 6 * 24 * 3_600_000;
    const refreshed = refreshStation(station, [tr('e', 4), tr('f', 3)], after);
    const tl = new Timeline(refreshed.versions);

    expect(tl.at(after - 1)?.versionFromMs).toBe(EPOCH);
    const cut = tl.at(after);
    expect(cut?.versionFromMs).toBe(after);
    expect(cut?.offsetMs).toBe(0);
    expect(cut?.lap).toBe(0);
    expect([...POOL.map((t) => t.id), 'e', 'f']).toContain(cut?.track.id);
  });

  it('refuses an empty pool', () => {
    expect(() => timelineOf([], EPOCH)).toThrow();
  });
});

describe('frequency', () => {
  it('is stable and inside the band', () => {
    const a = assignFrequency('night-driveNight Drive');
    const b = assignFrequency('night-driveNight Drive');
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(87.5);
    expect(a).toBeLessThanOrEqual(107.9);
  });

  it('never collides with a taken frequency', () => {
    const first = assignFrequency('a');
    const second = assignFrequency('a', [first]);
    expect(second).not.toBe(first);
  });

  it('formats to one decimal', () => {
    expect(formatFrequency(104)).toBe('104.0');
    expect(formatFrequency(104.65)).toBe('104.7');
  });
});

describe('formatClock', () => {
  it('formats under and over an hour', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(84_000)).toBe('1:24');
    expect(formatClock(3_858_000)).toBe('1:04:18');
  });
});
