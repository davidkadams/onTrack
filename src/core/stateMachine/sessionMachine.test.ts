import { describe, expect, it } from 'vitest';
import { buildTempoWorkout, createCustomWorkout, createRepSpec } from '../models/workout';
import { createInitialRuntimeState, reduceSession } from './sessionMachine';
import type { SessionEffect, SessionRuntimeState } from './types';

function tick(state: SessionRuntimeState, nowMs: number) {
  return reduceSession(state, { type: 'TICK', nowMs });
}

function effectsOfKind<K extends SessionEffect['kind']>(effects: SessionEffect[], kind: K) {
  return effects.filter((e): e is Extract<SessionEffect, { kind: K }> => e.kind === kind);
}

describe('reduceSession — full flow', () => {
  const workout = buildTempoWorkout({
    name: 'Test 2x100',
    repCount: 2,
    distanceMeters: 100,
    targetSeconds: 10,
    restSeconds: 5,
  });

  it('START_SESSION goes straight to rep-ready (repClockStartedAtMs null)', () => {
    const initial = createInitialRuntimeState(workout);
    const { state, effects } = reduceSession(initial, { type: 'START_SESSION', nowMs: 0 });
    expect(state.phase).toBe('rep');
    expect(state.repClockStartedAtMs).toBeNull();
    expect(state.session.status).toBe('in_progress');
    expect(effectsOfKind(effects, 'announce')[0].text).toBe('Rep 1');
  });

  it('does not start the rep clock or emit callouts until START_REP is tapped', () => {
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    const result = tick(state, 5000);
    expect(result.state.repClockStartedAtMs).toBeNull();
    expect(result.effects).toEqual([]);
  });

  it('fires split marks and approach callouts once running, and never auto-stops', () => {
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    ({ state } = reduceSession(state, { type: 'START_REP', nowMs: 1000 }));
    expect(state.repClockStartedAtMs).toBe(1000);

    const splitLabels: string[] = [];
    const calledSeconds: number[] = [];
    // target=10s -> quarter@2.5s, half@5s; callouts (window 3, overtime 3) at 7,8,9,10,11,12,13
    for (let ms = 1000 + 100; ms <= 1000 + 15000; ms += 100) {
      const result = tick(state, ms);
      state = result.state;
      for (const e of effectsOfKind(result.effects, 'splitCue')) splitLabels.push(e.label);
      for (const e of effectsOfKind(result.effects, 'approachCallout')) calledSeconds.push(e.second);
    }

    expect(splitLabels).toEqual(['quarter', 'half']);
    expect(calledSeconds).toEqual([7, 8, 9, 10, 11, 12, 13]);
    // still 'rep' and still running — no auto-stop even well past target+overtime
    expect(state.phase).toBe('rep');
    expect(state.repClockStartedAtMs).not.toBeNull();
  });

  it('LOG_REP captures the exact elapsed time and moves to rest with a restAlarm-free transition', () => {
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    ({ state } = reduceSession(state, { type: 'START_REP', nowMs: 1000 }));

    const result = reduceSession(state, { type: 'LOG_REP', nowMs: 1000 + 10300 });
    state = result.state;
    expect(state.phase).toBe('rest');
    expect(effectsOfKind(result.effects, 'repLogged')).toHaveLength(1);
    expect(state.session.repResults[0].status).toBe('completed');
    expect(state.session.repResults[0].actualSeconds).toBeCloseTo(10.3, 1);
    expect(state.session.repResults[0].deltaSeconds).toBeCloseTo(0.3, 1);
    expect(state.currentRepIndex).toBe(1);
  });

  it('rest auto-advances to the next rep-ready with a restAlarm effect, then finishes on the final LOG_REP', () => {
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    ({ state } = reduceSession(state, { type: 'START_REP', nowMs: 1000 }));
    let result = reduceSession(state, { type: 'LOG_REP', nowMs: 1000 + 10000 });
    state = result.state;
    const restStart = state.phaseStartedAtMs!;

    for (let ms = restStart + 100; ms < restStart + 5000; ms += 100) {
      const r = tick(state, ms);
      state = r.state;
      expect(effectsOfKind(r.effects, 'restAlarm')).toHaveLength(0);
    }
    const finalRestTick = tick(state, restStart + 5100);
    state = finalRestTick.state;
    expect(effectsOfKind(finalRestTick.effects, 'restAlarm')).toHaveLength(1);
    expect(state.phase).toBe('rep');
    expect(state.repClockStartedAtMs).toBeNull();
    expect(state.currentRepIndex).toBe(1);

    ({ state } = reduceSession(state, { type: 'START_REP', nowMs: restStart + 6000 }));
    result = reduceSession(state, { type: 'LOG_REP', nowMs: restStart + 6000 + 9500 });
    state = result.state;

    expect(state.phase).toBe('done');
    expect(state.session.status).toBe('completed');
    expect(state.session.repResults[1].actualSeconds).toBeCloseTo(9.5, 1);
  });
});

