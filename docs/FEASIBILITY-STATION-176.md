# STATION 176 — FEASIBILITY (STN-FS-01)

Written against the Spotify Web API as it exists **Dec 2026**. Sources listed at the bottom.
Short answer up front, because the honest answer is conditional.

## Verdict

| question | answer |
|---|---|
| Can it be built? | **Yes.** Every feature you described is implementable. |
| Can it ship to the public? | **No** — not through Spotify. Dev Mode is capped at **5 users**, and Extended Quota has been **organizations-only since May 2025**. |
| Can it play audio with its own engine? | **No** for Spotify content. Yes if the source is local files or a stream service. |
| Can it have its own scheduler / station clock / tuning? | **Yes, fully** — and this is the part that makes it GTA-radio, not a playlist player. |

So: **build it as a personal instrument for you + up to five friends, with Spotify Premium.**
That is a legitimate, stable target. Everything below assumes that.

## The three hard walls

1. **5 users, Premium required.** Dev Mode caps an app at five authenticated users and the
   developer account itself must be Premium (Feb 2026 change). Extended quota — required for
   more — needs a registered company, 250k MAU, launched service. An individual hobby app
   cannot get it. Plan the product as single-user-with-guests, not as a startup.
2. **No audio pipeline of your own.** Spotify audio only plays through the Web Playback SDK
   (Premium, DRM). You get play/pause/seek/queue and events; you do **not** get the PCM stream,
   so: no crossfades, no jingles over music, no gapless control, no visualizer, no offline.
   30-second previews are also gone for new apps (Nov 2024), so there's no "cheap own-player"
   loophole either.
3. **No taste data.** `audio-features`, `audio-analysis`, `recommendations`, `related-artists`
   were closed to new apps on 27 Nov 2024. There is no BPM, energy, valence, danceability, or
   "sounds like". Mood/genre classification has to be **built**, from metadata you're still
   allowed to read.

## What got removed that this app would have leaned on

| removed | what we do instead |
|---|---|
| `/recommendations` | own candidate generation: co-occurrence in your playlists, artist → albums → album tracks (both still allowed), external tag APIs |
| `/audio-features`, `/audio-analysis` | vibe tags from Last.fm / MusicBrainz tags + playlist provenance + your own skip/save behaviour |
| `/artists/{id}/related-artists` | artist tag overlap computed locally (cache 1 artist = N tags) |
| `GET /tracks?ids=` (bulk, Feb 2026) | never needed in bulk: playlist items already embed full track objects; anything else is one-at-a-time + cached |
| `search` limit 50 → **10** | search is for finding one known thing, not for discovery |
| `track.popularity` / `artist.popularity` / `followers` | score by your own play counts, not global popularity |
| 30s `preview_url` | not used at all |
| `GET /users/{id}/playlists` | `GET /me/playlists` — and only **your** playlists return their items (other users' playlists return metadata only) |

## Auth is fine, and serverless is fine

- **Authorization Code + PKCE**, no client secret, no backend. Refresh token lives in the local
  file store.
- **Web**: redirect to `https://<your-host>/callback`.
- **Desktop (Tauri)**: Spotify forbids custom schemes. It allows **loopback HTTP only**
  (`http://127.0.0.1:PORT/callback`; `localhost` is explicitly rejected). So the desktop shell
  runs a 30-line local listener on a fixed port, opens the system browser, catches the code on
  127.0.0.1, and exchanges it. This is exactly how `gcloud`/`rclone` do it.
- Scopes needed: `user-library-read`, `playlist-read-private`, `user-top-read`,
  `user-read-playback-state`, `user-modify-playback-state`, `streaming`, `user-read-email`.

## The one genuinely uncertain thing

**Web Playback SDK inside a Tauri WebView2 window.** Microsoft's docs claim EME/Widevine support
in WebView2, and the SDK claims Edge support, but Widevine availability depends on the installed
Edge runtime and playback may be refused. **Test this on day one**, before any UI work. If it
fails, the fallback is clean: the SDK runs in the user's real browser tab, and the Tauri app is a
remote control for that Spotify Connect device (the API lets you transfer playback between
devices). Slower, but the whole design still stands.

## Consequences for the product design

- **The station clock is the product.** Since we can't own the audio, the thing that makes it
  feel like radio is that a station has a *continuous timeline* you tune into mid-song. That is
  pure logic — no API, no audio, fully testable. It's also the piece Spotify can't take away.
- **Caching is not an optimisation, it's structural.** Search capped at 10, no bulk fetch, strict
  rate limits. Everything read once goes into the local catalogue file and stays there.
- **Vibe tags must be yours.** Build a `tags` table early; every station's identity depends on it.
- **Refresh is a background job with a cutover point**, not a mutation. New tracks enter at the
  next track boundary so the timeline never jumps under the listener.
- **Attribution is a legal requirement**, not a nicety: Spotify logo + "Playback powered by
  Spotify", track/artist links to open.spotify.com. Keep it in the status bar.
- **Don't build a metadata mirror.** Spotify's terms restrict caching catalogue content; keep the
  cache scoped to what's needed for the stations you actually have, and let it expire.

## Bottom line

Build it. Ship it to yourself and five friends. Design the source layer so a **local-files**
source (real own playback, real crossfades) and an **internet-radio** source can be added later
without touching the clock, the UI or the stats — because that's where this becomes a public
product, and Spotify is where it becomes a beautiful personal instrument.
