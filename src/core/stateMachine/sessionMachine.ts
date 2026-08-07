import { createSession, reconcileRepResults, type Session } from '../models/session';
import type { Workout } from '../models/workout';
import { computeDeltaSeconds } from '../timing/pace';
import { getActiveSplitMarks, getCalloutSecondsForConfig } from '../timing/coaching';
import {
  type ReduceResult,
  type SessionEffect,
  type SessionEvent,
  type SessionPhase,
  type SessionRuntimeState,
} from './types';

/**
 * The session state machine: rep → rest → rep → … → done, with every rep
 * manually started and manually logged (no auto countdown, no auto-stop).
 * `reduceSession` is a pure function — same inputs, same outputs, no
 * clock/audio access — so it
 * ports to React Native untouched and is cheap to unit test.
 * `hooks/useSessionRunner.ts` is the only place that feeds it a real clock
 * and turns its effects into sound.
 *
 * Wall-clock timestamps (`session.startedAt`/`completedAt`/`loggedAt`) are
 * stamped with `new Date().toISOString()` directly in this file. That's
 * safe for portability — `Date` is a core ECMAScript global available
 * identically in the browser, Node, and React Native's JS engine, unlike
 * `window`, `AudioContext`, or `speechSynthesis`, which is what "no
 * browser APIs" actually guards against here. Phase/rep *timing*
 * (elapsed/remaining seconds) intentionally never touches `Date` — it's
 * driven solely by the `nowMs` value callers pass on each event, which is
 * what makes the reducer testable without real timers.
 */

export function createInitialRuntimeState(workout: Workout, ownerId: string | null = null): SessionRuntimeState {
  return {
    workout,
    session: createSession(workout, ownerId),
    phase: 'idle',
    phaseStartedAtMs: null,
    currentRepIndex: 0,
    repClockStartedAtMs: null,
    lastProcessedWholeSecond: -1,
    splitMarksFired: { quarter: false, half: false },
  };
}

export function reduceSession(state: SessionRuntimeState, event: SessionEvent): ReduceResult {
  switch (event.type) {
    case 'START_SESSION':
      return handleStartSession(state, event.nowMs);
    case 'TICK':
      return handleTick(state, event.nowMs);
    case 'START_REP':
      return handleStartRep(state, event.nowMs);
    case 'LOG_REP':
      return handleLogRep(state, event.nowMs);
    case 'SKIP_REP':
      return handleSkipRep(state, event.nowMs);
    case 'SKIP_REST':
      return state.phase === 'rest' ? enterPhase(state, 'rep', event.nowMs) : { state, effects: [] };
    case 'EDIT_REP_TIME':
      return handleEditRepTime(state, event.repIndex, event.actualSeconds);
    case 'EDIT_WORKOUT':
      return handleEditWorkout(state, event.workout);
    case 'ABANDON':
      return handleAbandon(state);
    default:
      return assertNever(event);
  }
}

function handleStartSession(state: SessionRuntimeState, nowMs: number): ReduceResult {
  if (state.phase !== 'idle') return { state, effects: [] };
  const started: SessionRuntimeState = {
    ...state,
    session: { ...state.session, status: 'in_progress', startedAt: new Date().toISOString() },
  };
  return enterFirstRepOrDone(started, nowMs);
}

