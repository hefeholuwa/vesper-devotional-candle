import { BibleTranslation } from '../types/devotional';

const BOLLS_BASE_URL = 'https://bolls.life';
const CHAPTER_CACHE_KEY = 'vesper_bible_chapters_v1';

export const BIBLE_TRANSLATIONS: { code: BibleTranslation; label: string }[] = [
  { code: 'ESV', label: 'ESV' },
  { code: 'KJV', label: 'KJV' },
  { code: 'NKJV', label: 'NKJV' },
  { code: 'NLT', label: 'NLT' },
  { code: 'AMP', label: 'AMP' },
  { code: 'MSG', label: 'MSG' },
  { code: 'WEB', label: 'WEB' },
];

interface BollsVerse {
  pk?: number;
  verse: number;
  text: string;
}

interface ParsedReference {
  bookId: number;
  bookName: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  normalizedRef: string;
}

const CANON_BOOKS: { id: number; name: string; aliases: string[] }[] = [
  { id: 1, name: 'Genesis', aliases: ['gen', 'ge', 'gn'] },
  { id: 2, name: 'Exodus', aliases: ['exo', 'exod', 'ex'] },
  { id: 3, name: 'Leviticus', aliases: ['lev', 'lv'] },
  { id: 4, name: 'Numbers', aliases: ['num', 'nm', 'nu'] },
  { id: 5, name: 'Deuteronomy', aliases: ['deut', 'deu', 'dt'] },
  { id: 6, name: 'Joshua', aliases: ['josh', 'jos'] },
  { id: 7, name: 'Judges', aliases: ['judg', 'jdg', 'jg'] },
  { id: 8, name: 'Ruth', aliases: ['rut', 'ru'] },
  { id: 9, name: '1 Samuel', aliases: ['1sam', '1sa', '1 sam', 'i samuel'] },
  { id: 10, name: '2 Samuel', aliases: ['2sam', '2sa', '2 sam', 'ii samuel'] },
  { id: 11, name: '1 Kings', aliases: ['1kgs', '1ki', '1 kgs', 'i kings'] },
  { id: 12, name: '2 Kings', aliases: ['2kgs', '2ki', '2 kgs', 'ii kings'] },
  { id: 13, name: '1 Chronicles', aliases: ['1chr', '1ch', '1 chron'] },
  { id: 14, name: '2 Chronicles', aliases: ['2chr', '2ch', '2 chron'] },
  { id: 15, name: 'Ezra', aliases: ['ezr'] },
  { id: 16, name: 'Nehemiah', aliases: ['neh'] },
  { id: 17, name: 'Esther', aliases: ['est', 'esth'] },
  { id: 18, name: 'Job', aliases: ['job'] },
  { id: 19, name: 'Psalm', aliases: ['psalms', 'psa', 'ps'] },
  { id: 20, name: 'Proverbs', aliases: ['prov', 'pro', 'pr'] },
  { id: 21, name: 'Ecclesiastes', aliases: ['eccl', 'ecc', 'eccles'] },
  { id: 22, name: 'Song of Solomon', aliases: ['song', 'songs', 'song of songs', 'sos', 'sng'] },
  { id: 23, name: 'Isaiah', aliases: ['isa', 'is'] },
  { id: 24, name: 'Jeremiah', aliases: ['jer', 'je'] },
  { id: 25, name: 'Lamentations', aliases: ['lam', 'la'] },
  { id: 26, name: 'Ezekiel', aliases: ['ezek', 'eze', 'ez'] },
  { id: 27, name: 'Daniel', aliases: ['dan', 'dn'] },
  { id: 28, name: 'Hosea', aliases: ['hos', 'ho'] },
  { id: 29, name: 'Joel', aliases: ['joe', 'jl'] },
  { id: 30, name: 'Amos', aliases: ['amo', 'am'] },
  { id: 31, name: 'Obadiah', aliases: ['obad', 'oba', 'ob'] },
  { id: 32, name: 'Jonah', aliases: ['jon', 'jnh'] },
  { id: 33, name: 'Micah', aliases: ['mic', 'mi'] },
  { id: 34, name: 'Nahum', aliases: ['nah', 'na'] },
  { id: 35, name: 'Habakkuk', aliases: ['hab', 'hb'] },
  { id: 36, name: 'Zephaniah', aliases: ['zeph', 'zep', 'zp'] },
  { id: 37, name: 'Haggai', aliases: ['hag', 'hg'] },
  { id: 38, name: 'Zechariah', aliases: ['zech', 'zec', 'zc'] },
  { id: 39, name: 'Malachi', aliases: ['mal', 'ml'] },
  { id: 40, name: 'Matthew', aliases: ['matt', 'mat', 'mt'] },
  { id: 41, name: 'Mark', aliases: ['mrk', 'mar', 'mk'] },
  { id: 42, name: 'Luke', aliases: ['luk', 'lk'] },
  { id: 43, name: 'John', aliases: ['joh', 'jn'] },
  { id: 44, name: 'Acts', aliases: ['act', 'ac'] },
  { id: 45, name: 'Romans', aliases: ['rom', 'ro'] },
  { id: 46, name: '1 Corinthians', aliases: ['1cor', '1co', '1 cor'] },
  { id: 47, name: '2 Corinthians', aliases: ['2cor', '2co', '2 cor'] },
  { id: 48, name: 'Galatians', aliases: ['gal', 'ga'] },
  { id: 49, name: 'Ephesians', aliases: ['eph', 'ephes'] },
  { id: 50, name: 'Philippians', aliases: ['phil', 'phi', 'php'] },
  { id: 51, name: 'Colossians', aliases: ['col'] },
  { id: 52, name: '1 Thessalonians', aliases: ['1thess', '1th', '1 thess'] },
  { id: 53, name: '2 Thessalonians', aliases: ['2thess', '2th', '2 thess'] },
  { id: 54, name: '1 Timothy', aliases: ['1tim', '1ti', '1 tim'] },
  { id: 55, name: '2 Timothy', aliases: ['2tim', '2ti', '2 tim'] },
  { id: 56, name: 'Titus', aliases: ['tit', 'ti'] },
  { id: 57, name: 'Philemon', aliases: ['phlm', 'phm'] },
  { id: 58, name: 'Hebrews', aliases: ['heb'] },
  { id: 59, name: 'James', aliases: ['jas', 'jam', 'jm'] },
  { id: 60, name: '1 Peter', aliases: ['1pet', '1pe', '1 pet'] },
  { id: 61, name: '2 Peter', aliases: ['2pet', '2pe', '2 pet'] },
  { id: 62, name: '1 John', aliases: ['1jn', '1jo', '1 jn'] },
  { id: 63, name: '2 John', aliases: ['2jn', '2jo', '2 jn'] },
  { id: 64, name: '3 John', aliases: ['3jn', '3jo', '3 jn'] },
  { id: 65, name: 'Jude', aliases: ['jud'] },
  { id: 66, name: 'Revelation', aliases: ['rev', 'revelations', 're'] },
];

