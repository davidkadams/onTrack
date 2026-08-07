import type { ClickVariant, ToneEngine } from './types';

/**
 * Web Audio implementation of `ToneEngine`, using the standard "lookahead
 * scheduler" pattern (see Chris Wilson's "A Tale of Two Clocks") instead of
 * `setInterval`-timed sounds: a cheap timer wakes up frequently just to ask
 * "what needs to play in the next ~100ms?" and hands *those* events to the
 * AudioContext with an exact sample-accurate start time. The JS timer's own
 * jitter never leaks into playback timing — only the AudioContext clock
 * does, which is why this doesn't drift the way naive
 * `setTimeout`-per-beep scheduling would.
 *
 * This is the piece an Expo port replaces with `expo-av`/native audio —
 * everything else in the app only ever talks to the `ToneEngine` interface.
 */

const SCHEDULER_INTERVAL_MS = 25;
const SCHEDULE_AHEAD_SECONDS = 0.1;

interface QueuedClick {
  atTime: number;
  variant: ClickVariant;
}

export class WebAudioToneEngine implements ToneEngine {
  private audioContext: AudioContext | null = null;
  private schedulerHandle: number | null = null;
  private queue: QueuedClick[] = [];

  now(): number {
    return this.audioContext?.currentTime ?? 0;
  }

  async start(): Promise<void> {
    if (!this.audioContext) {
      const AudioContextCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioContext = new AudioContextCtor();
    }
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    if (this.schedulerHandle === null) {
      this.schedulerHandle = window.setInterval(() => this.drainQueue(), SCHEDULER_INTERVAL_MS);
    }
  }

  stop(): void {
    if (this.schedulerHandle !== null) {
      window.clearInterval(this.schedulerHandle);
      this.schedulerHandle = null;
    }
    this.queue = [];
  }

  scheduleClick(atTime: number, variant: ClickVariant): void {
    this.queue.push({ atTime, variant });
  }

  private drainQueue(): void {
    if (!this.audioContext) return;
    const horizon = this.audioContext.currentTime + SCHEDULE_AHEAD_SECONDS;
    const ready = this.queue.filter((item) => item.atTime <= horizon);
    if (ready.length === 0) return;
    this.queue = this.queue.filter((item) => item.atTime > horizon);
    for (const item of ready) this.playClick(item.atTime, item.variant);
  }

  private playClick(atTime: number, variant: ClickVariant): void {
    const ctx = this.audioContext;
    if (!ctx) return;

    if (variant === 'restAlarm') {
      // A short two-note pattern so it reads as an "alarm" rather than a
      // single beep easily mistaken for a split cue.
      this.playTone(ctx, atTime, 520, 0.16, 0.4);
      this.playTone(ctx, atTime + 0.2, 780, 0.22, 0.4);
      return;
    }

    const { frequency, durationSeconds, peakGain } = clickProfile(variant);
    this.playTone(ctx, atTime, frequency, durationSeconds, peakGain);
  }

  private playTone(ctx: AudioContext, atTime: number, frequency: number, durationSeconds: number, peakGain: number): void {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, atTime);

    // Short attack/decay envelope so clicks sound percussive rather than
    // producing an audible pop at start/stop.
    gain.gain.setValueAtTime(0, atTime);
    gain.gain.linearRampToValueAtTime(peakGain, atTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, atTime + durationSeconds);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(atTime);
    oscillator.stop(atTime + durationSeconds + 0.02);
  }
}

/** Only called for variants NOT special-cased in `playClick` (i.e. not
 * `restAlarm`, which gets its own two-note pattern there). */
function clickProfile(variant: Exclude<ClickVariant, 'restAlarm'>): { frequency: number; durationSeconds: number; peakGain: number } {
  switch (variant) {
    case 'splitBeep':
      return { frequency: 660, durationSeconds: 0.15, peakGain: 0.3 };
    case 'logConfirm':
      // Short, high, quiet — a tap-confirmation blip, not meant to compete
      // with the approach callouts or draw attention on its own.
      return { frequency: 1800, durationSeconds: 0.05, peakGain: 0.18 };
    default:
      return { frequency: 880, durationSeconds: 0.1, peakGain: 0.3 };
  }
}
