import type { RhythmTempo, SoundCueType } from "../types/story";

/**
 * Shared Web Audio synthesizer and AudioContext manager for KahaniGully.
 * Synchronously unlocks audio on user interaction so both TTS AudioBuffers
 * and rhythmic Haryanvi dholak / car sound effects play reliably inside iframes & mobile browsers.
 */
class KahaniSoundEngine {
  private ctx: AudioContext | null = null;
  private beatTimer: number | null = null;
  private beatStep = 0;
  private isGroovePlaying = false;

  public unlockAndGetContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    // Play a 1-sample silent buffer synchronously to unlock iOS/Safari/iframe audio output
    try {
      const silent = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // Ignore if context is already active
    }
    return this.ctx;
  }

  private playDholakBass(time: number, gainPeak = 0.28) {
    const ctx = this.unlockAndGetContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(124, time);
    osc.frequency.exponentialRampToValueAtTime(58, time + 0.19);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.27);
  }

  private playDholakTa(time: number, gainPeak = 0.16) {
    const ctx = this.unlockAndGetContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(360, time);
    osc.frequency.exponentialRampToValueAtTime(220, time + 0.09);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.13);
  }

  private playChimeNote(freq: number, time: number, duration = 0.45, gainPeak = 0.14) {
    const ctx = this.unlockAndGetContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  public playCorrectFanfare() {
    const ctx = this.unlockAndGetContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playChimeNote(freq, now + idx * 0.09, 0.42, 0.16);
    });
  }

  public playTryAgainBoop() {
    const ctx = this.unlockAndGetContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playChimeNote(330, now, 0.18, 0.14);
    this.playChimeNote(277.18, now + 0.15, 0.24, 0.14);
  }

  public playCue(cue: SoundCueType) {
    const ctx = this.unlockAndGetContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (cue === "car_rev") {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(72, now);
      osc.frequency.exponentialRampToValueAtTime(195, now + 0.34);
      osc.frequency.exponentialRampToValueAtTime(98, now + 0.65);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
      return;
    }

    if (cue === "horn") {
      [0, 0.22].forEach((offset) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = "triangle";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(440, now + offset);
        osc2.frequency.setValueAtTime(554.37, now + offset);

        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.15, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(now + offset);
        osc2.start(now + offset);
        osc1.stop(now + offset + 0.18);
        osc2.stop(now + offset + 0.18);
      });
      return;
    }

    if (cue === "dholak") {
      this.playDholakBass(now, 0.3);
      this.playDholakTa(now + 0.14, 0.18);
      this.playDholakBass(now + 0.28, 0.26);
      this.playDholakTa(now + 0.38, 0.2);
      this.playDholakBass(now + 0.52, 0.3);
      return;
    }

    if (cue === "lullaby") {
      const notes = [392.0, 440.0, 523.25, 659.25];
      notes.forEach((freq, idx) => {
        this.playChimeNote(freq, now + idx * 0.22, 0.75, 0.12);
      });
      return;
    }

    if (cue === "sheru_roar") {
      // Friendly playful lion roar + victorious chime
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.36);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(640, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);

      this.playChimeNote(587.33, now + 0.2, 0.28, 0.12);
      this.playChimeNote(783.99, now + 0.32, 0.36, 0.14);
      return;
    }

    if (cue === "camera_snap") {
      this.playDholakTa(now, 0.22);
      this.playChimeNote(880, now + 0.08, 0.22, 0.13);
      this.playChimeNote(1174.66, now + 0.16, 0.28, 0.12);
      return;
    }

    if (cue === "brush_sparkle") {
      const sparkleNotes = [659.25, 783.99, 987.77, 1318.51];
      sparkleNotes.forEach((freq, idx) => {
        this.playChimeNote(freq, now + idx * 0.065, 0.25, 0.13);
      });
      return;
    }

    const chimeNotes = [523.25, 659.25, 783.99];
    chimeNotes.forEach((freq, idx) => {
      this.playChimeNote(freq, now + idx * 0.1, 0.38, 0.15);
    });
  }

  public startGroove(tempo: RhythmTempo) {
    this.stopGroove();
    const ctx = this.unlockAndGetContext();
    if (!ctx) return;

    this.isGroovePlaying = true;
    this.beatStep = 0;

    const stepMs = tempo === "upbeat" ? 195 : tempo === "bouncy" ? 245 : 390;

    const tick = () => {
      if (!this.isGroovePlaying) return;
      const now = ctx.currentTime;
      const step = this.beatStep % 8;

      if (tempo === "calm") {
        if (step === 0) this.playDholakBass(now, 0.12);
        if (step === 2) this.playChimeNote(392.0, now, 0.7, 0.06);
        if (step === 4) this.playDholakTa(now, 0.06);
        if (step === 6) this.playChimeNote(523.25, now, 0.7, 0.055);
      } else {
        if (step === 0) {
          this.playDholakBass(now, 0.22);
          this.playDholakTa(now, 0.1);
        } else if (step === 2) {
          this.playDholakTa(now, 0.13);
        } else if (step === 3) {
          this.playDholakBass(now, 0.18);
        } else if (step === 4) {
          this.playDholakTa(now, 0.14);
        } else if (step === 6) {
          this.playDholakBass(now, 0.2);
        } else if (step === 7) {
          this.playDholakTa(now, 0.12);
        }
      }

      this.beatStep += 1;
    };

    tick();
    this.beatTimer = window.setInterval(tick, stepMs);
  }

  public stopGroove() {
    this.isGroovePlaying = false;
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
  }
}

export const soundEngine = new KahaniSoundEngine();
