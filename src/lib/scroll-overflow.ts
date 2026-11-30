export type ScrollOverflow = {
  /** Content is hidden to the left (the user has scrolled right). */
  start: boolean;
  /** Content is hidden to the right (more can be revealed by scrolling right). */
  end: boolean;
};

export const NO_OVERFLOW: ScrollOverflow = { start: false, end: false };

/**
 * Which edges of a horizontal scroll container hide content. Sub-pixel layout (fractional widths,
 * zoom) can leave 1px of "overflow" that is not real, so differences up to `tolerance` are ignored.
 * Negative scrollLeft (RTL) is treated by magnitude.
 */
export function scrollOverflow(
  { scrollLeft, scrollWidth, clientWidth }: { scrollLeft: number; scrollWidth: number; clientWidth: number },
  tolerance = 1,
): ScrollOverflow {
  const hidden = scrollWidth - clientWidth;
  if (!(hidden > tolerance)) return NO_OVERFLOW;
  const left = Math.min(Math.abs(scrollLeft), hidden);
  return { start: left > tolerance, end: hidden - left > tolerance };
}

export function sameOverflow(a: ScrollOverflow, b: ScrollOverflow): boolean {
  return a.start === b.start && a.end === b.end;
}
