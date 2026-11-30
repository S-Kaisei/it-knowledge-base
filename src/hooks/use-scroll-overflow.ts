import { useEffect, useState } from 'react';
import { NO_OVERFLOW, type ScrollOverflow, sameOverflow, scrollOverflow } from '~/lib/scroll-overflow';

/**
 * Tracks which edges of a horizontally scrollable element hide content. Runs only in the browser
 * (useEffect); during pre-render and before the first measurement it reports no overflow, so the
 * server HTML and the first client render agree (no hydration mismatch).
 * The element and its children are observed, so it updates when the container resizes or content
 * (e.g. a Mermaid SVG) is inserted, as well as on scroll. Overflow up to `tolerance` px is ignored.
 */
export function useScrollOverflow(el: HTMLElement | null, tolerance = 1): ScrollOverflow {
  const [state, setState] = useState<ScrollOverflow>(NO_OVERFLOW);

  useEffect(() => {
    if (!el) return undefined;
    const update = () => {
      const next = scrollOverflow(el, tolerance);
      setState((prev) => (sameOverflow(prev, next) ? prev : next));
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    let resize: ResizeObserver | undefined;
    let mutation: MutationObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resize = new ResizeObserver(update);
      const observeChildren = () => {
        for (const child of el.children) resize?.observe(child);
      };
      resize.observe(el);
      observeChildren();
      mutation = new MutationObserver(() => {
        observeChildren();
        update();
      });
      mutation.observe(el, { childList: true });
    }
    return () => {
      el.removeEventListener('scroll', update);
      resize?.disconnect();
      mutation?.disconnect();
    };
  }, [el, tolerance]);

  return state;
}
