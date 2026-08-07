import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createInitialRuntimeState,
  reduceSession,
  type SessionEffect,
  type SessionEvent,
  type SessionRuntimeState,
  type SplitMarkLabel,
  type Workout,
} from '../core';
import { WebAudioToneEngine } from '../adapters/audio/AudioEngine';
import { WebSpeechVoiceAdapter } from '../adapters/audio/SpeechAdapter';
import type { ToneEngine, VoiceAdapter } from '../adapters/audio/types';

/**
 * The seam between the pure `core/stateMachine` and the real world: owns a
 * real clock (`performance.now()` via `requestAnimationFrame`, not
 * `setInterval` — same drift-avoidance reasoning as the audio scheduler)
 * and turns the reducer's `SessionEffect`s into actual sound through the
 * audio/speech adapters, plus a lightweight `onSplitCue` callback the UI
 * can use for a transient visual flash without threading DOM concerns into
 * the reducer. Screens above this hook only see plain state and callbacks;
 * `core/` below it never sees a browser API. An RN port replaces this one
 * file's `requestAnimationFrame` with Expo's equivalent and swaps the two
 * adapter instances — `reduceSession` itself doesn't move.
 */

const DISPLAY_UPDATE_INTERVAL_MS = 100;

export interface UseSessionRunnerOptions {
  workout: Workout;
  ownerId?: string | null;
  toneEngine?: ToneEngine;
  voiceAdapter?: VoiceAdapter;
  onSplitCue?: (label: SplitMarkLabel) => void;
}

export function useSessionRunner({ workout, ownerId = null, toneEngine, voiceAdapter, onSplitCue }: UseSessionRunnerOptions) {
  const [runtimeState, setRuntimeState] = useState<SessionRuntimeState>(() =>
    createInitialRuntimeState(workout, ownerId),
  );
  const [displayNowMs, setDisplayNowMs] = useState(0);

  const runtimeRef = useRef(runtimeState);
  runtimeRef.current = runtimeState;

  const onSplitCueRef = useRef(onSplitCue);
  onSplitCueRef.current = onSplitCue;

  const clockStartRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDisplayUpdateRef = useRef(0);

  const toneEngineRef = useRef<ToneEngine>(toneEngine ?? new WebAudioToneEngine());
  const voiceAdapterRef = useRef<VoiceAdapter>(voiceAdapter ?? new WebSpeechVoiceAdapter());

  const getNowMs = useCallback((): number => {
    if (clockStartRef.current === null) return 0;
    return performance.now() - clockStartRef.current;
  }, []);

  const runEffects = useCallback((effects: SessionEffect[]) => {
    const tone = toneEngineRef.current;
    const voice = voiceAdapterRef.current;
    for (const effect of effects) {
      switch (effect.kind) {
        case 'announce':
          voice.speak(effect.text);
          break;
        case 'approachCallout':
          voice.speak(String(effect.second));
          break;
        case 'splitCue':
          tone.scheduleClick(tone.now(), 'splitBeep');
          voice.speak(effect.label === 'quarter' ? 'Quarter' : 'Half');
          onSplitCueRef.current?.(effect.label);
          break;
        case 'restAlarm':
          tone.scheduleClick(tone.now(), 'restAlarm');
          voice.speak('Rest over, next rep', { interrupt: true });
          break;
        case 'repLogged':
          tone.scheduleClick(tone.now(), 'logConfirm');
          break;
        default:
          break;
      }
    }
  }, []);

  const dispatch = useCallback(
    (event: SessionEvent) => {
      const result = reduceSession(runtimeRef.current, event);
      runtimeRef.current = result.state;
      setRuntimeState(result.state);
      if (result.effects.length > 0) runEffects(result.effects);
      return result;
    },
    [runEffects],
  );

  const tickLoop = useCallback(() => {
    const nowMs = getNowMs();
    dispatch({ type: 'TICK', nowMs });

    if (nowMs - lastDisplayUpdateRef.current >= DISPLAY_UPDATE_INTERVAL_MS) {
      lastDisplayUpdateRef.current = nowMs;
      setDisplayNowMs(nowMs);
    }

    const phase = runtimeRef.current.phase;
    rafRef.current = phase !== 'idle' && phase !== 'done' ? requestAnimationFrame(tickLoop) : null;
  }, [dispatch, getNowMs]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      toneEngineRef.current.stop();
      voiceAdapterRef.current.cancel();
    },
    [],
  );

  const startSession = useCallback(async () => {
    clockStartRef.current = performance.now();
    // Must happen inside a user-gesture-triggered handler — browsers
    // refuse to start an AudioContext otherwise.
    await toneEngineRef.current.start();
    dispatch({ type: 'START_SESSION', nowMs: getNowMs() });
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(tickLoop);
  }, [dispatch, getNowMs, tickLoop]);

  const startRep = useCallback(() => dispatch({ type: 'START_REP', nowMs: getNowMs() }), [dispatch, getNowMs]);
  const logRep = useCallback(() => dispatch({ type: 'LOG_REP', nowMs: getNowMs() }), [dispatch, getNowMs]);
  const skipRep = useCallback(() => dispatch({ type: 'SKIP_REP', nowMs: getNowMs() }), [dispatch, getNowMs]);
  const skipRest = useCallback(() => dispatch({ type: 'SKIP_REST', nowMs: getNowMs() }), [dispatch, getNowMs]);
  const editRepTime = useCallback(
    (repIndex: number, actualSeconds: number) => dispatch({ type: 'EDIT_REP_TIME', repIndex, actualSeconds }),
    [dispatch],
  );
  const editWorkout = useCallback((newWorkout: Workout) => dispatch({ type: 'EDIT_WORKOUT', workout: newWorkout }), [dispatch]);
  const abandon = useCallback(() => dispatch({ type: 'ABANDON' }), [dispatch]);

  const phaseElapsedSeconds =
    runtimeState.phaseStartedAtMs !== null ? Math.max(0, (displayNowMs - runtimeState.phaseStartedAtMs) / 1000) : 0;
  const repElapsedSeconds =
    runtimeState.repClockStartedAtMs !== null ? Math.max(0, (displayNowMs - runtimeState.repClockStartedAtMs) / 1000) : 0;

  return {
    runtimeState,
    phase: runtimeState.phase,
    phaseElapsedSeconds,
    repElapsedSeconds,
    startSession,
    startRep,
    logRep,
    skipRep,
    skipRest,
    editRepTime,
    editWorkout,
    abandon,
  };
}
