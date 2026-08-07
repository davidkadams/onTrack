import { describe, expect, it } from 'vitest';
import { computeDeltaSeconds, formatTime, getPaceRating } from './pace';

describe('formatTime', () => {
  it('formats sub-minute durations without a minutes component', () => {
    expect(formatTime(28.4)).toBe('28.4');
  });

  it('formats minute-plus durations as M:SS.t', () => {
    expect(formatTime(75)).toBe('1:15.0');
  });
});

describe('getPaceRating', () => {
  it('rates on-target or faster (within 1s) as ahead', () => {
    expect(getPaceRating(0)).toBe('ahead');
    expect(getPaceRating(-0.5)).toBe('ahead');
    expect(getPaceRating(-1.0)).toBe('ahead');
  });

  it('rates slower by up to 1.5s as caution', () => {
    expect(getPaceRating(0.1)).toBe('caution');
    expect(getPaceRating(1.0)).toBe('caution');
    expect(getPaceRating(1.49)).toBe('caution');
  });

  it('rates faster by more than 1s (up to 1.5s) as caution too', () => {
    expect(getPaceRating(-1.1)).toBe('caution');
    expect(getPaceRating(-1.49)).toBe('caution');
  });

  it('rates 1.5s or more off pace in either direction as off', () => {
    expect(getPaceRating(1.5)).toBe('off');
    expect(getPaceRating(2)).toBe('off');
    expect(getPaceRating(-1.5)).toBe('off');
    expect(getPaceRating(-2)).toBe('off');
  });

  it('composes with computeDeltaSeconds', () => {
    expect(getPaceRating(computeDeltaSeconds(29, 30))).toBe('ahead'); // 1s faster
    expect(getPaceRating(computeDeltaSeconds(32, 30))).toBe('off'); // 2s slower
  });
});
