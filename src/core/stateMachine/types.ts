import type { Session } from '../models/session';
import type { Workout } from '../models/workout';
import type { SplitMarkLabel } from '../timing/coaching';

export type SessionPhase = 'idle' | 'rep' | 'rest' | 'done';

export interface SessionRuntimeState {
  workout: Workout;
  session: Session;
  phase: SessionPhase;
  /** Value of the caller-supplied monotonic clock (`nowMs` on events) when
   * the current phase began. NOT wall-clock time — whatever clock source
   * the hook feeds in (real clock in the browser, a fake incrementing
   * counter in tests), which is what keeps this reducer pure and
   * deterministic. Null only while `phase === 'idle'`. */
  phaseStartedAtMs: number | null;
  currentRepIndex: number;
  /** The 'rep' phase has two sub-states distinguished by this field rather
   * than a separate phase: null = "ready", waiting for the athlete to tap
   * START_REP. Non-null = the rep clock is running, value = when it
   * started. There is deliberately no auto-transition out of a running
   * rep on TICK — only LOG_REP/SKIP_REP end it, so a forgotten LOG_REP
   * never loses data, it just keeps timing. */
  repClockStartedAtMs: number | null;
  /** Last whole second of REP-elapsed time already processed for
   * approach-callout boundary crossings. Reset whenever a rep's clock
   * (re)starts. */
  lastProcessedWholeSecond: number;
  /** One-shot flags for the quarter/half split cues — reset whenever a
   * rep's clock (re)starts. Can't reuse `lastProcessedWholeSecond`'s
   * integer-crossing logic since a split mark is often not a whole
   * second. */
  splitMarksFired: { quarter: boolean; half: boolean };
}

export type SessionEvent =
  | { type: 'START_SESSION'; nowMs: number }
  | { type: 'TICK'; nowMs: number }
  /** Begins the current rep's clock — always a manual tap, never automatic. */
  | { type: 'START_REP'; nowMs: number }
  /** Captures the exact elapsed time as `actualSeconds` and ends the rep.
   * A logging action, not a stop/halt — see `RepResult.edited` and
   * `EDIT_REP_TIME` for how a mis-tap gets corrected, not "undone". */
  | { type: 'LOG_REP'; nowMs: number }
  /** Ends the rep with no time recorded (works whether the clock is
   * running or still waiting for START_REP). */
  | { type: 'SKIP_REP'; nowMs: number }
  | { type: 'SKIP_REST'; nowMs: number }
  /** Corrects an already-logged rep's time — used during the following
   * rest if the athlete tapped LOG_REP late/early. No-op on a rep that
   * isn't `'completed'`. */
  | { type: 'EDIT_REP_TIME'; repIndex: number; actualSeconds: number }
  /** Replaces the live workout plan mid-session. The UI only allows
   * editing/adding/removing reps that haven't started running yet (see
   * `EditPlanModal`), so the reducer never has to decide what happens to
   * a rep that's actively in flight — it just reconciles data and
   * re-locates the current rep by id. */
  | { type: 'EDIT_WORKOUT'; workout: Workout }
  | { type: 'ABANDON' };

/**
 * What the reducer decided should be communicated to the athlete — pure,
 * testable "what to say/play". "How" (Web Speech API, Web Audio beeps) is
 * entirely the adapter layer's job, see `adapters/audio/`.
 */
export type SessionEffect =
  | { kind: 'announce'; text: string }
  | { kind: 'approachCallout'; second: number }
  | { kind: 'splitCue'; label: SplitMarkLabel }
  | { kind: 'restAlarm' }
  | { kind: 'repLogged' };

export interface ReduceResult {
  state: SessionRuntimeState;
  effects: SessionEffect[];
}
