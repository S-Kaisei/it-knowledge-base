import { describe, expect, it } from 'vitest';
import { NO_OVERFLOW, sameOverflow, scrollOverflow } from '~/lib/scroll-overflow';

describe('scrollOverflow', () => {
  it('reports no overflow when the content fits (including 1px sub-pixel rounding)', () => {
    expect(scrollOverflow({ scrollLeft: 0, scrollWidth: 300, clientWidth: 300 })).toEqual(NO_OVERFLOW);
    expect(scrollOverflow({ scrollLeft: 0, scrollWidth: 301, clientWidth: 300 })).toEqual(NO_OVERFLOW);
    expect(scrollOverflow({ scrollLeft: 0, scrollWidth: 0, clientWidth: 0 })).toEqual(NO_OVERFLOW);
  });

  it('at the left edge, only the right side hides content', () => {
    expect(scrollOverflow({ scrollLeft: 0, scrollWidth: 1056, clientWidth: 378 })).toEqual({ start: false, end: true });
  });

  it('in the middle, both sides hide content', () => {
    expect(scrollOverflow({ scrollLeft: 200, scrollWidth: 1056, clientWidth: 378 })).toEqual({ start: true, end: true });
  });

  it('at the right edge (fractional scrollLeft), only the left side hides content', () => {
    expect(scrollOverflow({ scrollLeft: 677.5, scrollWidth: 1056, clientWidth: 378 })).toEqual({ start: true, end: false });
    // Overscroll beyond the range is clamped.
    expect(scrollOverflow({ scrollLeft: 900, scrollWidth: 1056, clientWidth: 378 })).toEqual({ start: true, end: false });
  });

  it('treats negative scrollLeft (right-to-left) by magnitude', () => {
    expect(scrollOverflow({ scrollLeft: -100, scrollWidth: 600, clientWidth: 300 })).toEqual({ start: true, end: true });
  });

  it('respects a custom tolerance', () => {
    expect(scrollOverflow({ scrollLeft: 0, scrollWidth: 305, clientWidth: 300 }, 8)).toEqual(NO_OVERFLOW);
  });

  it('sameOverflow compares both edges', () => {
    expect(sameOverflow({ start: true, end: false }, { start: true, end: false })).toBe(true);
    expect(sameOverflow({ start: true, end: false }, { start: true, end: true })).toBe(false);
  });
});
