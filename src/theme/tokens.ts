/**
 * Design tokens — the single source of truth for every color, spacing,
 * typography, and radius value used anywhere in the app.
 *
 * This file is PLAIN DATA: no React, no CSS, no platform APIs. That's
 * deliberate — when onTrack ports to React Native / Expo, these values
 * carry over untouched. Only the *consumer* (CSS-in-JS style objects on
 * web vs. StyleSheet.create on native) needs to be rewritten; nothing here
 * does.
 *
 * Nothing outside `theme/` should hardcode a hex color, a raw px number,
 * or a font size. Reach for a token (usually via the semantic `Theme`
 * objects in `themes.ts`) instead.
 */

/** Neutral ramp — used for backgrounds, surfaces, borders, and text. */
export const neutral = {
  0: '#FFFFFF',
  50: '#F5F7F9',
  100: '#E8ECF1',
  200: '#D3DAE3',
  300: '#AEB9C7',
  400: '#8792A2',
  500: '#636E7F',
  600: '#4A5363',
  700: '#333B48',
  800: '#1F2530',
  900: '#12161D',
  950: '#0B0F14',
} as const;

/** Brand / accent ramp — used for START and general primary actions. */
export const accent = {
  100: '#DCEBFF',
  300: '#8FC1FF',
  500: '#2F86EB',
  600: '#1F6FD1',
  700: '#1857A8',
} as const;

/** A second, deliberately distinct hue reserved for the LOG REP action —
 * never reused for anything else, so it stays instantly recognizable
 * against START (accent) and destructive actions (danger). */
export const logAction = {
  100: '#D8F5E9',
  300: '#7FE0B8',
  500: '#1FAE75',
  600: '#178F5F',
  700: '#12734C',
} as const;

/** Semantic status colors — pace feedback, warnings, destructive actions. */
export const status = {
  successLight: '#D4F3E1',
  success: '#2FAE66',
  successDark: '#1F8A4F',
  dangerLight: '#FBDCDC',
  danger: '#E5484D',
  dangerDark: '#B93A3E',
  warningLight: '#FCE8C9',
  warning: '#E0913B',
  warningDark: '#B8721F',
} as const;

/** 4px-based spacing scale. Use these instead of literal px/rem values. */
export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
  massive: 64,
} as const;

export const radii = {
  none: 0,
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const typeScale = {
  fontFamily:
    "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  monoFontFamily:
    "'SF Mono', 'JetBrains Mono', 'Roboto Mono', ui-monospace, monospace",
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    display: 40,
    giant: 64,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: 1.1,
    normal: 1.4,
    relaxed: 1.6,
  },
} as const;

/** Motion durations in ms — for UI transitions (not audio scheduling). */
export const duration = {
  fast: 120,
  base: 200,
  slow: 320,
} as const;

export const elevation = {
  none: 'none',
  low: '0 1px 2px rgba(11, 15, 20, 0.16)',
  medium: '0 4px 12px rgba(11, 15, 20, 0.24)',
  high: '0 12px 32px rgba(11, 15, 20, 0.36)',
} as const;

/** Stacking order for layered UI (confirm dialogs, modals). Centralized
 * rather than a literal in each component. */
export const zIndex = {
  base: 0,
  overlay: 100,
} as const;
