import type { RepResult, Session } from '../models/session';

type CompletedRepResult = RepResult & { actualSeconds: number; deltaSeconds: number };

function completedReps(session: Session): CompletedRepResult[] {
  return session.repResults.filter(
    (rep): rep is CompletedRepResult => rep.status === 'completed' && rep.actualSeconds !== null && rep.deltaSeconds !== null,
  );
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export interface WorkoutSummary {
  repCount: number;
  completedRepCount: number;
  skippedRepCount: number;
  /** Mean of (actual - target) across completed reps. Positive = slower
   * than target on average, negative = faster. */
  averageDeltaSeconds: number | null;
  /** Mean of |actual - target|. A consistency measure — low means the
   * athlete reliably hit their target regardless of direction. */
  averageAbsoluteDeltaSeconds: number | null;
  /** Second-half average delta minus first-half average delta. Positive
   * means the athlete slowed relative to target as the workout went on
   * ("fade"); negative means they got closer to (or ahead of) pace. Null
   * if there aren't enough completed reps to split. */
  fadeSeconds: number | null;
  bestRepIndex: number | null;
  worstRepIndex: number | null;
}

export function summarizeSession(session: Session): WorkoutSummary {
  const completed = completedReps(session);
  const skippedRepCount = session.repResults.filter((rep) => rep.status === 'skipped').length;

  const deltas = completed.map((rep) => rep.deltaSeconds);
  const absoluteDeltas = deltas.map(Math.abs);

  let fadeSeconds: number | null = null;
  if (completed.length >= 2) {
    const midpoint = Math.floor(completed.length / 2);
    const firstHalf = deltas.slice(0, midpoint);
    const secondHalf = deltas.slice(completed.length - midpoint);
    const firstAvg = average(firstHalf);
    const secondAvg = average(secondHalf);
    fadeSeconds = firstAvg !== null && secondAvg !== null ? secondAvg - firstAvg : null;
  }

  let bestRepIndex: number | null = null;
  let worstRepIndex: number | null = null;
  let bestDelta = Infinity;
  let worstDelta = -Infinity;
  for (const rep of completed) {
    if (rep.deltaSeconds < bestDelta) {
      bestDelta = rep.deltaSeconds;
      bestRepIndex = rep.repIndex;
    }
    if (rep.deltaSeconds > worstDelta) {
      worstDelta = rep.deltaSeconds;
      worstRepIndex = rep.repIndex;
    }
  }

  return {
    repCount: session.repResults.length,
    completedRepCount: completed.length,
    skippedRepCount,
    averageDeltaSeconds: average(deltas),
    averageAbsoluteDeltaSeconds: average(absoluteDeltas),
    fadeSeconds,
    bestRepIndex,
    worstRepIndex,
  };
}