describe('reduceSession — SKIP_REP and SKIP_REST', () => {
  const workout = buildTempoWorkout({
    name: 'Skip test',
    repCount: 2,
    distanceMeters: 100,
    targetSeconds: 10,
    restSeconds: 30,
  });

  it('SKIP_REP records no time and advances to rest', () => {
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    const result = reduceSession(state, { type: 'SKIP_REP', nowMs: 1000 });
    state = result.state;
    expect(state.phase).toBe('rest');
    expect(state.session.repResults[0].status).toBe('skipped');
    expect(state.session.repResults[0].actualSeconds).toBeNull();
  });

  it('SKIP_REP works even before START_REP was tapped (still waiting)', () => {
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    expect(state.repClockStartedAtMs).toBeNull();
    const result = reduceSession(state, { type: 'SKIP_REP', nowMs: 500 });
    expect(result.state.session.repResults[0].status).toBe('skipped');
  });

  it('SKIP_REST jumps straight to the next rep-ready with no restAlarm', () => {
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    ({ state } = reduceSession(state, { type: 'SKIP_REP', nowMs: 1000 }));
    expect(state.phase).toBe('rest');

    const result = reduceSession(state, { type: 'SKIP_REST', nowMs: 2000 });
    expect(result.state.phase).toBe('rep');
    expect(effectsOfKind(result.effects, 'restAlarm')).toHaveLength(0);
  });
});

describe('reduceSession — EDIT_REP_TIME', () => {
  it('corrects a completed rep and recomputes delta', () => {
    const workout = buildTempoWorkout({
      name: 'Edit time test',
      repCount: 1,
      distanceMeters: 100,
      targetSeconds: 15,
      restSeconds: 30,
    });
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    ({ state } = reduceSession(state, { type: 'START_REP', nowMs: 1000 }));
    ({ state } = reduceSession(state, { type: 'LOG_REP', nowMs: 1000 + 16000 }));
    expect(state.session.repResults[0].actualSeconds).toBeCloseTo(16, 1);
    expect(state.session.repResults[0].edited).toBe(false);

    const result = reduceSession(state, { type: 'EDIT_REP_TIME', repIndex: 0, actualSeconds: 14.8 });
    expect(result.state.session.repResults[0].actualSeconds).toBe(14.8);
    expect(result.state.session.repResults[0].deltaSeconds).toBeCloseTo(-0.2, 5);
    expect(result.state.session.repResults[0].edited).toBe(true);
  });

  it('is a no-op on a pending (not-yet-completed) rep', () => {
    const workout = buildTempoWorkout({
      name: 'Edit pending test',
      repCount: 1,
      distanceMeters: 100,
      targetSeconds: 15,
      restSeconds: 30,
    });
    const state = createInitialRuntimeState(workout);
    const result = reduceSession(state, { type: 'EDIT_REP_TIME', repIndex: 0, actualSeconds: 14.8 });
    expect(result.state.session.repResults[0].actualSeconds).toBeNull();
  });
});

describe('reduceSession — EDIT_WORKOUT', () => {
  it('reconciles rep results by id and relocates the current rep after an edit', () => {
    const repA = createRepSpec(600, 105, 90);
    const repB = createRepSpec(400, 70, 60);
    const repC = createRepSpec(200, 33, 60);
    const workout = createCustomWorkout({ name: 'Ladder', reps: [repA, repB, repC] });

    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    ({ state } = reduceSession(state, { type: 'START_REP', nowMs: 1000 }));
    ({ state } = reduceSession(state, { type: 'LOG_REP', nowMs: 1000 + 106000 })); // finish repA
    expect(state.currentRepIndex).toBe(1); // pointing at repB

    // Edit the plan: change repB's target time, and append a new rep after repC
    const repD = createRepSpec(200, 34, 0);
    const editedWorkout = {
      ...state.workout,
      reps: [repA, { ...repB, targetSeconds: 65 }, repC, repD],
    };
    const result = reduceSession(state, { type: 'EDIT_WORKOUT', workout: editedWorkout });

    expect(result.state.currentRepIndex).toBe(1); // still repB, by id
    expect(result.state.session.repResults).toHaveLength(4);
    expect(result.state.session.repResults[0].status).toBe('completed'); // repA outcome preserved
    expect(result.state.session.repResults[1].targetSeconds).toBe(65); // repB's edit applied
    expect(result.state.session.repResults[1].status).toBe('pending');
    expect(result.state.session.repResults[3].repId).toBe(repD.id); // new rep appended
  });

  it('falls forward to the next pending rep if the active rep was removed', () => {
    const repA = createRepSpec(600, 105, 90);
    const repB = createRepSpec(400, 70, 60);
    const repC = createRepSpec(200, 33, 60);
    const workout = createCustomWorkout({ name: 'Ladder', reps: [repA, repB, repC] });

    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 })); // currentRepIndex 0 (repA)

    const editedWorkout = { ...state.workout, reps: [repB, repC] }; // repA removed
    const result = reduceSession(state, { type: 'EDIT_WORKOUT', workout: editedWorkout });

    expect(result.state.currentRepIndex).toBe(0); // now points at repB, the new first pending rep
    expect(result.state.session.repResults[0].repId).toBe(repB.id);
  });
});

describe('reduceSession — ABANDON', () => {
  it('ends the session as abandoned from any active phase', () => {
    const workout = buildTempoWorkout({
      name: 'Abandon test',
      repCount: 3,
      distanceMeters: 100,
      targetSeconds: 15,
      restSeconds: 30,
    });
    let state = createInitialRuntimeState(workout);
    ({ state } = reduceSession(state, { type: 'START_SESSION', nowMs: 0 }));
    const result = reduceSession(state, { type: 'ABANDON' });
    expect(result.state.phase).toBe('done');
    expect(result.state.session.status).toBe('abandoned');
    expect(result.state.session.completedAt).not.toBeNull();
  });
});
