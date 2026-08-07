import { duration, elevation, radii, spacing, typeScale, zIndex } from './tokens';

/**
 * The semantic shape every screen/component actually consumes. Raw token
 * ramps (`neutral`, `accent`, `logAction`, ...) live in `tokens.ts`; this
 * file maps them onto meaningful names ("background", "textPrimary",
 * "logAction") so a theme swap (light/dark, or a future brand refresh)
 * never touches a component file.
 */
export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;

  textPrimary: string;
  textSecondary: string;
  textOnAccent: string;
  textDisabled: string;

  accent: string;
  accentPressed: string;
  accentSubtle: string;

  /** Reserved exclusively for the LOG REP action — see tokens.ts. */
  logAction: string;
  logActionPressed: string;
  logActionSubtle: string;

  /** Athlete finished faster than target ("ahead of pace"). */
  paceAhead: string;
  /** Athlete finished slower than target ("behind pace"). */
  paceBehind: string;
  paceOnTarget: string;
  paceSkipped: string;

  warning: string;
  warningSubtle: string;
  danger: string;
  dangerSubtle: string;

  overlay: string;
}

export interface Theme {
  mode: 'light' | 'dark';
  color: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  type: typeof typeScale;
  duration: typeof duration;
  elevation: typeof elevation;
  zIndex: typeof zIndex;
}