function handleTick(state: SessionRuntimeState, nowMs: number): ReduceResult {
  const phaseElapsedSeconds = (nowMs - (state.phaseStartedAtMs ?? nowMs)) / 1000;

  switch (state.phase) {
    case 'idle':
    case 'done':
      return { state, effects: [] };

    case 'rep': {
      if (state.repClockStartedAtMs === null) return { state, effects: [] }; // waiting for START_REP

      const repElapsedSeconds = (nowMs - state.repClockStartedAtMs) / 1000;
      const rep = state.workout.reps[state.currentRepIndex];
      const effects: SessionEffect[] = [];

      let splitMarksFired = state.splitMarksFired;
      for (const mark of getActiveSplitMarks(rep.targetSeconds, state.workout.coaching.splitMarks)) {
        if (!splitMarksFired[mark.label] && repElapsedSeconds >= mark.atSeconds) {
          effects.push({ kind: 'splitCue', label: mark.label });
          splitMarksFired = { ...splitMarksFired, [mark.label]: true };
        }
      }

      const calloutSeconds = getCalloutSecondsForConfig(rep.targetSeconds, state.workout.coaching);
      const currentWhole = Math.floor(repElapsedSeconds);
      let lastProcessed = state.lastProcessedWholeSecond;
      for (let second = lastProcessed + 1; second <= currentWhole; second += 1) {
        if (calloutSeconds.includes(second)) effects.push({ kind: 'approachCallout', second });
        lastProcessed = second;
      }

      return { state: { ...state, splitMarksFired, lastProcessedWholeSecond: lastProcessed }, effects };
    }

    case 'rest': {
      const restSeconds = state.workout.reps[state.currentRepIndex - 1]?.restSeconds ?? 0;
      if (phaseElapsedSeconds < restSeconds) return { state, effects: [] };
      const entered = enterPhase(state, 'rep', nowMs);
      return { state: entered.state, effects: [{ kind: 'restAlarm' }, ...entered.effects] };
    }

    default:
      return assertNever(state.phase);
  }
}

function handleStartRep(state: SessionRuntimeState, nowMs: number): ReduceResult {
  if (state.phase !== 'rep' || state.repClockStartedAtMs !== null) return { state, effects: [] };
  return {
    state: {
      ...state,
      repClockStartedAtMs: nowMs,
      lastProcessedWholeSecond: -1,
      splitMarksFired: { quarter: false, half: false },
    },
    effects: [],
  };
}

function handleLogRep(state: SessionRuntimeState, nowMs: number): ReduceResult {
  if (state.phase !== 'rep' || state.repClockStartedAtMs === null) return { state, effects: [] };
  const actualSeconds = (nowMs - state.repClockStartedAtMs) / 1000;
  return finishRep(state, nowMs, 'completed', actualSeconds);
}

function handleSkipRep(state: SessionRuntimeState, nowMs: number): ReduceResult {
  if (state.phase !== 'rep') return { state, effects: [] };
  return finishRep(state, nowMs, 'skipped', null);
}

/** Shared tail end of LOG_REP/SKIP_REP: record the outcome, then advance
 * to rest (or straight to done if this was the last rep). */
function finishRep(
  state: SessionRuntimeState,
  nowMs: number,
  outcome: 'completed' | 'skipped',
  actualSeconds: number | null,
): ReduceResult {
  const repIndexJustFinished = state.currentRepIndex;
  const rep = state.workout.reps[repIndexJustFinished];
  const deltaSeconds = actualSeconds !== null ? computeDeltaSeconds(actualSeconds, rep.targetSeconds) : null;

  const repResults = state.session.repResults.map((result, index) =>
    index === repIndexJustFinished
      ? {
          ...result,
          status: outcome,
          actualSeconds,
          deltaSeconds,
          loggedAt: outcome === 'completed' ? new Date().toISOString() : null,
        }
      : result,
  );
  const withResults: SessionRuntimeState = { ...state, session: { ...state.session, repResults } };
  const primaryEffect: SessionEffect = outcome === 'completed' ? { kind: 'repLogged' } : { kind: 'announce', text: 'Rep skipped' };

  const isLastRep = repIndexJustFinished >= state.workout.reps.length - 1;
  if (isLastRep) {
    const entered = enterPhase(withResults, 'done', nowMs);
    return { state: entered.state, effects: [primaryEffect, ...entered.effects] };
  }

  const nextState = { ...withResults, currentRepIndex: repIndexJustFinished + 1 };
  const entered = enterPhase(nextState, 'rest', nowMs);
  return { state: entered.state, effects: [primaryEffect, ...entered.effects] };
}

