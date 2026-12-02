export type CandleColorId =
  | 'ivory'
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple';

export type BurnDurationMinutes = 15 | 30 | 60 | 120 | 240 | 480;

export type SoundEnvironment =
  | 'silence'
  | 'piano'
  | 'worship'
  | 'rain'
  | 'nature'
  | 'crackle';

export type PlatformSurface = 'stone' | 'wood';

export type ScriptureTheme = 'peace' | 'comfort' | 'gratitude' | 'night';

export interface CandleVariation {
  id: CandleColorId;
  name: string;
  waxHighlight: string;
  waxMid: string;
  waxShadow: string;
  waxPool: string;
  subsurfaceGlow: string;
  ambientTint: string;
}

export interface ScripturePassage {
  theme: ScriptureTheme;
  reference: string;
  text: string;
}

export interface VigilState {
  color: CandleColorId;
  durationMinutes: BurnDurationMinutes;
  isLit: boolean;
  litAt: number | null;
  completedAt: number | null;
  surface: PlatformSurface;
  showTimer: boolean;
  soundEnvironment: SoundEnvironment;
  volume: number; // 0 to 1
  audioEnabled: boolean;
  dedication: string;
  scriptureTheme: ScriptureTheme;
}
