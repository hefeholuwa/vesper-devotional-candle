import { SoundEnvironment } from '../types/devotional';

/**
 * Original procedural Web Audio API soundscape synthesizer.
 * Requires explicit user interaction before starting and supports independent volume control.
 */
class SanctuaryAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private envGains: Record<Exclude<SoundEnvironment, 'silence'>, GainNode> | null = null;
  private timers: number[] = [];
  private isInitialized = false;
  private currentEnv: SoundEnvironment = 'silence';
  private enabled = false;
  private volume = 0.65;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.isInitialized && this.ctx) {
      this.buildGraph(this.ctx);
      this.isInitialized = true;
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, brownian: boolean): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (brownian) {
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
        data[i] *= 2.4;
      } else {
        // Pink-ish smoothing
        data[i] = (last + 0.12 * white) / 1.12;
        last = data[i];
        data[i] *= 1.4;
      }
    }
    return buffer;
  }

  private buildGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(ctx.destination);

    const makeChannel = () => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.masterGain!);
      return g;
    };

    this.envGains = {
      piano: makeChannel(),
      worship: makeChannel(),
      rain: makeChannel(),
      nature: makeChannel(),
      crackle: makeChannel(),
    };

    const brownBuffer = this.createNoiseBuffer(ctx, 4, true);
    const pinkBuffer = this.createNoiseBuffer(ctx, 4, false);

    // 1. Crackle bed
    const crackleBed = ctx.createBufferSource();
    crackleBed.buffer = brownBuffer;
    crackleBed.loop = true;
    const crackleLp = ctx.createBiquadFilter();
    crackleLp.type = 'lowpass';
    crackleLp.frequency.value = 280;
    const crackleBedGain = ctx.createGain();
    crackleBedGain.gain.value = 0.32;
    crackleBed.connect(crackleLp);
    crackleLp.connect(crackleBedGain);
    crackleBedGain.connect(this.envGains.crackle);
    crackleBed.start();

    // 2. Rainfall bed
    const rainBed = ctx.createBufferSource();
    rainBed.buffer = pinkBuffer;
    rainBed.loop = true;
    const rainBp = ctx.createBiquadFilter();
    rainBp.type = 'bandpass';
    rainBp.frequency.value = 1150;
    rainBp.Q.value = 0.45;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.45;
    rainBed.connect(rainBp);
    rainBp.connect(rainGain);
    rainGain.connect(this.envGains.rain);
    rainBed.start();

    // 3. Nature breeze bed
    const breezeBed = ctx.createBufferSource();
    breezeBed.buffer = pinkBuffer;
    breezeBed.loop = true;
    const breezeLp = ctx.createBiquadFilter();
    breezeLp.type = 'lowpass';
    breezeLp.frequency.value = 580;
    const breezeLfo = ctx.createOscillator();
    breezeLfo.frequency.value = 0.09;
    const breezeLfoGain = ctx.createGain();
    breezeLfoGain.gain.value = 240;
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(breezeLp.frequency);
    breezeLfo.start();
    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.36;
    breezeBed.connect(breezeLp);
    breezeLp.connect(breezeGain);
    breezeGain.connect(this.envGains.nature);
    breezeBed.start();

    // 4. Ambient Worship Pad (F3, C4, G4, A4 warm cathedral pad)
    const padNotes = [
      { freq: 174.61, amp: 0.24 },
      { freq: 261.63, amp: 0.16 },
      { freq: 392.0, amp: 0.1 },
      { freq: 440.0, amp: 0.06 },
    ];
    const padLfo = ctx.createOscillator();
    padLfo.frequency.value = 0.07;
    const padLfoGain = ctx.createGain();
    padLfoGain.gain.value = 0.03;
    padLfo.connect(padLfoGain);
    padLfo.start();

    padNotes.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = p.freq;
      const g = ctx.createGain();
      g.gain.value = p.amp;
      padLfoGain.connect(g.gain);
      osc.connect(g);
      g.connect(this.envGains!.worship);
      osc.start();
    });
  }

  private clearTimers(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
  }

  private scheduleGenerators(): void {
    this.clearTimers();
    if (!this.enabled || this.currentEnv === 'silence' || !this.ctx || !this.envGains) {
      return;
    }

    if (this.currentEnv === 'crackle') {
      const tick = () => {
        if (!this.enabled || this.currentEnv !== 'crackle' || !this.ctx || !this.envGains) return;
        this.playCracklePop(this.ctx, this.envGains.crackle);
        this.timers.push(window.setTimeout(tick, 180 + Math.random() * 950));
      };
      this.timers.push(window.setTimeout(tick, 220));
    } else if (this.currentEnv === 'piano') {
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
      ];
      let chordIdx = 0;
      const tick = () => {
        if (!this.enabled || this.currentEnv !== 'piano' || !this.ctx || !this.envGains) return;
        const chord = chords[chordIdx % chords.length];
        chord.forEach((freq, i) => {
          this.timers.push(
            window.setTimeout(() => {
              if (this.ctx && this.envGains && this.enabled && this.currentEnv === 'piano') {
                this.playFeltPianoNote(this.ctx, this.envGains.piano, freq);
              }
            }, i * 380),
          );
        });
        chordIdx += 1;
        this.timers.push(window.setTimeout(tick, 4600));
      };
      this.timers.push(window.setTimeout(tick, 120));
    } else if (this.currentEnv === 'nature') {
      const tick = () => {
        if (!this.enabled || this.currentEnv !== 'nature' || !this.ctx || !this.envGains) return;
        this.playNightCricket(this.ctx, this.envGains.nature);
        this.timers.push(window.setTimeout(tick, 1600 + Math.random() * 2800));
      };
      this.timers.push(window.setTimeout(tick, 600));
    }
  }

  private playCracklePop(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(650 + Math.random() * 1700, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.03);
    filter.type = 'bandpass';
    filter.frequency.value = 1100 + Math.random() * 1200;
    filter.Q.value = 2.2;
    const peak = 0.05 + Math.random() * 0.07;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  private playFeltPianoNote(ctx: AudioContext, dest: AudioNode, freq: number): void {
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.value = freq;
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.14;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + 3.2);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 3.7);
    osc2.stop(now + 3.7);
  }

  private playNightCricket(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 3900 + Math.random() * 250;
    gain.gain.setValueAtTime(0.0001, now);
    for (let i = 0; i < 3; i++) {
      const t0 = now + i * 0.09;
      gain.gain.linearRampToValueAtTime(0.012, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    }
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public update(env: SoundEnvironment, enabled: boolean, volume: number): void {
    this.currentEnv = env;
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));

    if (!enabled || env === 'silence') {
      this.clearTimers();
      if (this.ctx && this.envGains) {
        const now = this.ctx.currentTime;
        Object.values(this.envGains).forEach((g) => {
          g.gain.setTargetAtTime(0, now, 0.35);
        });
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.envGains) return;

    const now = ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.volume, now, 0.15);

    (Object.keys(this.envGains) as Exclude<SoundEnvironment, 'silence'>[]).forEach((key) => {
      this.envGains![key].gain.setTargetAtTime(key === env ? 1 : 0, now, 0.45);
    });

    this.scheduleGenerators();
  }

  public playBellChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const partials = [
      { freq: 528, amp: 0.16, decay: 3.4 },
      { freq: 792, amp: 0.06, decay: 2.6 },
      { freq: 1056, amp: 0.03, decay: 2.0 },
    ];
    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = p.freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    });
  }
}

export const sanctuaryAudio = new SanctuaryAudioEngine();