function handleEditRepTime(state: SessionRuntimeState, repIndex: number, actualSeconds: number): ReduceResult {
  const target = state.session.repResults[repIndex];
  if (!target || target.status !== 'completed') return { state, effects: [] };

  const deltaSeconds = computeDeltaSeconds(actualSeconds, target.targetSeconds);
  const repResults = state.session.repResults.map((result, index) =>
    index === repIndex ? { ...result, actualSeconds, deltaSeconds, edited: true } : result,
  );
  return { state: { ...state, session: { ...state.session, repResults } }, effects: [] };
}

/**
 * Replaces the live plan. The UI (`EditPlanModal`) only lets the athlete
 * edit/add/remove reps that haven't started running yet — the active rep
 * and everything before it are guaranteed to still exist by id — so this
 * only needs to reconcile data and re-locate the current rep, never decide
 * what happens to a rep that's mid-flight.
 */
function handleEditWorkout(state: SessionRuntimeState, newWorkout: Workout): ReduceResult {
  const repResults = reconcileRepResults(state.session.repResults, newWorkout.reps);
  const previousRepId = state.workout.reps[state.currentRepIndex]?.id;
  const foundIndex = previousRepId ? newWorkout.reps.findIndex((rep) => rep.id === previousRepId) : -1;
  const currentRepIndex = foundIndex !== -1 ? foundIndex : Math.min(state.currentRepIndex, Math.max(0, newWorkout.reps.length - 1));

  return {
    state: { ...state, workout: newWorkout, session: { ...state.session, repResults }, currentRepIndex },
    effects: [],
  };
}

function handleAbandon(state: SessionRuntimeState): ReduceResult {
  const session: Session = { ...state.session, status: 'abandoned', completedAt: new Date().toISOString() };
  return {
    state: { ...state, session, phase: 'done' },
    effects: [{ kind: 'announce', text: 'Workout abandoned' }],
  };
}

/** On START_SESSION: enter the first rep's ready state, unless the
 * workout has no reps at all. */
function enterFirstRepOrDone(state: SessionRuntimeState, nowMs: number): ReduceResult {
  if (state.workout.reps.length === 0) return enterPhase(state, 'done', nowMs);
  return enterPhase(state, 'rep', nowMs);
}

function enterPhase(state: SessionRuntimeState, phase: SessionPhase, nowMs: number): ReduceResult {
  const base: SessionRuntimeState = {
    ...state,
    phase,
    phaseStartedAtMs: nowMs,
    repClockStartedAtMs: phase === 'rep' ? null : state.repClockStartedAtMs,
    lastProcessedWholeSecond: -1,
    splitMarksFired: { quarter: false, half: false },
  };

  switch (phase) {
    case 'rep': {
      // Kept short on purpose — distance/target/rep-count are shown big
      // on screen (see RepRunner/SessionScreen), so the voice line doesn't
      // need to repeat all of it before every single rep.
      return {
        state: base,
        effects: [{ kind: 'announce', text: `Rep ${state.currentRepIndex + 1}` }],
      };
    }

    case 'rest': {
      const restSeconds = state.workout.reps[state.currentRepIndex - 1]?.restSeconds ?? 0;
      return { state: base, effects: [{ kind: 'announce', text: `Rest, ${describeDuration(restSeconds)}` }] };
    }

    case 'done': {
      const session: Session = { ...state.session, status: 'completed', completedAt: new Date().toISOString() };
      return { state: { ...base, session }, effects: [{ kind: 'announce', text: 'Workout complete' }] };
    }

    case 'idle':
      return { state: base, effects: [] };

    default:
      return assertNever(phase);
  }
}

function describeDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0 seconds';
  if (totalSeconds % 60 === 0) {
    const minutes = totalSeconds / 60;
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  return `${Math.round(totalSeconds)} seconds`;
}

function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}