const memoryChapterCache = new Map<string, BollsVerse[]>();

export function cleanVerseText(raw: string): string {
  return raw
    .replace(/<S>\d+<\/S>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseScriptureReference(input: string): ParsedReference | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(.+?)\s+(\d+):(\d+)(?:\s*[-–]\s*(\d+))?$/);
  if (!match) return null;

  const [, rawBook, chapStr, startStr, endStr] = match;
  const normBook = rawBook.toLowerCase().replace(/[^a-z0-9]/g, '');

  const found = CANON_BOOKS.find((b) => {
    if (b.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normBook) return true;
    return b.aliases.some((a) => a.replace(/[^a-z0-9]/g, '') === normBook);
  });

  if (!found) return null;

  const chapter = Number.parseInt(chapStr, 10);
  const verseStart = Number.parseInt(startStr, 10);
  const verseEnd = endStr ? Number.parseInt(endStr, 10) : verseStart;

  if (chapter < 1 || verseStart < 1 || verseEnd < verseStart) return null;

  const normalizedRef =
    verseEnd > verseStart
      ? `${found.name} ${chapter}:${verseStart}–${verseEnd}`
      : `${found.name} ${chapter}:${verseStart}`;

  return {
    bookId: found.id,
    bookName: found.name,
    chapter,
    verseStart,
    verseEnd,
    normalizedRef,
  };
}

export interface VerseStep {
  bookId: number;
  chapter: number;
  verse: number;
  reference: string;
  fallbackText?: string;
  reflection?: string;
}

export function expandReferenceToVerseSteps(input: string): VerseStep[] {
  const parsed = parseScriptureReference(input);
  if (!parsed) return [];
  const maxVerse = Math.min(parsed.verseEnd, parsed.verseStart + 19);
  const steps: VerseStep[] = [];
  for (let v = parsed.verseStart; v <= maxVerse; v++) {
    steps.push({
      bookId: parsed.bookId,
      chapter: parsed.chapter,
      verse: v,
      reference: `${parsed.bookName} ${parsed.chapter}:${v}`,
    });
  }
  return steps;
}

function loadCachedChapter(key: string): BollsVerse[] | null {
  if (memoryChapterCache.has(key)) {
    return memoryChapterCache.get(key) || null;
  }
  try {
    const raw = localStorage.getItem(CHAPTER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, BollsVerse[]>;
    if (Array.isArray(parsed[key])) {
      memoryChapterCache.set(key, parsed[key]);
      return parsed[key];
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function saveCachedChapter(key: string, verses: BollsVerse[]): void {
  memoryChapterCache.set(key, verses);
  try {
    const raw = localStorage.getItem(CHAPTER_CACHE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, BollsVerse[]>) : {};
    const keys = Object.keys(parsed);
    if (keys.length >= 24) {
      delete parsed[keys[0]];
    }
    parsed[key] = verses;
    localStorage.setItem(CHAPTER_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore quota errors
  }
}

export async function fetchChapterFromBolls(
  translation: BibleTranslation,
  bookId: number,
  chapter: number,
): Promise<BollsVerse[]> {
  const key = `${translation}-${bookId}-${chapter}`;
  const cached = loadCachedChapter(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(`${BOLLS_BASE_URL}/get-text/${translation}/${bookId}/${chapter}/`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Bolls.life returned ${res.status}`);
    }
    const data = (await res.json()) as BollsVerse[];
    const cleaned = data.map((v) => ({
      verse: v.verse,
      text: cleanVerseText(v.text),
    }));
    saveCachedChapter(key, cleaned);
    return cleaned;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function fetchScripturePassage(
  translation: BibleTranslation,
  bookId: number,
  chapter: number,
  verseStart: number,
  verseEnd = verseStart,
): Promise<string | null> {
  try {
    const verses = await fetchChapterFromBolls(translation, bookId, chapter);
    const selected = verses
      .filter((v) => v.verse >= verseStart && v.verse <= verseEnd)
      .map((v) => v.text)
      .filter(Boolean);
    if (selected.length === 0) return null;
    const joined = selected.join(' ');
    if (/prohibited me from using|copyright/i.test(joined) && joined.length > 350) {
      return null;
    }
    return joined;
  } catch {
    return null;
  }
}
