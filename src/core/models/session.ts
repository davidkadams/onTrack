import { generateId } from '../util/id';
import type { RepSpec, Workout } from './workout';

export type SessionStatus = 'not_started' | 'in_progress' | 'completed' | 'abandoned';
export type RepStatus = 'pending' | 'completed' | 'skipped';

/**
 * Result of one rep. `repId` (not just `repIndex`) is what survives a
 * mid-session plan edit — `reconcileRepResults` below matches on it so a
 * completed rep's recorded outcome isn't lost just because a later rep in
 * the list was added/removed/reordered.
 */
export interface RepResult {
  repIndex: number;
  repId: string;
  distanceMeters: number;
  targetSeconds: number;
  status: RepStatus;
  /** Captured on LOG_REP; null until logged (or if skipped). User-editable
   * afterward via EDIT_REP_TIME. */
  actualSeconds: number | null;
  deltaSeconds: number | null; // actualSeconds - targetSeconds
  loggedAt: string | null; // ISO wall-clock, for the results timeline
  /** True once actualSeconds has been manually corrected post-logging. */
  edited: boolean;
}

export function createPendingRepResult(repIndex: number, rep: RepSpec): RepResult {
  return {
    repIndex,
    repId: rep.id,
    distanceMeters: rep.distanceMeters,
    targetSeconds: rep.targetSeconds,
    status: 'pending',
    actualSeconds: null,
    deltaSeconds: null,
    loggedAt: null,
    edited: false,
  };
}

/**
 * A Session is a single execution of a Workout, kept separate from the
 * Workout itself (rather than mutating it in place) so a workout template
 * can be reused across many sessions/history entries once persistence
 * exists — the same shape a `sessions` table with a `workout_id` foreign
 * key would want.
 */
export interface Session {
  id: string;
  workoutId: string;
  ownerId: string | null;
  status: SessionStatus;
  startedAt: string | null;
  completedAt: string | null;
  repResults: RepResult[];
}

export function createSession(workout: Workout, ownerId: string | null = null): Session {
  return {
    id: generateId('session'),
    workoutId: workout.id,
    ownerId,
    status: 'not_started',
    startedAt: null,
    completedAt: null,
    repResults: workout.reps.map((rep, index) => createPendingRepResult(index, rep)),
  };
}

/**
 * Reconciles existing rep results against an edited rep list (mid-session
 * `EDIT_WORKOUT`): reps that still exist (by id) keep their recorded
 * outcome — a completed rep stays completed even if its target time was
 * edited after the fact — with `distanceMeters`/`targetSeconds` synced to
 * whatever the edit changed them to. Removed reps drop their result. New
 * reps get a fresh pending result. Order follows `newReps`.
 */
export function reconcileRepResults(existingResults: RepResult[], newReps: RepSpec[]): RepResult[] {
  const existingByRepId = new Map(existingResults.map((result) => [result.repId, result]));

  return newReps.map((rep, index) => {
    const existing = existingByRepId.get(rep.id);
    if (!existing) return createPendingRepResult(index, rep);
    return {
      ...existing,
      repIndex: index,
      distanceMeters: rep.distanceMeters,
      targetSeconds: rep.targetSeconds,
      deltaSeconds: existing.actualSeconds !== null ? existing.actualSeconds - rep.targetSeconds : null,
    };
  });
}
