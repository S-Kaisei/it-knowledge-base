import { type ComponentProps, useState } from 'react';
import { useScrollOverflow } from '~/hooks/use-scroll-overflow';

type HorizontalScrollProps = ComponentProps<'div'> & {
  /** Shown below the box while its content is wider than the box (e.g. 「横にスクロールすると…」). */
  hint?: string;
  /** Overflow up to this many px is not signalled (e.g. when only the box's own padding is hidden). */
  overflowTolerance?: number;
};

/**
 * A horizontally scrollable box (table, diagram) that shows *that* it scrolls: an edge fade on each
 * side that hides content (`data-overflow-start` / `data-overflow-end` → app.css `.h-scroll`), and an
 * optional text hint, because overlay scrollbars (macOS, phones) are invisible until scrolled.
 * All other props go to the inner scrolling element.
 */
export function HorizontalScroll({ hint, overflowTolerance = 1, ...rest }: HorizontalScrollProps) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const { start, end } = useScrollOverflow(el, overflowTolerance);
  return (
    <>
      <div className="h-scroll" data-overflow-start={start ? '' : undefined} data-overflow-end={end ? '' : undefined}>
        <div ref={setEl} {...rest} />
      </div>
      {hint && (start || end) ? <p className="scroll-hint">{hint}</p> : null}
    </>
  );
}
