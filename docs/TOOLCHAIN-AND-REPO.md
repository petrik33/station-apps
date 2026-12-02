# STATION — TOOLCHAIN & REPO (STN-ARCH-01)

Status: proposal v1. Machine check: node 26.12.1, pnpm 12, git 2.56, VS 2022 (MSVC), WebView2
158 — **rustc/cargo not installed** (rustup is the only missing piece for Tauri).

## 1. Stack

| layer | choice | why this and not the alternative |
|---|---|---|
| language | TypeScript strict | one language across web + desktop UI |
| framework | **SvelteKit 2 + Svelte 5 (runes)** | ~10kb runtime, no hydration cost when prerendered, least code per screen. React would add 45kb + more boilerplate for the same result; Solid is smaller but a thinner ecosystem. |
| bundler | Vite 7 (both targets) | same config mindset, instant HMR |
| web deploy | `adapter-static` + prerender → Cloudflare Pages / GitHub Pages | serverless by requirement, no Node runtime to host |
| desktop | **Tauri v2** over a Vite/Svelte SPA | 3–10MB binary vs Electron's 90MB+, uses system WebView2, Rust gives real FS/audio access. Cost: rustup + C++ toolchain (~10min, one-time) |
| styling | plain CSS + `--st-*` tokens, Svelte scoped styles | the design system *is* the shared library — Tailwind would duplicate it and drift. Components + tokens, no utility soup. |
| state | Svelte 5 runes + `@station/core` stores | no Redux/Zustand; local-first state is small |
| persistence | **file-based**, one interface, three adapters | see §4 |
| tests | Vitest + Playwright | only where state logic or a flow is non-obvious |

Explicitly rejected: Next.js (server shape we don't need), Electron (weight), Tailwind (token
drift), any DB server, any auth service.

## 2. Repo shape — one monorepo, many apps

Separate repos with published packages sounds professional but costs you: version bumps, two
PRs per cross-cutting change, `npm link` pain. For one person shipping small apps, **one pnpm
workspace** gives the same separation with none of the friction. Split later only if a lib
needs an independent release cadence.

```
station/                        # git repo, pnpm workspace
├─ pnpm-workspace.yaml
├─ package.json                 # only scripts; no deps
├─ tsconfig.base.json
├─ docs/                        # this file, DESIGN-SYSTEM.md, ADRs
├─ design/                      # specimen html, brand scratch, exported plates
├─ apps/
│  ├─ web/                      # SvelteKit · adapter-static · the public web build
│  ├─ desktop/                  # Vite SPA shell + src-tauri/ (Rust)
│  └─ radio/                    # ← first product: Station 176
│     ├─ src/routes/            # web routes (SvelteKit)
│     ├─ src/desktop/           # desktop entry (mounts the same routes as an SPA)
│     └─ src-tauri/             # optional; thin, no logic
├─ packages/
│  ├─ tokens/                   # @station/tokens   tokens.ts → tokens.css + tokens.d.ts
│  ├─ ui/                       # @station/ui       Svelte components (the design system)
│  ├─ core/                     # @station/core     domain logic, framework-free TS
│  ├─ store/                    # @station/store    persistence interface + adapters
│  └─ config/                   # @station/config   tsconfig / eslint / prettier presets
└─ crates/
   └─ station-core/             # pure Rust: audio scan, tagging, waveform, checksums
```

**The shell pattern** — this is the answer to "how do web and desktop share components":

1. `packages/{tokens,ui,core,store}` — 100% of the product. Zero knowledge of web vs desktop.
2. `apps/radio/src/routes/*` — screens, written once against those packages.
3. Two thin shells: `apps/web` (SvelteKit, prerendered routes) and `apps/radio/src/desktop`
   (Vite SPA that mounts the same route components, hash router).
4. `src-tauri` holds only capabilities: commands for FS, audio device, tray. No business logic —
   if logic lands there, the web app can't have it.

Rule of thumb: **if a file mentions `window.__TAURI__` it belongs in `packages/store` behind an
adapter, not in a screen.**

