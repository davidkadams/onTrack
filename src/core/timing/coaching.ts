import type { CoachingConfig } from '../models/workout';

/**
 * Which whole seconds should be called out loud as a rep approaches (and
 * passes) its target time. This is the "what to say" decision — pure and
 * testable. The "how/when to actually speak it" (Web Speech API,
 * scheduling) lives in the adapter layer, driven by `crossedCalloutSecond`
 * below as the runtime clock advances.
 *
 * Default: approachWindowSeconds=3, overtimeCapSeconds=3 — for a 30s
 * target that's 27,28,29,30,31,32,33.
 */
export function getCalloutSeconds(
  targetSeconds: number,
  approachWindowSeconds: number,
  overtimeCapSeconds: number,
): number[] {
  const start = Math.max(0, Math.ceil(targetSeconds - approachWindowSeconds));
  const end = Math.floor(targetSeconds + Math.max(0, overtimeCapSeconds));
  const seconds: number[] = [];
  for (let second = start; second <= end; second += 1) {
    seconds.push(second);
  }
  return seconds;
}

export function getCalloutSecondsForConfig(targetSeconds: number, coaching: CoachingConfig): number[] {
  return getCalloutSeconds(targetSeconds, coaching.approachWindowSeconds, coaching.overtimeCapSeconds);
}

/**
 * True exactly when `elapsedSeconds` newly crosses a callout boundary
 * between two ticks — i.e. `floor(previousElapsed) !== floor(elapsed)` and
 * the newly-entered whole second is in the callout set. Callers should pass
 * consecutive tick values so each boundary fires exactly once.
 */
export function crossedCalloutSecond(
  previousElapsedSeconds: number,
  elapsedSeconds: number,
  calloutSeconds: number[],
): number | null {
  const previousWhole = Math.floor(previousElapsedSeconds);
  const currentWhole = Math.floor(elapsedSeconds);
  if (currentWhole === previousWhole) return null;
  for (let second = previousWhole + 1; second <= currentWhole; second += 1) {
    if (calloutSeconds.includes(second)) return second;
  }
  return null;
}

export type SplitMarkLabel = 'quarter' | 'half';

export interface SplitMark {
  label: SplitMarkLabel;
  atSeconds: number;
}

/**
 * Which fractional split marks are active for a given rep's target time,
 * and exactly when (in seconds elapsed) each should fire. Time-based, not
 * distance-based — there's no GPS in a browser, so a "50m mark in a 200m
 * @ 30s rep" is really "call out at 7.5s, assuming even pace."
 */
export function getActiveSplitMarks(targetSeconds: number, config: CoachingConfig['splitMarks']): SplitMark[] {
  const marks: SplitMark[] = [];
  if (config.quarter) marks.push({ label: 'quarter', atSeconds: targetSeconds * 0.25 });
  if (config.half) marks.push({ label: 'half', atSeconds: targetSeconds * 0.5 });
  return marks;
}
