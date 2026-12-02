import type { Playhead, StationVersion, TrackRef } from './types.ts';

/**
 * A station's broadcast timeline.
 *
 * Pure function of (versions, t): the same station always returns the same track for the same
 * instant, in any process, on any device, forever. That is what makes it radio instead of a
 * playlist: the broadcast exists whether or not anyone is listening.
 *
 * Layout: a version's pool is ordered (already shuffled). One pass over that order is a "lap".
 * Lap 0 starts at version.fromMs. Track n occupies [start, start + durationMs).
 */
export class Timeline {
  readonly versions: readonly StationVersion[];
  private readonly lapTotals: number[];

  constructor(versions: readonly StationVersion[]) {
    if (versions.length === 0) throw new Error('Timeline needs at least one version');
    const sorted = [...versions].sort((a, b) => a.fromMs - b.fromMs);
    for (const v of sorted) {
      if (v.order.length === 0) throw new Error(`Empty pool in version @${v.fromMs}`);
      if (v.order.some((t) => t.durationMs <= 0)) {
        throw new Error(`Track with non-positive duration @${v.fromMs}`);
      }
    }
    this.versions = sorted;
    this.lapTotals = sorted.map((v) => v.order.reduce((sum, t) => sum + t.durationMs, 0));
  }

  /** The version whose cutover is the latest one at or before `t`. */
  versionAt(t: number): { version: StationVersion; index: number } | null {
    let found: { version: StationVersion; index: number } | null = null;
    for (let i = 0; i < this.versions.length; i++) {
      const v = this.versions[i] as StationVersion;
      if (v.fromMs <= t) found = { version: v, index: i };
      else break;
    }
    return found;
  }

  /** What is playing at instant `t`, and how far into it we are. */
  at(t: number): Playhead | null {
    const hit = this.versionAt(t);
    if (!hit) return null;
    const { version, index } = hit;
    const lapTotal = this.lapTotals[index] as number;

    let x = t - version.fromMs;
    let lap = 0;
    if (x < 0) return null;
    while (x >= lapTotal) {
      x -= lapTotal;
      lap++;
    }

    for (const track of version.order) {
      if (x < track.durationMs) {
        const startsAt = t - x;
        return {
          track,
          offsetMs: x,
          startsAt,
          endsAt: startsAt + track.durationMs,
          lap,
          versionFromMs: version.fromMs
        };
      }
      x -= track.durationMs;
    }
    return null; // unreachable while durations are positive
  }

  /**
   * The next `count` tracks starting at `t` (current one included), for an "up next" strip.
   * Walks the same deterministic order; crosses laps and version cutovers correctly.
   */
  upcoming(t: number, count: number): TrackRef[] {
    const out: TrackRef[] = [];
    let cursor = t;
    let guard = 0;
    while (out.length < count && guard++ < 10_000) {
      const hit = this.at(cursor);
      if (!hit) break;
      out.push(hit.track);
      cursor = hit.endsAt;
    }
    return out;
  }

  /** Total duration of one lap of the active version — used by the UI ("3h 12m rotation"). */
  lapDurationAt(t: number): number {
    const hit = this.versionAt(t);
    return hit ? (this.lapTotals[hit.index] as number) : 0;
  }
}

/** Convenience: build a single-version timeline for a fresh station. */
export function timelineOf(order: readonly TrackRef[], epochMs: number): Timeline {
  return new Timeline([{ fromMs: epochMs, order }]);
}

/** mm:ss, or h:mm:ss past an hour. Tabular figures belong to the renderer, not here. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}
