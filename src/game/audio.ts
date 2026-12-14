import { TRACKS } from './data';
import type { TrackId } from './types';

interface TrackMusicConfig {
  tempoMs: number;
  bassType: OscillatorType;
  leadType: OscillatorType;
  bassNotes: number[];
  leadNotes: number[];
}

const MUSIC_PATTERNS: Record<TrackId, TrackMusicConfig> = {
  candy: {
    tempoMs: 165,
    bassType: 'triangle',
    leadType: 'square',
    bassNotes: [130.81, 130.81, 164.81, 196.0, 174.61, 174.61, 196.0, 246.94],
    leadNotes: [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
      698.46, 0, 880.0, 783.99, 659.25, 587.33, 523.25, 392.0,
    ],
  },
  city: {
    tempoMs: 150,
    bassType: 'sawtooth',
    leadType: 'triangle',
    bassNotes: [146.83, 146.83, 174.61, 196.0, 130.81, 146.83, 220.0, 196.0],
    leadNotes: [
      587.33, 659.25, 0, 783.99, 698.46, 587.33, 523.25, 587.33,
      880.0, 0, 783.99, 698.46, 659.25, 587.33, 523.25, 440.0,
    ],
  },
  dessert: {
    tempoMs: 175,
    bassType: 'sine',
    leadType: 'triangle',
    bassNotes: [196.0, 196.0, 220.0, 246.94, 164.81, 196.0, 293.66, 246.94],
    leadNotes: [
      392.0, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 392.0,
      440.0, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 0,
    ],
  },
  kitchen: {
    tempoMs: 145,
    bassType: 'triangle',
    leadType: 'square',
    bassNotes: [110.0, 164.81, 130.81, 164.81, 146.83, 196.0, 164.81, 130.81],
    leadNotes: [
      440.0, 523.25, 659.25, 523.25, 440.0, 0, 587.33, 659.25,
      698.46, 659.25, 587.33, 523.25, 493.88, 523.25, 659.25, 0,
    ],
  },
  icecream: {
    tempoMs: 170,
    bassType: 'sine',
    leadType: 'sine',
    bassNotes: [164.81, 246.94, 207.65, 246.94, 146.83, 220.0, 185.0, 246.94],
    leadNotes: [
      659.25, 0, 830.61, 987.77, 830.61, 659.25, 739.99, 0,
      987.77, 830.61, 739.99, 659.25, 587.33, 659.25, 830.61, 0,
    ],
  },
  volcano: {
    tempoMs: 138,
    bassType: 'sawtooth',
    leadType: 'sawtooth',
    bassNotes: [82.41, 82.41, 98.0, 110.0, 82.41, 82.41, 123.47, 110.0],
    leadNotes: [
      329.63, 392.0, 440.0, 0, 493.88, 440.0, 392.0, 329.63,
      659.25, 587.33, 493.88, 440.0, 392.0, 440.0, 493.88, 0,
    ],
  },
  chocolate: {
    tempoMs: 168,
    bassType: 'triangle',
    leadType: 'triangle',
    bassNotes: [174.61, 174.61, 220.0, 261.63, 196.0, 220.0, 261.63, 220.0],
    leadNotes: [
      349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 0,
      440.0, 523.25, 698.46, 659.25, 587.33, 523.25, 440.0, 392.0,
    ],
  },
  neon: {
    tempoMs: 132,
    bassType: 'sawtooth',
    leadType: 'square',
    bassNotes: [92.5, 185.0, 92.5, 185.0, 110.0, 220.0, 123.47, 246.94],
    leadNotes: [
      369.99, 554.37, 739.99, 554.37, 440.0, 659.25, 880.0, 659.25,
      493.88, 739.99, 987.77, 739.99, 554.37, 659.25, 739.99, 880.0,
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicPlaying = false;
  private currentTrack: TrackId = 'candy';
  private step = 0;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.2;
      this.musicGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startMusic(trackId?: TrackId): void {
    if (trackId) {
      this.currentTrack = trackId;
    }
    if (this.musicPlaying) {
      this.stopMusic();
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.musicPlaying = true;
    this.step = 0;

    const pattern = MUSIC_PATTERNS[TRACKS[this.currentTrack].musicTheme];

    const tick = () => {
      if (!this.musicPlaying) return;
      if (!this.muted && this.ctx && this.musicGain && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const bassFreq = pattern.bassNotes[this.step % pattern.bassNotes.length];
        const leadFreq = pattern.leadNotes[this.step % pattern.leadNotes.length];

        // Bass pulse
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = pattern.bassType;
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(pattern.bassType === 'sawtooth' ? 0.14 : 0.25, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        bOsc.connect(bGain);
        bGain.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + 0.15);

        // Lead melody
        if (leadFreq > 0) {
          const lOsc = this.ctx.createOscillator();
          const lGain = this.ctx.createGain();
          lOsc.type = pattern.leadType;
          lOsc.frequency.setValueAtTime(leadFreq, now);
          lGain.gain.setValueAtTime(pattern.leadType === 'sine' ? 0.14 : 0.075, now);
          lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          lOsc.connect(lGain);
          lGain.connect(this.musicGain);
          lOsc.start(now);
          lOsc.stop(now + 0.13);
        }
      }
      this.step += 1;
      this.musicTimer = window.setTimeout(tick, pattern.tempoMs);
    };

    tick();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    }
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playCountdown(isGo: boolean): void {
    if (isGo) {
      this.playTone(523.25, 523.25, 0.12, 'triangle', 0.28, 0);
      this.playTone(659.25, 659.25, 0.12, 'triangle', 0.28, 0.06);
      this.playTone(783.99, 1046.5, 0.28, 'triangle', 0.34, 0.12);
    } else {
      this.playTone(392.0, 349.23, 0.16, 'triangle', 0.26);
    }
  }

  public playCoin(combo = 0): void {
    const pitchBoost = 1 + Math.min(combo, 6) * 0.05;
    this.playTone(880 * pitchBoost, 1174.66 * pitchBoost, 0.09, 'sine', 0.22, 0);
    this.playTone(1318.5 * pitchBoost, 1567.98 * pitchBoost, 0.12, 'triangle', 0.18, 0.055);
  }

  public playBoost(): void {
    this.playTone(220, 760, 0.28, 'sawtooth', 0.18, 0);
    this.playTone(440, 1046, 0.24, 'triangle', 0.22, 0.04);
  }

  public playHit(): void {
    this.playTone(170, 52, 0.22, 'sawtooth', 0.32, 0);
    this.playTone(110, 42, 0.25, 'square', 0.18, 0.02);
  }

  public playClick(): void {
    this.playTone(540, 720, 0.05, 'triangle', 0.14);
  }

  public playUnlock(): void {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.22, 0);
    this.playTone(659.25, 659.25, 0.1, 'triangle', 0.22, 0.08);
    this.playTone(783.99, 783.99, 0.1, 'triangle', 0.22, 0.16);
    this.playTone(1046.5, 1046.5, 0.3, 'triangle', 0.26, 0.24);
  }

  public playFinish(won: boolean): void {
    if (won) {
      this.playTone(523.25, 523.25, 0.14, 'triangle', 0.26, 0);
      this.playTone(659.25, 659.25, 0.14, 'triangle', 0.26, 0.11);
      this.playTone(783.99, 783.99, 0.14, 'triangle', 0.26, 0.22);
      this.playTone(1046.5, 1046.5, 0.42, 'triangle', 0.32, 0.33);
    } else {
      this.playTone(440, 440, 0.14, 'triangle', 0.22, 0);
      this.playTone(523.25, 523.25, 0.14, 'triangle', 0.22, 0.12);
      this.playTone(659.25, 659.25, 0.32, 'triangle', 0.24, 0.24);
    }
  }
}

export const soundEngine = new SoundEngine();
