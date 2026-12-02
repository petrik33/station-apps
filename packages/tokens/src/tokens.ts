/**
 * STATION design tokens — the single source of truth.
 * Edit here, run `pnpm tokens`, never hand-edit tokens.css.
 */

export const font = {
  ui: '"Archivo", "Helvetica Neue", Arial, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
} as const;

/** 4px baseline grid. Nothing between these steps, ever. */
export const space = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 24, s6: 32, s7: 48, s8: 72 } as const;

export const radius = { r: 2, hair: 1 } as const;

export const motion = {
  fast: 90,
  base: 140,
  slow: 220,
  ease: 'cubic-bezier(.2,0,0,1)'
} as const;

/** Seven steps. There is no eighth. */
export const type = {
  display: { size: 56, line: 1.02, track: '-0.03em', weight: 600 },
  title: { size: 40, line: 1.05, track: '-0.02em', weight: 600 },
  section: { size: 28, line: 1.15, track: '-0.01em', weight: 500 },
  lead: { size: 20, line: 1.3, track: '0', weight: 500 },
  body: { size: 15, line: 1.5, track: '0', weight: 400 },
  small: { size: 13, line: 1.45, track: '0', weight: 400 },
  label: { size: 11, line: 1.4, track: '0.14em', weight: 400 }
} as const;

export const accentPrimitives = {
  signal: '#ff4b1f',
  field: '#c7f03c',
  cobalt: '#3b5bff'
} as const;

export type ThemeName = 'night' | 'paper';
export type AccentName = keyof typeof accentPrimitives;

export const themes: Record<ThemeName, Record<string, string>> = {
  night: {
    'bg': '#0b0b0c',
    'surface': '#131315',
    'raise': '#191a1c',
    'line': '#26262a',
    'line-strong': '#3b3b40',
    'fg': '#eaeae6',
    'muted': '#8a8a84',
    'faint': '#5c5c58',
    'accent-ink': '#0b0b0c',
    'accent-text': 'var(--st-accent)',
    'accent-wash': 'color-mix(in oklab, var(--st-accent) 13%, transparent)'
  },
  paper: {
    'bg': '#efede6',
    'surface': '#f7f5f0',
    'raise': '#ffffff',
    'line': '#d9d4c9',
    'line-strong': '#b3ada0',
    'fg': '#131313',
    'muted': '#6b6862',
    'faint': '#8e8a82',
    'accent-ink': '#0b0b0c',
    'accent-text': 'color-mix(in oklab, var(--st-accent) 78%, #000)',
    'accent-wash': 'color-mix(in oklab, var(--st-accent) 17%, transparent)'
  }
};

export const accentInk: Record<AccentName, string> = {
  signal: '#0b0b0c',
  field: '#0b0b0c',
  cobalt: '#ffffff'
};
