# STATION 176 — IMPLEMENTATION PLAN (STN-PL-01)

Read `FEASIBILITY-STATION-176.md` first. This document assumes: personal app, Spotify Premium,
Dev Mode, no backend, local files only.

## 1. What makes it radio and not a shuffle

A playlist player is *stateful*: it remembers where you were. Radio is *timeful*: the broadcast
exists whether you're listening or not.

So every station owns a **timeline** — a mathematical object derived from `(seed, track pool,
start instant)` — and the listener always joins it at `now`:

```
Station 104.7  "Night Drive"
  pool order  : deterministic shuffle of the pool, seeded
  lap         : one pass over the pool (≈ 3–4 h)
  timeline    : lap 0 starts at station.epoch; each track occupies durationMs
  tune in at T→ the algorithm returns the track covering T and the offset into it
```

Consequences, all of which fall out for free:

- Tune to a station and you land **mid-song**, at the correct second.
- Switch to the neighbour station and back after ten minutes — the song has moved on by exactly
  ten minutes, or you're two tracks further. No two stations ever "restart" for you.
- Close the app for a day; reopen it; the station is where it should be.
- Two people on the same account/machine see the same station at the same second.
- No scheduling daemon, no cron, no queue to maintain: `at(t)` is a pure function.

The player does one job: make the audio match `at(now)`. If it drifts more than ~2s, it seeks.

### Algorithm (as implemented in `packages/core/src/timeline.ts`)

```
at(t):
  seg = last version whose .from <= t          // versions are cutover points
  x   = t - seg.from
  loop:                                        // laps are cheap, ~1 per 3h
    lapTotal = sum(seg.order.map(duration))
    if x >= lapTotal: x -= lapTotal; lap++; continue
    for track in seg.order:                    // seg.order is already shuffled
      if x < track.duration: return {track, offsetMs: x, startsAt: t - x, endsAt: …}
      x -= track.duration
```

Properties we test, because they *are* the product:

1. Determinism — same station, same instant → same track, in any process, forever.
2. No gaps and no overlaps — `endsAt(n) === startsAt(n+1)`.
3. Continuity across a pool refresh — a cutover never moves a track already playing.
4. Monotonicity — `at(t)` never returns an earlier track than `at(t−1)` inside a version.

### Pool refresh ("update the station in background")

Triggered by opening a station, or an explicit `RESCAN`. Not polled.

```
candidates := saved tracks ∪ top tracks (short/medium) ∪ own playlists ∪
              (artists of pool tracks → their albums → album tracks)
score      := tag similarity to station vector
            + co-occurrence with pool tracks in your playlists
            + recency of your listening
            - already in pool
take top N (N ≈ pool size × 0.3), append to pool, bump version
cutover    := end of the currently playing track  ← never mid-song
```

No `/recommendations` exists, so **expansion runs through albums**: `GET /artists/{id}/albums`
and `GET /albums/{id}/tracks` are both still allowed, and that's the only legal tree-walk left.
Everything fetched is cached; the walk is rate-limit aware and resumable.

## 2. Data model

```ts
// shared, source-agnostic
type TrackRef = {
  id: string;              // source-qualified: "sp:4uLU6hMCjMI75M1A2tKUQC" | "local:…"
  title: string; artist: string; album: string;
  durationMs: number;
  artUrl?: string;
  tags: string[];          // "night", "synth", "slow", "melancholy" …
};

type Station = {
  id: string;              // "stn-176-07"
  number: number;          // 176 — the family
  slug: string;
  name: string;
  description: string;
  frequency: number;       // 87.5 … 107.9, one decimal, assigned once, stable
  seed: number;            // stable; re-rolling it is "re-tuning" the station
  epochMs: number;         // when lap 0 began
  versions: StationVersion[];   // cutover points, ascending
  source: 'spotify' | 'local' | 'stream';
};

type StationVersion = {
  fromMs: number;
  order: TrackRef[];       // the shuffled pool for this version
};
```

Storage (local files, `@station/store`):

```
<appdata>/station176/
  profile.json          // tokens, scopes, expiry — never in localStorage
  stations/<id>.json    // Station as above
  catalogue/tracks.json // TrackRef cache, keyed by id
  plays.jsonl           // append-only: {ts, stationId, trackId, offsetMs, durationMs, event}
  settings.json
```

