import { describe, expect, it } from 'vitest';
import { crossedCalloutSecond, getActiveSplitMarks, getCalloutSeconds } from './coaching';

describe('getCalloutSeconds', () => {
  it('matches the spec example: 30s target, 3s window, 3s overtime -> 27..33', () => {
    expect(getCalloutSeconds(30, 3, 3)).toEqual([27, 28, 29, 30, 31, 32, 33]);
  });

  it('clamps the window start at zero for short reps', () => {
    expect(getCalloutSeconds(2, 3, 2)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('crossedCalloutSecond', () => {
  const calloutSeconds = [27, 28, 29, 30, 31, 32, 33];

  it('returns null when no whole-second boundary is crossed', () => {
    expect(crossedCalloutSecond(27.1, 27.4, calloutSeconds)).toBeNull();
  });

  it('returns the crossed second when it is in the callout set', () => {
    expect(crossedCalloutSecond(26.9, 27.2, calloutSeconds)).toBe(27);
  });

  it('returns null when the crossed second is outside the callout set', () => {
    expect(crossedCalloutSecond(9.9, 10.1, calloutSeconds)).toBeNull();
  });
});

describe('getActiveSplitMarks', () => {
  it('computes quarter/half as fractions of target time', () => {
    const marks = getActiveSplitMarks(30, { quarter: true, half: true });
    expect(marks).toEqual([
      { label: 'quarter', atSeconds: 7.5 },
      { label: 'half', atSeconds: 15 },
    ]);
  });

  it('omits marks that are toggled off', () => {
    expect(getActiveSplitMarks(30, { quarter: false, half: true })).toEqual([{ label: 'half', atSeconds: 15 }]);
    expect(getActiveSplitMarks(30, { quarter: false, half: false })).toEqual([]);
  });
});
