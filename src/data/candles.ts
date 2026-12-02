import {
  BurnDurationMinutes,
  CandleVariation,
  ScripturePassage,
  ScriptureTheme,
  SoundEnvironment,
} from '../types/devotional';

export const CANDLE_VARIATIONS: CandleVariation[] = [
  {
    id: 'ivory',
    name: 'Ivory',
    waxHighlight: '#F6F0E4',
    waxMid: '#DFD4C0',
    waxShadow: '#8B7E6A',
    waxPool: '#FBF6EC',
    subsurfaceGlow: 'rgba(255, 222, 158, 0.55)',
    ambientTint: 'rgba(255, 200, 120, 0.24)',
  },
  {
    id: 'red',
    name: 'Crimson',
    waxHighlight: '#B83232',
    waxMid: '#881D20',
    waxShadow: '#3D0B0E',
    waxPool: '#D94B43',
    subsurfaceGlow: 'rgba(255, 118, 72, 0.58)',
    ambientTint: 'rgba(235, 95, 58, 0.24)',
  },
  {
    id: 'blue',
    name: 'Sapphire',
    waxHighlight: '#4A6FA5',
    waxMid: '#2D4B7A',
    waxShadow: '#121F38',
    waxPool: '#6B91C7',
    subsurfaceGlow: 'rgba(138, 178, 245, 0.42)',
    ambientTint: 'rgba(255, 188, 108, 0.20)',
  },
  {
    id: 'green',
    name: 'Forest',
    waxHighlight: '#477857',
    waxMid: '#2B5338',
    waxShadow: '#112417',
    waxPool: '#639973',
    subsurfaceGlow: 'rgba(148, 214, 148, 0.38)',
    ambientTint: 'rgba(255, 194, 112, 0.20)',
  },
  {
    id: 'yellow',
    name: 'Beeswax',
    waxHighlight: '#E6B44C',
    waxMid: '#B98324',
    waxShadow: '#5E3F0C',
    waxPool: '#F7CE6D',
    subsurfaceGlow: 'rgba(255, 212, 105, 0.62)',
    ambientTint: 'rgba(255, 195, 88, 0.26)',
  },
  {
    id: 'purple',
    name: 'Violet',
    waxHighlight: '#7E5494',
    waxMid: '#56346B',
    waxShadow: '#23132E',
    waxPool: '#9C72B3',
    subsurfaceGlow: 'rgba(196, 138, 232, 0.44)',
    ambientTint: 'rgba(248, 178, 116, 0.21)',
  },
];

export const BURN_DURATIONS: { value: BurnDurationMinutes; label: string }[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '1 hr' },
  { value: 120, label: '2 hrs' },
  { value: 240, label: '4 hrs' },
  { value: 480, label: '8 hrs' },
];

export function formatDurationLabel(minutes: number): string {
  const safe = Math.max(1, Math.round(minutes));
  if (safe < 60) return `${safe} min`;
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  const hrLabel = hrs === 1 ? '1 hr' : `${hrs} hrs`;
  return mins > 0 ? `${hrLabel} ${mins} min` : hrLabel;
}

export const SOUND_ENVIRONMENTS: { id: SoundEnvironment; label: string }[] = [
  { id: 'silence', label: 'Complete Silence' },
  { id: 'piano', label: 'Soft Instrumental Piano' },
  { id: 'worship', label: 'Ambient Worship' },
  { id: 'rain', label: 'Rainfall' },
  { id: 'nature', label: 'Nature Ambience' },
  { id: 'crackle', label: 'Gentle Fire Crackling' },
];

export const SCRIPTURE_THEMES: { id: ScriptureTheme; label: string }[] = [
  { id: 'peace', label: 'Peace' },
  { id: 'comfort', label: 'Comfort in Grief' },
  { id: 'gratitude', label: 'Gratitude' },
  { id: 'night', label: 'Night Watch' },
];

export const SCRIPTURE_PASSAGES: ScripturePassage[] = [
  {
    theme: 'peace',
    reference: 'Psalm 46:10',
    text: 'Be still, and know that I am God.',
  },
  {
    theme: 'peace',
    reference: 'Philippians 4:7',
    text: 'And the peace of God, which transcends all understanding, will guard your hearts and your minds.',
  },
  {
    theme: 'peace',
    reference: 'John 14:27',
    text: 'Peace I leave with you; my peace I give you. Do not let your hearts be troubled and do not be afraid.',
  },
  {
    theme: 'comfort',
    reference: 'Matthew 11:28',
    text: 'Come to me, all you who are weary and burdened, and I will give you rest.',
  },
  {
    theme: 'comfort',
    reference: 'Psalm 34:18',
    text: 'The Lord is close to the brokenhearted and saves those who are crushed in spirit.',
  },
  {
    theme: 'comfort',
    reference: 'Psalm 23:1–3',
    text: 'The Lord is my shepherd; I shall not want. He restores my soul.',
  },
  {
    theme: 'gratitude',
    reference: 'Psalm 118:24',
    text: 'This is the day the Lord has made; let us rejoice and be glad in it.',
  },
  {
    theme: 'gratitude',
    reference: '1 Thessalonians 5:18',
    text: 'Give thanks in all circumstances; for this is God’s will for you.',
  },
  {
    theme: 'gratitude',
    reference: 'James 1:17',
    text: 'Every good and perfect gift is from above, coming down from the Father of the heavenly lights.',
  },
  {
    theme: 'night',
    reference: 'John 1:5',
    text: 'The light shines in the darkness, and the darkness has not overcome it.',
  },
  {
    theme: 'night',
    reference: 'Psalm 4:8',
    text: 'In peace I will lie down and sleep, for you alone, Lord, make me dwell in safety.',
  },
  {
    theme: 'night',
    reference: 'Psalm 119:105',
    text: 'Your word is a lamp to my feet and a light to my path.',
  },
];
