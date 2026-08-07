/** Pure time/pace/distance math. No side effects, no clock access — every
 * function here takes numbers and returns numbers or strings. */

/** Formats seconds as "M:SS.t" (or "SS.t" under a minute) for display. */
export function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped - minutes * 60;
  const secondsStr = seconds.toFixed(1).padStart(4, '0');
  return minutes > 0 ? `${minutes}:${secondsStr}` : secondsStr;
}

/** Formats a countdown as a whole-second integer string, e.g. "3". Meant
 * for short, close-to-zero countdowns where a bare number reads better
 * than a clock. */
export function formatCountdownSeconds(secondsRemaining: number): string {
  return String(Math.max(0, Math.ceil(secondsRemaining)));
}

/** Formats a countdown as "M:SS" (no fractional seconds) — for longer
 * waits (rest) where a bare second count like "600" is much harder to
 * read at a glance than "10:00". */
export function formatCountdownClock(secondsRemaining: number): string {
  const clamped = Math.max(0, Math.ceil(secondsRemaining));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function computeDeltaSeconds(actualSeconds: number, targetSeconds: number): number {
  return actualSeconds - targetSeconds;
}

export type PaceRating = 'ahead' | 'caution' | 'off';

/**
 * Coarse pace rating from a rep's delta (actual - target), used to color
 * the athlete's result:
 *  - 'ahead' (green) — on target or faster, within 1 second.
 *  - 'caution' (yellow) — the broad middle ground: slower by up to 1.5s,
 *    or faster by more than 1 second (going out too hot is a caution too,
 *    not a reward).
 *  - 'off' (red) — 1.5 seconds or more off pace, in either direction.
 */
export function getPaceRating(deltaSeconds: number): PaceRating {
  const magnitude = Math.abs(deltaSeconds);
  if (magnitude >= 1.5) return 'off';
  if (magnitude <= 1.0 && deltaSeconds <= 0) return 'ahead';
  return 'caution';
}
