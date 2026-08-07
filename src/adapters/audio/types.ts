/**
 * Adapter interfaces the UI/hooks layer codes against. On a React Native /
 * Expo port, only the *implementations* (`AudioEngine.ts`,
 * `SpeechAdapter.ts`) get swapped for native equivalents (e.g.
 * `expo-av`/`expo-speech`) — nothing that imports `ToneEngine` or
 * `VoiceAdapter` needs to change.
 */

export type ClickVariant = 'splitBeep' | 'restAlarm' | 'logConfirm';

export interface ToneEngine {
  /** Audio-clock time in seconds, matching the browser's AudioContext
   * clock. All `atTime` values passed to `scheduleClick` are on this same
   * clock so scheduling stays sample-accurate. */
  now(): number;
  /** Schedule a click/beep at an exact audio-clock time (seconds). Safe to
   * call ahead of time — the engine queues it and plays it precisely,
   * rather than relying on the JS event loop at play time. */
  scheduleClick(atTime: number, variant: ClickVariant): void;
  /** Must run after a user gesture (browsers block audio autoplay) —
   * creates/resumes the underlying AudioContext and starts the internal
   * scheduler loop. */
  start(): Promise<void>;
  stop(): void;
}

export interface SpeakOptions {
  /** Speech rate multiplier, ~1.0 is normal conversational speed. */
  rate?: number;
  /** If true, cancels any in-flight/queued utterance before speaking this
   * one. Used for time-sensitive callouts where a stale utterance queued
   * up would be worse than cutting it off. */
  interrupt?: boolean;
}

/**
 * Spoken-word adapter. The MVP implementation (`SpeechAdapter.ts`) wraps
 * the browser's Web Speech API, which is convenient but has variable
 * latency (typically 50-300ms depending on browser/voice) and no
 * sample-accurate scheduling — acceptable for phase announcements and
 * approach-window callouts, but NOT the right tool if this ever needs to
 * be tightened further. The swap-in path for that is pre-recorded number
 * clips (0-9, "go", phase names) scheduled through `ToneEngine` the same
 * way beeps are, or a native TTS module on the RN port — this interface is
 * the seam that makes either swap a one-file change.
 */
export interface VoiceAdapter {
  speak(text: string, opts?: SpeakOptions): void;
  cancel(): void;
}
