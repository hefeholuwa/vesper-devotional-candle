import { BurnDurationMinutes, VigilHistoryItem, VigilState } from '../types/devotional';

const VIGIL_STORAGE_KEY = 'vesper_sanctuary_state_v2';
const HISTORY_STORAGE_KEY = 'vesper_vigil_history_v1';

export const DEFAULT_VIGIL_STATE: VigilState = {
  color: 'ivory',
  durationMinutes: 60,
  isLit: false,
  litAt: null,
  completedAt: null,
  surface: 'stone',
  roomMood: 'midnight',
  breathPacer: false,
  chimeIntervalMinutes: 0,
  showTimer: true,
  soundEnvironment: 'silence',
  volume: 0.65,
  audioEnabled: false,
  dedication: '',
  scriptureTheme: 'peace',
  bibleTranslation: 'ESV',
  scripturePace: 0,
  customVerses: [],
};

export function computeBurnProgress(
  litAt: number | null,
  durationMinutes: BurnDurationMinutes,
  now: number = Date.now(),
): number {
  if (!litAt) return 0;
  const elapsedMs = Math.max(0, now - litAt);
  const totalMs = durationMinutes * 60 * 1000;
  if (totalMs <= 0) return 1;
  return Math.min(1, elapsedMs / totalMs);
}

export function getRemainingSeconds(
  litAt: number | null,
  durationMinutes: BurnDurationMinutes,
  now: number = Date.now(),
): number {
  if (!litAt) return durationMinutes * 60;
  const totalMs = durationMinutes * 60 * 1000;
  const remainingMs = Math.max(0, litAt + totalMs - now);
  return Math.ceil(remainingMs / 1000);
}

export function formatRemainingTime(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function reconcileLoadedVigil(
  state: VigilState,
  now: number = Date.now(),
): VigilState {
  const normalizedTranslation =
    (state.bibleTranslation as string) === 'NIV' ? 'ESV' : state.bibleTranslation;
  const legacyRef = (state as VigilState & { customScriptureRef?: string }).customScriptureRef;
  const customVerses = Array.isArray(state.customVerses)
    ? state.customVerses
    : legacyRef && legacyRef.trim()
      ? [legacyRef.trim()]
      : [];

  const baseState: VigilState = {
    ...state,
    bibleTranslation: normalizedTranslation,
    customVerses,
  };

  if (!baseState.isLit || !baseState.litAt) {
    return baseState;
  }
  const endTime = baseState.litAt + baseState.durationMinutes * 60 * 1000;
  if (now >= endTime) {
    return {
      ...baseState,
      isLit: false,
      litAt: null,
      completedAt: endTime,
    };
  }
  return baseState;
}

export function loadVigilState(): VigilState {
  try {
    const raw = localStorage.getItem(VIGIL_STORAGE_KEY);
    if (!raw) return DEFAULT_VIGIL_STATE;
    const parsed = JSON.parse(raw) as Partial<VigilState>;
    return reconcileLoadedVigil({ ...DEFAULT_VIGIL_STATE, ...parsed });
  } catch {
    return DEFAULT_VIGIL_STATE;
  }
}

export function saveVigilState(state: VigilState): void {
  try {
    localStorage.setItem(VIGIL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadVigilHistory(): VigilHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as VigilHistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVigilHistory(items: VigilHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // Ignore storage errors
  }
}
