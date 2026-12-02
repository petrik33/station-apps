# STATION — DESIGN SYSTEM (STN-DS-01)

Status: draft v1 · applies to every Station app. Specimen: `design/station-specimen.html`.

## 1. Idea

Factory Records labelled releases FAC 1 … FAC 300 and let the number *be* the identity —
no logo on the sleeve, just type, a grid and a catalogue number. Station does the same, with
random numbers instead of a sequence: **STATION 176** is the family; each app is a member of it.

Consequences, and they are binding:

- **No symbol.** Identity = the wordmark set in type + the catalogue number. Nothing to draw,
  nothing to export, no favicon art beyond a number on a colour plate.
- **Numbers are content.** Every app exposes catalogue IDs (`STN-176-07`) in mono, tabular.
- **Restraint is the brand.** Monochrome structure, one accent that only marks state.

## 2. Type

Two families, and the split means something: **human text vs machine text**.

| role | face | use |
|---|---|---|
| UI / display | Archivo (candidate A) or IBM Plex Sans (B) | headings, labels, body, buttons |
| machine | JetBrains Mono (A) / IBM Plex Mono (B) | catalogue no., timers, counts, log lines, the watermark |

Weights: 400 / 500 / 600 only. No italics, no condensed, no serif.

Scale — seven steps, 1.4 ratio, 4px baseline grid. Never invent an eighth.

```
56/1.02/-3%  600   display       101
40/1.05/-2%  600   page title    102
28/1.15/-1%  500   section       103
20/1.3/0     500   lead          104
15/1.5/0     400   body          105   ← the working size
13/1.45/0    400   secondary     106
11/1.4/+14% mono   label         107
```

Rules: `font-variant-numeric: tabular-nums` on **every** live number (timers must not jitter).
Uppercase + tracking only for mono labels, never for body copy. No text smaller than 11px.

## 3. Space, geometry, elevation

- Spacing: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 72. Nothing between.
- Radius: 2px. Circles only for state dots.
- **Elevation does not exist.** No shadow, no blur, no glass. A surface is flat, or separated
  by a 1px rule. `--st-line` is the busy rule, `--st-line-strong` the deliberate one.
- Grid: 12 col desktop / 4 mobile, 24px page margin, 1280 max width.

## 4. Colour

Eight neutrals + one accent. Accent is a **state signal**, and it has exactly five jobs:

1. primary action (filled button)
2. the thing currently playing / currently selected
3. active row (13% wash, never a filled panel)
4. keyboard focus ring (2px, 2px offset)
5. the current value in a single-series chart

Nowhere else. Never a gradient, never a glow, never a decorative border. Budget: **<5% of lit
pixels** on any screen. If two things are accented, one is a bug.

Candidates (pick one — it's the whole brand):

| name | value | character |
|---|---|---|
| Signal | `#FF4B1F` | hot, industrial, "on air". Adjacent to danger — keep it away from destructive actions. |
| Field | `#C7F03C` | acid lime. Maximum voltage on black, cheapens on paper. |
| Cobalt | `#3B5BFF` | technical, calm, instrument-like. Least warm, most ownable. |

Two themes ship from day one: **Night** (default, `#0B0B0C` ink-black) and **Paper**
(`#EFEDE6` stock). The accent adapts — in Paper it is darkened ~22% for text use
(`--st-accent-text`), because raw `#FF4B1F` on paper only reaches ~3.1:1.

## 5. Motion

90ms (state) / 140ms (default) / 220ms (panel). One curve: `cubic-bezier(.2,0,0,1)`.
Motion confirms a state change; it never announces itself, never loops, never bounces.
`prefers-reduced-motion` → all transitions off.

## 6. The mark

One per screen, always composed last:

```
STATION 176     9px mono · +16% tracking · uppercase · tabular
                color: muted ink @ 55% · pointer-events: none
                bottom-right padding slot of the root surface,
                or inside the status/footer bar
```

It is a signature, not a badge: never repeated, never interactive, never scaled up, never on
top of content. Component: `<StationMark n="176" />` → renders `STATION 176`.

## 7. Tokens (the only source of truth)

Names are `--st-*`, three layers only: primitive → semantic → nothing. Components never define
their own colours; they consume semantic tokens.

```css
:root{
  --st-font-ui:…; --st-font-mono:…;
  --st-s1:4px; … --st-s8:72px;
  --st-r:2px; --st-hair:1px;
  --st-t-fast:90ms; --st-t-base:140ms; --st-t-slow:220ms;
  --st-ease:cubic-bezier(.2,0,0,1);
}
[data-theme="night"]{
  --st-bg:#0b0b0c; --st-surface:#131315; --st-raise:#191a1c;
  --st-line:#26262a; --st-line-strong:#3b3b40;
  --st-fg:#eaeae6; --st-muted:#8a8a84; --st-faint:#5c5c58;
  --st-accent:#ff4b1f; --st-accent-ink:#0b0b0c;
  --st-accent-text:var(--st-accent);
  --st-accent-wash:color-mix(in oklab, var(--st-accent) 13%, transparent);
}
[data-theme="paper"]{ /* … stock palette, accent darkened */ }
```

Authoring flow: `packages/tokens/tokens.ts` (typed object) → 40-line Node script → `tokens.css`
+ `tokens.d.ts`. No Style Dictionary, no Tailwind config, no build plugin. Theme and accent are
`data-` attributes on `<html>`; a theme switch is one attribute write, not a re-render.

## 8. Component inventory (deliberately small)

Button (primary / secondary / ghost / disabled) · Icon button · Field + label · Toggle ·
List row (default / active) · Table (selectable row) · Transport bar · Stat readout ·
Bar strip (one series) · Empty state · Dialog · Toast · Status bar.

Icons: outline, 1.25px stroke, 20px box, and only where a word would be longer than the icon
(play/pause, settings, close, chevron). No icon set beyond that. No illustration, no emoji.

## 9. Voice

Labels are mono, uppercase, and short: `LISTENED`, `SESSIONS`, `RESCAN LIBRARY`. Sentences are
lowercase-calm, no exclamation marks, no jokes in errors, no "Oops". Errors state what happened
and what to do: `Stream unreachable. Check the address and retry.`

## 10. Definition of done (per screen)

- [ ] no accent on anything that isn't state
- [ ] ≤3 type sizes visible at once on a utility screen
- [ ] no shadows, no gradients, no radius > 2px
- [ ] every number tabular
- [ ] focus ring visible on tab order
- [ ] watermark present exactly once
- [ ] Night + Paper both checked
- [ ] works at 360px and 1440px
