import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VIGIL_STATE,
  computeBurnProgress,
  formatRemainingTime,
  getRemainingSeconds,
  reconcileLoadedVigil,
} from './storage';

describe('timestamp-based candle burning simulation', () => {
  it('computes burn progress accurately over selected duration', () => {
    const start = 1_000_000;
    expect(computeBurnProgress(null, 120, start)).toBe(0);
    expect(computeBurnProgress(start, 120, start + 60 * 60 * 1000)).toBeCloseTo(0.5);
    expect(computeBurnProgress(start, 120, start + 150 * 60 * 1000)).toBe(1);
  });

  it('computes remaining seconds and formats hours/minutes/seconds', () => {
    const start = 1_000_000;
    expect(getRemainingSeconds(null, 30, start)).toBe(1800);
    expect(getRemainingSeconds(start, 120, start + 30 * 60 * 1000)).toBe(5400);
    expect(formatRemainingTime(0)).toBe('00:00');
    expect(formatRemainingTime(605)).toBe('10:05');
    expect(formatRemainingTime(5400)).toBe('1:30:00');
  });

  it('reconciles a candle that finished burning while the user was away', () => {
    const start = 1_000_000;
    const loaded = {
      ...DEFAULT_VIGIL_STATE,
      isLit: true,
      litAt: start,
      durationMinutes: 60 as const,
    };
    const stillBurning = reconcileLoadedVigil(loaded, start + 30 * 60 * 1000);
    expect(stillBurning.isLit).toBe(true);

    const finishedAway = reconcileLoadedVigil(loaded, start + 65 * 60 * 1000);
    expect(finishedAway.isLit).toBe(false);
    expect(finishedAway.litAt).toBeNull();
    expect(finishedAway.completedAt).toBe(start + 60 * 60 * 1000);
  });

  it('supports arbitrary custom burn durations', () => {
    const start = 1_000_000;
    expect(computeBurnProgress(start, 45, start + 15 * 60 * 1000)).toBeCloseTo(1 / 3);
    expect(getRemainingSeconds(start, 45, start + 15 * 60 * 1000)).toBe(30 * 60);
  });
});
