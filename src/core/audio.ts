export type BgmTrack = 'title' | 'normal' | 'disaster' | 'reversal' | 'none';
export type SeType = 'select' | 'success' | 'failure' | 'reversal';

interface TrackPattern {
  tempoMs: number;
  wave: OscillatorType;
  notes: number[];
  bassWave: OscillatorType;
  bassNotes: number[];
}

const TRACKS: Record<Exclude<BgmTrack, 'none'>, TrackPattern> = {
  title: {
    tempoMs: 260,
    wave: 'triangle',
    notes: [261.63, 329.63, 392.0, 523.25, 493.88, 392.0, 349.23, 392.0],
    bassWave: 'sine',
    bassNotes: [130.81, 130.81, 196.0, 196.0, 174.61, 174.61, 196.0, 196.0],
  },
  normal: {
    tempoMs: 340,
    wave: 'triangle',
    notes: [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66],
    bassWave: 'sine',
    bassNotes: [130.81, 196.0, 164.81, 196.0, 174.61, 130.81, 146.83, 196.0],
  },
  disaster: {
    tempoMs: 170,
    wave: 'sawtooth',
    notes: [220.0, 233.08, 261.63, 233.08, 220.0, 196.0, 207.65, 196.0],
    bassWave: 'triangle',
    bassNotes: [110.0, 110.0, 116.54, 110.0, 98.0, 98.0, 103.83, 98.0],
  },
  reversal: {
    tempoMs: 185,
    wave: 'square',
    notes: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 1046.5],
    bassWave: 'triangle',
    bassNotes: [196.0, 196.0, 261.63, 261.63, 293.66, 329.63, 392.0, 523.25],
  },
};

class AudioManager {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private seGain: GainNode | null = null;
  private currentTrack: BgmTrack = 'none';
  private timerId: number | null = null;
  private stepIndex = 0;
  private bgmVolume = 0.5;
  private seVolume = 0.7;
  private muted = false;

  unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.bgmGain = this.ctx.createGain();
      this.seGain = this.ctx.createGain();
      this.applyGainValues();
      this.bgmGain.connect(this.ctx.destination);
      this.seGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private applyGainValues(): void {
    if (this.bgmGain) this.bgmGain.gain.value = this.muted ? 0 : this.bgmVolume * 0.14;
    if (this.seGain) this.seGain.gain.value = this.muted ? 0 : this.seVolume * 0.25;
  }

  setVolumes(bgm: number, se: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, bgm));
    this.seVolume = Math.max(0, Math.min(1, se));
    this.applyGainValues();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGainValues();
  }

  isMuted(): boolean {
    return this.muted;
  }

  playBgm(track: BgmTrack): void {
    if (this.currentTrack === track) return;
    this.stopBgm();
    this.currentTrack = track;
    if (track === 'none') return;

    this.stepIndex = 0;
    const pattern = TRACKS[track];
    const tick = () => {
      if (!this.ctx || !this.bgmGain || this.muted || this.bgmVolume <= 0) return;
      if (this.ctx.state === 'suspended') return;
      const idx = this.stepIndex % pattern.notes.length;
      const freq = pattern.notes[idx];
      const bassFreq = pattern.bassNotes[idx];
      this.playTone(freq, (pattern.tempoMs / 1000) * 0.8, pattern.wave, this.bgmGain);
      this.playTone(bassFreq, (pattern.tempoMs / 1000) * 0.9, pattern.bassWave, this.bgmGain);
      this.stepIndex++;
    };
    tick();
    this.timerId = window.setInterval(tick, pattern.tempoMs);
  }

  stopBgm(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.currentTrack = 'none';
  }

  playSe(type: SeType): void {
    if (this.muted || this.seVolume <= 0) return;
    this.unlock();
    if (!this.ctx || !this.seGain) return;

    if (type === 'select') {
      this.playTone(523.25, 0.08, 'triangle', this.seGain);
    } else if (type === 'success') {
      this.playSequence([523.25, 659.25, 783.99], 0.08, 'triangle', this.seGain);
    } else if (type === 'failure') {
      this.playSequence([246.94, 207.65, 174.61], 0.12, 'sawtooth', this.seGain);
    } else if (type === 'reversal') {
      this.playSequence([392.0, 523.25, 659.25, 783.99, 1046.5], 0.09, 'square', this.seGain);
    }
  }

  playJingle(): void {
    this.stopBgm();
    if (this.muted || this.seVolume <= 0) return;
    this.unlock();
    if (!this.ctx || !this.seGain) return;
    this.playSequence([523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5], 0.14, 'triangle', this.seGain);
  }

  private playSequence(
    freqs: number[],
    stepSec: number,
    wave: OscillatorType,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      this.playToneAt(f, stepSec * 0.9, wave, dest, now + idx * stepSec);
    });
  }

  private playTone(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    this.playToneAt(freq, durationSec, wave, dest, this.ctx.currentTime);
  }

  private playToneAt(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    dest: AudioNode,
    startTime: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.001, startTime);
    env.gain.linearRampToValueAtTime(1, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(env);
    env.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }
}

export const audio = new AudioManager();
