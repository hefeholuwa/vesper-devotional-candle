import { describe, expect, it } from 'vitest';
import {
  cleanVerseText,
  expandReferenceToVerseSteps,
  parseScriptureReference,
} from './bibleApi';

describe('bibleApi helpers', () => {
  it('parses standard, numbered, abbreviated, and ranged scripture references', () => {
    expect(parseScriptureReference('Psalm 46:10')).toEqual({
      bookId: 19,
      bookName: 'Psalm',
      chapter: 46,
      verseStart: 10,
      verseEnd: 10,
      normalizedRef: 'Psalm 46:10',
    });

    expect(parseScriptureReference('Ps 23:1-3')).toEqual({
      bookId: 19,
      bookName: 'Psalm',
      chapter: 23,
      verseStart: 1,
      verseEnd: 3,
      normalizedRef: 'Psalm 23:1–3',
    });

    expect(parseScriptureReference('1 Thessalonians 5:18')).toEqual({
      bookId: 52,
      bookName: '1 Thessalonians',
      chapter: 5,
      verseStart: 18,
      verseEnd: 18,
      normalizedRef: '1 Thessalonians 5:18',
    });
  });

  it('rejects invalid scripture references', () => {
    expect(parseScriptureReference('')).toBeNull();
    expect(parseScriptureReference('NotABook 1:1')).toBeNull();
    expect(parseScriptureReference('Psalm 23:5-2')).toBeNull();
  });

  it('cleans Strongs numbers and HTML tags from Bolls.life verse text', () => {
    expect(cleanVerseText('Be still<S>7503</S>, and <i>know</i> that I am God.')).toBe(
      'Be still, and know that I am God.',
    );
  });

  it('expands a verse range into one verse per meditative step', () => {
    const steps = expandReferenceToVerseSteps('Psalm 23:1-3');
    expect(steps.map((s) => s.reference)).toEqual([
      'Psalm 23:1',
      'Psalm 23:2',
      'Psalm 23:3',
    ]);
  });
});