`plays.jsonl` is the only thing that grows. Stats (top artists, hours per station, favourite hour
of day) are derived on read, cached for the session. Export = copy the folder.

## 3. Source abstraction (the part that makes it future-proof)

```ts
interface Source {
  id: 'spotify' | 'local';
  search(q: string): Promise<TrackRef[]>;
  savedTracks(): AsyncIterable<TrackRef>;
  topTracks(): AsyncIterable<TrackRef>;
  playlists(): AsyncIterable<{ id: string; name: string; tracks: TrackRef[] }>;
  expand(artistIds: string[]): AsyncIterable<TrackRef>;   // albums → tracks
  tags(track: TrackRef): Promise<string[]>;
}

interface Player {
  load(track: TrackRef, offsetMs: number): Promise<void>;
  play(): Promise<void>; pause(): Promise<void>;
  seek(ms: number): Promise<void>;
  position(): Promise<number>;
  on(evt: 'ended' | 'error' | 'position', cb): void;
}
```

Two `Player` implementations from day one, even before the second source exists:
`SpotifyPlayer` (Web Playback SDK) and `FakePlayer` (a `setInterval` clock). The fake one lets the
entire app — tuning, timeline, stats, UI — run and be tested **without a Spotify account**. That
is the single biggest de-risking move in this plan.

## 4. Screen surfaces

| screen | surface type | content |
|---|---|---|
| Tuner | Operate | dial strip of stations by frequency, big now-playing, transport, live clock |
| Station | Explore | description, cover plate, pool size, last refresh, `RESCAN` |
| Library / Log | Monitor | sessions, hours, top artists, skipped ratio |
| Settings | Configure | theme, accent, storage path, Spotify connection, cache size |

Visual language: `docs/DESIGN-SYSTEM.md`. The tuner uses **mono for frequency and time**, accent
for the currently tuned station only. One station is "on air" at any moment; the rest are dim.

## 5. Milestones

**M0 — skeleton (done in this branch).** pnpm workspace, tokens, timeline algorithm + tests,
design-system UI primitives, a page rendering three seeded stations from the fake clock.

**M1 — Spotify identity.** OAuth PKCE in the web app, loopback listener in Tauri, token refresh,
`/me`, `/me/playlists`, `/me/tracks`, cached catalogue file. Acceptance: log in, see your
playlists as station candidates, survive a restart without re-login.

**M2 — real audio.** Web Playback SDK, `SpotifyPlayer`, drift correction, seek-on-join.
Acceptance: tune into a station at an arbitrary moment and land at the correct offset within 2s.
**Gate: verify SDK playback inside WebView2 first.**

**M3 — stations.** Frequency assignment, descriptions, cover plates, pool refresh with cutover,
vibe tagging (Last.fm tags + playlist provenance), 6–8 curated stations over your own library.

**M4 — polish.** Log/stats views, keyboard-first control (space, ←/→ = previous/next station,
N = next track), tray + media keys, `prefers-reduced-motion`, first-run empty state.

**M5 — second source (optional).** `LocalSource` over your own files with a real Web Audio
engine: crossfades, jingles, actual "your own playback". The clock, UI and stats don't change.

## 6. Risks, ranked

| risk | impact | mitigation |
|---|---|---|
| Widevine blocked in WebView2 | no desktop audio | test in M1; fallback = browser tab player + app as remote |
| Spotify changes/removes more endpoints | feature loss | everything behind `Source`; cache-first; no endpoint used where a local derivation works |
| Dev Mode 5-user cap | no growth | accept it; the app is an instrument, not a service |
| Rate limits (429) during expansion | slow refresh | queue with backoff, resumable cursor, refresh only on request |
| Timeline drift when playback stalls | "radio" feel breaks | re-sync on every `positionchange`; if `|audio − timeline| > 2s`, seek |
| Legal (SDK not for commercial use) | can't sell it | personal/free use only; attribution in status bar |

## 7. Explicit non-goals for v1

No social features, no accounts of our own, no server, no podcast support, no lyrics, no offline
downloads, no crossfade (impossible on the SDK), no mobile native build, no recommendation ML.