`apps/desktop` and `apps/radio/src-tauri` may look redundant — desktop is the *packaging* target
(icons, updater, installers); the app content lives in the product app. Start with one product
(`radio`) that ships both targets; add `apps/desktop` only when a second product needs the same
binary.

## 3. Rust: what it is actually for

Rust is not the backend — there is no backend. Rust is the **local capability layer**:

- file/dir scanning, audio metadata + waveform peaks (fast, and the web build does without it)
- OS integration: tray, global hotkeys, media keys, notifications, autostart
- heavy pure computation later (compiled to wasm for the web build when needed)

Everything else — state, routing, stats, formatting — is TS in `packages/core`. Duplicating
logic in Rust is the fastest way to make the two targets diverge.

## 4. Persistence: files, not cookies

One interface in `@station/store`:

```ts
interface Store {
  json<T>(path: string): JsonFile<T>;        // read / write atomically (tmp + rename)
  append(path: string, line: unknown): void; // JSONL, batched every 500ms
  list(dir: string): Promise<string[]>;
  remove(path: string): Promise<void>;
}
```

Adapters: `tauriStore` (app data dir, real files) · `opfsStore` (Origin Private File System) ·
`idbStore` (fallback). Chosen once at boot by capability detection; nothing above sees it.

Stats = **append-only JSONL event log** (`plays.jsonl`), aggregates derived on read and cached.
Crashes can't corrupt it, it diffs well, and "export my data" is a file copy. No SQL until a log
exceeds a few hundred MB — the desktop app can then swap in SQLite without touching callers.

Cookie/localStorage is used for exactly one thing: UI preference (theme, accent, volume), because
it must survive without FS access and is worthless if lost.

## 5. Cascade

```
packages/tokens     ← no deps
packages/core       ← tokens (for format constants), no DOM
packages/store      ← core
packages/ui         ← tokens, ui is pure presentation (+ a11y)
apps/*              ← ui, core, store, tokens
```

`ui` never imports `core`/`store`. That single rule keeps components usable in a landing page.

## 6. Versioning & CI

- libs: `0.x`, bumped together, consumed via `workspace:*` — no publishing needed.
- apps: independent, versioned by content (`STN-176 v0.3.1`).
- GitHub Actions: `web` → static build + deploy preview per PR; `desktop` → `tauri-action`
  matrix (win/mac/linux) on tag. Cache pnpm store + cargo.
- Conventional commits; CHANGELOG only for apps.

## 7. Bootstrap order (each step ends in something runnable)

1. `pnpm init` workspace, `tsconfig.base`, prettier — 10 min.
2. `packages/tokens` + the generator; port the specimen's CSS to `tokens.css`. Verify by
   building the specimen from the tokens instead of hand-written values.
3. `packages/ui` — Start with Button, Field, ListRow, Table, StationMark, StatusBar. Storybook?
   No: one `apps/gallery` route that renders every component in both themes. Cheaper, always current.
4. `packages/store` + `core` for the radio domain (channels, playback, stats).
5. `apps/radio` web, deployed. Then rustup + `pnpm tauri init` for the desktop shell.
6. Second app only after the first one is boring to build — that's when the libs have proven
   themselves.

## 8. Known traps

- **SvelteKit + Tauri routing.** Prerendered SPA routes don't resolve under `tauri://`; use a
  hash router in the desktop shell or build with `ssr:false` + fallback. Decide once, in the
  shell, not per screen.
- **OPFS needs a secure context and a worker for sync access handles.** Keep the IDB fallback.
- **Tauri fs plugin scopes.** Whitelist the app-data dir only; don't hand out `$HOME`.
- **CORS on radio streams.** Many stations block cross-origin; some HLS needs `hls.js`. This is
  a per-source problem, not a system one — the store/audio layer must surface it as a plain
  error, not a crash.
- **Never ship a `window`-dependent module into `core`** — it's also compiled to wasm later.
