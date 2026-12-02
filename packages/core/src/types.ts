/** Shared domain types. Deliberately source-agnostic: Spotify is one source, not the product. */

export interface TrackRef {
  /** Source-qualified: `sp:4uLU6hMCjMI75M1A2tKUQC`, `local:<hash>`, `stream:<url>` */
  id: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  artUrl?: string;
  /** vibe tags, lowercase: night, slow, synth, melancholy … */
  tags?: string[];
}

export interface StationVersion {
  /** Instant this version takes over. Never moves an already-playing track. */
  fromMs: number;
  /** Shuffled pool for this version. */
  order: readonly TrackRef[];
}

export interface Station {
  id: string;
  /** family number, e.g. 176 */
  number: number;
  slug: string;
  name: string;
  description: string;
  /** 87.5 … 107.9, one decimal, stable for the life of the station */
  frequency: number;
  seed: number;
  epochMs: number;
  versions: StationVersion[];
  source: 'spotify' | 'local' | 'stream';
}

export interface Playhead {
  track: TrackRef;
  /** how far into the track we are */
  offsetMs: number;
  /** absolute instants */
  startsAt: number;
  endsAt: number;
  /** full laps completed since this version began — useful for "rotation 3" */
  lap: number;
  versionFromMs: number;
}

export interface PlayEvent {
  at: number;
  stationId: string;
  trackId: string;
  offsetMs: number;
  durationMs: number;
  kind: 'play' | 'skip' | 'complete';
}
