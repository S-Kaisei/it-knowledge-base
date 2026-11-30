import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mdxComponents } from '~/components/article/mdx-components';
import { HorizontalScroll } from '~/components/ui/horizontal-scroll';

const HINT = '横にスクロールすると続きを表示できます。';

/** jsdom has no layout: give the scroll box fixed metrics. */
function setMetrics(el: HTMLElement, m: { scrollWidth: number; clientWidth: number; scrollLeft?: number }) {
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: m.scrollWidth });
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: m.clientWidth });
  el.scrollLeft = m.scrollLeft ?? 0;
}

describe('HorizontalScroll', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('pre-render output has no overflow markers or hint (same as the first client render)', () => {
    const html = renderToString(
      <HorizontalScroll className="box" role="region" aria-label="表" tabIndex={0} hint={HINT}>
        x
      </HorizontalScroll>,
    );
    expect(html).toContain('class="h-scroll"');
    expect(html).not.toContain('data-overflow');
    expect(html).not.toContain(HINT);
  });

  it('marks the hidden edges and shows the hint while the content is wider than the box', async () => {
    // Capture the ResizeObserver callback so the test can trigger a re-measure.
    const observers: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          observers.push(cb);
        }
        observe() {}
        disconnect() {}
      },
    );
    const { container } = render(
      <HorizontalScroll className="box" role="region" aria-label="図" tabIndex={0} hint={HINT}>
        <span>wide</span>
      </HorizontalScroll>,
    );
    const box = screen.getByRole('region', { name: '図' });
    const wrapper = container.querySelector('.h-scroll');
    expect(box).toHaveClass('box');
    expect(wrapper).not.toHaveAttribute('data-overflow-end');
    expect(screen.queryByText(HINT)).toBeNull();

    setMetrics(box, { scrollWidth: 1056, clientWidth: 378 });
    await act(async () => observers.forEach((cb) => cb()));
    expect(wrapper).toHaveAttribute('data-overflow-end');
    expect(wrapper).not.toHaveAttribute('data-overflow-start');
    expect(screen.getByText(HINT)).toBeVisible();

    setMetrics(box, { scrollWidth: 1056, clientWidth: 378, scrollLeft: 678 });
    fireEvent.scroll(box);
    expect(wrapper).toHaveAttribute('data-overflow-start');
    expect(wrapper).not.toHaveAttribute('data-overflow-end');

    setMetrics(box, { scrollWidth: 378, clientWidth: 378 });
    await act(async () => observers.forEach((cb) => cb()));
    expect(wrapper).not.toHaveAttribute('data-overflow-start');
    expect(screen.queryByText(HINT)).toBeNull();
  });

  it('ignores overflow up to overflowTolerance (only padding / empty margin hidden)', async () => {
    const observers: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          observers.push(cb);
        }
        observe() {}
        disconnect() {}
      },
    );
    const { container } = render(
      <HorizontalScroll role="region" aria-label="図" hint={HINT} overflowTolerance={16}>
        x
      </HorizontalScroll>,
    );
    const box = screen.getByRole('region', { name: '図' });
    setMetrics(box, { scrollWidth: 730, clientWidth: 718 });
    await act(async () => observers.forEach((cb) => cb()));
    expect(container.querySelector('.h-scroll')).not.toHaveAttribute('data-overflow-end');
    expect(screen.queryByText(HINT)).toBeNull();
    setMetrics(box, { scrollWidth: 805, clientWidth: 718 });
    await act(async () => observers.forEach((cb) => cb()));
    expect(container.querySelector('.h-scroll')).toHaveAttribute('data-overflow-end');
    expect(screen.getByText(HINT)).toBeVisible();
  });

  it('wraps MDX tables in a keyboard-scrollable region inside the affordance wrapper', () => {
    const Table = mdxComponents.table as (p: { children?: ReactNode }) => ReactElement;
    const { container } = render(
      <Table>
        <tbody>
          <tr>
            <td>READ UNCOMMITTED</td>
          </tr>
        </tbody>
      </Table>,
    );
    const region = screen.getByRole('region', { name: '表' });
    expect(region).toHaveClass('table-wrap');
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region.parentElement).toBe(container.querySelector('.h-scroll'));
    expect(region.querySelector('table')).not.toBeNull();
  });
});
