import { accent, duration, elevation, logAction, neutral, radii, spacing, status, typeScale, zIndex } from './tokens';
import type { Theme } from './types';

export const lightTheme: Theme = {
  mode: 'light',
  color: {
    background: neutral[50],
    surface: neutral[0],
    surfaceElevated: neutral[0],
    border: neutral[200],
    borderStrong: neutral[300],

    textPrimary: neutral[900],
    textSecondary: neutral[600],
    textOnAccent: neutral[0],
    textDisabled: neutral[400],

    accent: accent[500],
    accentPressed: accent[700],
    accentSubtle: accent[100],

    logAction: logAction[500],
    logActionPressed: logAction[700],
    logActionSubtle: logAction[100],

    paceAhead: status.successDark,
    paceBehind: status.dangerDark,
    paceOnTarget: accent[600],
    paceSkipped: neutral[400],

    warning: status.warningDark,
    warningSubtle: status.warningLight,
    danger: status.dangerDark,
    dangerSubtle: status.dangerLight,

    overlay: 'rgba(11, 15, 20, 0.48)',
  },
  spacing,
  radii,
  type: typeScale,
  duration,
  elevation,
  zIndex,
};

export const darkTheme: Theme = {
  mode: 'dark',
  color: {
    background: neutral[950],
    surface: neutral[900],
    surfaceElevated: neutral[800],
    border: neutral[700],
    borderStrong: neutral[600],

    textPrimary: neutral[50],
    textSecondary: neutral[300],
    textOnAccent: neutral[0],
    textDisabled: neutral[600],

    accent: accent[300],
    accentPressed: accent[500],
    accentSubtle: neutral[800],

    logAction: logAction[300],
    logActionPressed: logAction[500],
    logActionSubtle: neutral[800],

    paceAhead: status.success,
    paceBehind: status.danger,
    paceOnTarget: accent[300],
    paceSkipped: neutral[500],

    warning: status.warning,
    warningSubtle: neutral[800],
    danger: status.danger,
    dangerSubtle: neutral[800],

    overlay: 'rgba(0, 0, 0, 0.64)',
  },
  spacing,
  radii,
  type: typeScale,
  duration,
  elevation,
  zIndex,
};

export const themes = { light: lightTheme, dark: darkTheme } as const;
export type ThemeMode = keyof typeof themes;
