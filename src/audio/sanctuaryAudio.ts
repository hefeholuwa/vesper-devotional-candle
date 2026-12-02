import { SoundEnvironment } from '../types/devotional';

const ONLINE_TRACKS: Record<Exclude<SoundEnvironment, 'silence'>, string> = {
  piano: 'https://assets.mixkit.co/music/127/127.mp3',
  worship: 'https://assets.mixkit.co/music/184/184.mp3',
  rain: 'https://assets.mixkit.co/active_storage/sfx/2393/2393-preview.mp3',
  nature: 'https://assets.mixkit.co/active_storage/sfx/1210/1210-preview.mp3',
  crackle: 'https://assets.mixkit.co/active_storage/sfx/1330/1330-preview.mp3',
};

/**
 * Online streaming ambient audio manager with smooth volume transitions
 * and a gentle Web Audio bell chime for prayer timers.
 */
class SanctuaryAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private currentEnv: SoundEnvironment = 'silence';
  private enabled = false;
  private volume = 0.65;

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.loop = true;
      this.audioEl.preload = 'none';
    }
    return this.audioEl;
  }

  public update(env: SoundEnvironment, enabled: boolean, volume: number): void {
    const clampedVol = Math.max(0, Math.min(1, volume));
    this.volume = clampedVol;

    const el = this.ensureAudioElement();
    if (!el) return;

    if (!enabled || env === 'silence') {
      this.currentEnv = env;
      this.enabled = enabled;
      if (!el.paused) {
        el.pause();
      }
      return;
    }

    const nextUrl = ONLINE_TRACKS[env];
    const envChanged = this.currentEnv !== env;
    const wasDisabled = !this.enabled;

    this.currentEnv = env;
    this.enabled = enabled;
    el.volume = clampedVol;

    if (envChanged || el.src !== nextUrl) {
      el.src = nextUrl;
      el.load();
    }

    if (envChanged || wasDisabled || el.paused) {
      void el.play().catch(() => {
        // Browser autoplay policy blocked playback until next user gesture
      });
    }
  }

  public playBellChime(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const master = this.ctx.createGain();
    master.gain.value = this.volume;
    master.connect(this.ctx.destination);

    const partials = [
      { freq: 528, amp: 0.16, decay: 3.4 },
      { freq: 792, amp: 0.06, decay: 2.6 },
      { freq: 1056, amp: 0.03, decay: 2.0 },
    ];
    partials.forEach((p) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = p.freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    });
  }
}

export const sanctuaryAudio = new SanctuaryAudioEngine();
