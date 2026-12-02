export type CandleColorId =
  | 'ivory'
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'purple';

export type BurnDurationMinutes = number;

export type SoundEnvironment =
  | 'silence'
  | 'piano'
  | 'worship'
  | 'rain'
  | 'nature'
  | 'crackle';

export type PlatformSurface = 'stone' | 'wood';

export type RoomMood = 'midnight' | 'hearth' | 'dawn';

export type ChimeIntervalMinutes = 0 | 5 | 10 | 15;

export type ScriptureTheme = 'peace' | 'comfort' | 'gratitude' | 'night' | 'custom';

export type BibleTranslation = 'ESV' | 'KJV' | 'NKJV' | 'NLT' | 'AMP' | 'MSG' | 'WEB';

export type ScripturePaceMinutes = 0 | 2 | 5 | 10;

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
  bookId: number;
  chapter: number;
  verseStart: number;
  verseEnd?: number;
  reflection?: string;
}

export interface VigilHistoryItem {
  id: string;
  color: CandleColorId;
  durationMinutes: BurnDurationMinutes;
  dedication: string;
  completedAt: number;
}

export interface VigilState {
  color: CandleColorId;
  durationMinutes: BurnDurationMinutes;
  isLit: boolean;
  litAt: number | null;
  completedAt: number | null;
  surface: PlatformSurface;
  roomMood: RoomMood;
  breathPacer: boolean;
  chimeIntervalMinutes: ChimeIntervalMinutes;
  showTimer: boolean;
  soundEnvironment: SoundEnvironment;
  volume: number; // 0 to 1
  audioEnabled: boolean;
  dedication: string;
  scriptureTheme: ScriptureTheme;
  bibleTranslation: BibleTranslation;
  scripturePace: ScripturePaceMinutes;
  customVerses: string[];
}
