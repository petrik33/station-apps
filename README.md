# STATION

A personal catalogue of small, fast, local-first tools and instruments.
Every app is stamped with the family number **176** and its own random catalogue number.

Identity is typeset, never drawn — see `docs/DESIGN-SYSTEM.md`.

## Contents

```
apps/          apps (web + desktop shells, one per product)
packages/      shared: tokens, ui, core, store
docs/          design system, feasibility, plans, decisions
design/        specimens and brand scratch (not shipped)
```

## First member

**STATION 176** — a radio for Spotify libraries: stations with descriptions, cover plates and
random FM frequencies, each with a continuous broadcast timeline you tune into mid-song.

- Feasibility and API constraints: `docs/FEASIBILITY-STATION-176.md`
- Architecture and milestones: `docs/PLAN-STATION-176.md`

## Commands

```bash
pnpm install
pnpm dev            # web app
pnpm test           # core algorithms
pnpm build          # static build
```

Requires Node 22+ and pnpm 9+.
