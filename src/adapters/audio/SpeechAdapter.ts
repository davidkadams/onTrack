import type { SpeakOptions, VoiceAdapter } from './types';

/**
 * Web Speech API implementation of `VoiceAdapter`. See the interface doc in
 * `types.ts` for why this is isolated behind an adapter: this is the piece
 * most likely to be swapped out first, either for pre-recorded number/word
 * clips scheduled through `ToneEngine` (tighter timing than
 * `speechSynthesis` can offer) or a native TTS module once this ports to
 * React Native / Expo.
 */
export class WebSpeechVoiceAdapter implements VoiceAdapter {
  private synth: SpeechSynthesis | null = typeof window !== 'undefined' ? window.speechSynthesis : null;

  // Safari (desktop and iOS) garbage-collects a SpeechSynthesisUtterance
  // mid-utterance if nothing else holds a reference to it — speak() just
  // goes silent with no error. Keeping a strong reference here until the
  // utterance actually ends/errors is the standard workaround. Harmless
  // on browsers that don't have this bug.
  private pending = new Set<SpeechSynthesisUtterance>();

  speak(text: string, opts: SpeakOptions = {}): void {
    if (!this.synth) return;
    if (opts.interrupt) this.synth.cancel();

    // Leftover-paused-queue workaround (mostly a Safari quirk, harmless
    // elsewhere) — e.g. after the tab was backgrounded, speak() can
    // silently enqueue but never play until resume() is called.
    this.synth.resume();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = opts.rate ?? 1.05;
    utterance.voice = this.pickLocalVoice();

    const release = () => this.pending.delete(utterance);
    utterance.onend = release;
    utterance.onerror = release;

    this.pending.add(utterance);
    this.synth.speak(utterance);
  }

  cancel(): void {
    this.synth?.cancel();
    this.pending.clear();
  }

  /** Chrome's default voice is frequently a network-backed voice (e.g. a
   * "Google ..." voice that calls out to Google's TTS servers). If that
   * network call is blocked — an extension, a firewall, being offline —
   * it fails completely silently: no error, no sound, while Web Audio
   * beeps keep working fine since they never touch the network. Prefer a
   * local voice (`localService: true`) so speech doesn't depend on that
   * round trip at all. */
  private pickLocalVoice(): SpeechSynthesisVoice | null {
    if (!this.synth) return null;
    const voices = this.synth.getVoices();
    if (voices.length === 0) return null;
    return voices.find((voice) => voice.localService) ?? voices[0];
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
