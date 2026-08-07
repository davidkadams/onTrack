import { generateId } from '../util/id';

export type WorkoutStyle = 'tempo' | 'custom';

/** One rep's prescription. Tempo workouts generate N identical entries;
 * Custom workouts are built one row at a time via the rep-list editor, so
 * nothing here assumes uniformity — a "6,4,2,4,6" ladder is just five
 * `RepSpec`s with different distances. */
export interface RepSpec {
  /** Stable across the life of the workout/session — mid-session plan
   * edits (`EDIT_WORKOUT`) use this to reconcile `RepResult`s rather than
   * relying on array index, which shifts when reps are added/removed. */
  id: string;
  distanceMeters: number;
  targetSeconds: number;
  /** Rest after THIS rep. Ignored for the last rep in the list. */
  restSeconds: number;
}

export function createRepSpec(distanceMeters: number, targetSeconds: number, restSeconds: number): RepSpec {
  return { id: generateId('rep'), distanceMeters, targetSeconds, restSeconds };
}

/** Which fractional split marks get an audio + visual cue during a rep.
 * Quarter/half of the TARGET TIME, not a measured distance — there's no
 * GPS in a browser, so this is a pace-based estimate of when the athlete
 * should be at 25%/50% distance if they're on pace. */
export interface SplitMarksConfig {
  quarter: boolean;
  half: boolean;
}

export interface CoachingConfig {
  /** Seconds before target time the approach callout starts, e.g. 3 means
   * calling starts at (target - 3)s and continues to (target +
   * overtimeCapSeconds)s — "27,28,29,30,31,32,33" for a 30s target. */
  approachWindowSeconds: number;
  overtimeCapSeconds: number;
  splitMarks: SplitMarksConfig;
}

export const DEFAULT_COACHING_CONFIG: CoachingConfig = {
  approachWindowSeconds: 3,
  overtimeCapSeconds: 3,
  splitMarks: { quarter: true, half: true },
};

/**
 * A Workout is a *prescription* — Tempo or Custom, they're the same shape
 * (`style`/`source` just tag provenance/intent). Timestamps are ISO
 * strings and `ownerId` is nullable so this serializes cleanly to a future
 * DB row and a future `User` can own many workouts without any field
 * changing shape.
 */
export interface Workout {
  id: string;
  ownerId: string | null;
  name: string;
  style: WorkoutStyle;
  source: 'preset' | 'custom';
  createdAt: string;
  updatedAt: string;
  reps: RepSpec[];
  coaching: CoachingConfig;
}

export interface BuildTempoWorkoutInput {
  name: string;
  repCount: number;
  distanceMeters: number;
  targetSeconds: number;
  restSeconds: number;
  coaching?: Partial<CoachingConfig>;
  source?: 'preset' | 'custom';
  ownerId?: string | null;
}

/** Tempo workout: N identical reps. The MVP builder's common case. */
export function buildTempoWorkout(input: BuildTempoWorkoutInput): Workout {
  const now = new Date().toISOString();
  return {
    id: generateId('workout'),
    ownerId: input.ownerId ?? null,
    name: input.name,
    style: 'tempo',
    source: input.source ?? 'custom',
    createdAt: now,
    updatedAt: now,
    reps: Array.from({ length: input.repCount }, () =>
      createRepSpec(input.distanceMeters, input.targetSeconds, input.restSeconds),
    ),
    coaching: { ...DEFAULT_COACHING_CONFIG, ...input.coaching },
  };
}

export interface CreateCustomWorkoutInput {
  name: string;
  reps: RepSpec[];
  coaching?: Partial<CoachingConfig>;
  ownerId?: string | null;
}

/** Custom workout: an arbitrary, manually-built rep list (variable
 * distance/time/rest per rep — ladders, pyramids, mixed sets). */
export function createCustomWorkout(input: CreateCustomWorkoutInput): Workout {
  const now = new Date().toISOString();
  return {
    id: generateId('workout'),
    ownerId: input.ownerId ?? null,
    name: input.name,
    style: 'custom',
    source: 'custom',
    createdAt: now,
    updatedAt: now,
    reps: input.reps,
    coaching: { ...DEFAULT_COACHING_CONFIG, ...input.coaching },
  };
}
