import { type ComponentProps, act } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalQueueBar } from './approval-queue.web';

type QueueProps = ComponentProps<typeof ApprovalQueueBar>;

const reviewTimeMs = 600;
const origin = 'https://app.bitflow.finance';
const otherOrigin = 'https://gamma.io';
const hostileOrigin = 'https://app.bitflow.finance\u202Emoc.live';

function bar(props: Partial<QueueProps> = {}) {
  return (
    <ApprovalQueueBar
      index={2}
      total={3}
      origin={origin}
      onPrevious={vi.fn()}
      onNext={vi.fn()}
      {...props}
    />
  );
}

function advanceTime(durationMs: number) {
  act(() => {
    vi.advanceTimersByTime(durationMs);
  });
}

function previous() {
  return screen.getByRole('button', { name: 'Previous request' });
}

function next() {
  return screen.getByRole('button', { name: 'Next request' });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent() {
      return true;
    },
  }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe(ApprovalQueueBar.name, () => {
  test('draws the position, the count and the site from typed props', () => {
    const { container } = render(bar());
    expect(container.textContent).toContain('2 of 3 from app.bitflow.finance');
    expect(screen.getByText('app.bitflow.finance').className).toContain('unicode-bidi_isolate');
  });

  test.each([
    [0, 3],
    [4, 3],
    [-1, 3],
    [1.5, 3],
    [1, 2.5],
    [Number.NaN, 3],
    [1, Number.POSITIVE_INFINITY],
    [1, 0],
    [2 ** 53, 2 ** 53],
  ])('a bad pair %j of %j draws nothing', (index, total) => {
    const { container } = render(bar({ index, total }));
    expect(container.innerHTML).toBe('');
  });

  test.each([
    [1, 3, 'true', 'false'],
    [2, 3, 'false', 'false'],
    [3, 3, 'false', 'true'],
    [1, 1, 'true', 'true'],
  ])('at %i of %i previous is off %s and next is off %s', (index, total, first, last) => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(bar({ index, total, onPrevious, onNext }));
    expect(previous().getAttribute('aria-disabled')).toBe(first);
    expect(next().getAttribute('aria-disabled')).toBe(last);
    fireEvent.click(previous());
    fireEvent.click(next());
    expect(onPrevious).toHaveBeenCalledTimes(first === 'true' ? 0 : 1);
    expect(onNext).toHaveBeenCalledTimes(last === 'true' ? 0 : 1);
  });

  test('a button at its end keeps focus and stays a button', () => {
    const view = render(bar({ index: 2 }));
    next().focus();
    view.rerender(bar({ index: 3 }));
    expect(document.activeElement).toBe(next());
    expect(next()).toHaveProperty('disabled', false);
  });

  test('takes no focus by itself', () => {
    render(bar({ onRejectAll: vi.fn() }));
    expect(document.activeElement).toBe(document.body);
  });

  test('moving never rejects', () => {
    const onRejectAll = vi.fn();
    render(bar({ onRejectAll }));
    advanceTime(reviewTimeMs);
    fireEvent.click(next());
    fireEvent.click(previous());
    expect(onRejectAll).not.toHaveBeenCalled();
  });

  test('Reject all is drawn only with a handler', () => {
    const view = render(bar());
    expect(screen.queryByRole('button', { name: 'Reject all' })).toBeNull();
    view.rerender(bar({ onRejectAll: vi.fn() }));
    expect(screen.getByRole('button', { name: 'Reject all' })).toBeTruthy();
  });

  test('Reject all waits the review time, fires once, and waits again', () => {
    const onRejectAll = vi.fn();
    render(bar({ onRejectAll }));
    const reject = screen.getByRole('button', { name: 'Reject all' });
    fireEvent.click(reject);
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(reject);
    expect(onRejectAll).not.toHaveBeenCalled();
    advanceTime(1);
    fireEvent.click(reject);
    fireEvent.click(reject);
    reject.click();
    expect(onRejectAll).toHaveBeenCalledOnce();
    advanceTime(reviewTimeMs);
    fireEvent.click(reject);
    expect(onRejectAll).toHaveBeenCalledTimes(2);
  });

  test('Reject all waits again after the queue moves', () => {
    const onRejectAll = vi.fn();
    const view = render(bar({ index: 1, onRejectAll }));
    advanceTime(reviewTimeMs);
    view.rerender(bar({ index: 2, onRejectAll }));
    const reject = screen.getByRole('button', { name: 'Reject all' });
    fireEvent.click(reject);
    advanceTime(reviewTimeMs - 1);
    fireEvent.click(reject);
    expect(onRejectAll).not.toHaveBeenCalled();
    advanceTime(1);
    fireEvent.click(reject);
    expect(onRejectAll).toHaveBeenCalledOnce();
  });

  test('a key that repeats does not fire Reject all', () => {
    render(bar({ onRejectAll: vi.fn() }));
    const reject = screen.getByRole('button', { name: 'Reject all' });
    expect(fireEvent.keyDown(reject, { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(reject, { key: 'Enter' })).toBe(true);
  });

  test('no site change: no badge and no note', () => {
    render(bar());
    expect(screen.queryByText('New site')).toBeNull();
  });

  test.each([
    [1, 2, 'The first request came from gamma.io'],
    [2, 3, 'The first 2 came from gamma.io'],
  ])('a site change after %i earlier requests says so', (earlierCount, index, text) => {
    const { container } = render(
      bar({ index, siteChange: { earlierCount, earlierOrigin: otherOrigin } })
    );
    expect(screen.getByText('New site')).toBeTruthy();
    expect(container.textContent).toContain(text);
  });

  test.each([
    ['no earlier site', { earlierCount: 1 }],
    ['a count of 0', { earlierCount: 0, earlierOrigin: otherOrigin }],
    ['a count as large as the position', { earlierCount: 2, earlierOrigin: otherOrigin }],
    ['a fraction', { earlierCount: 0.5, earlierOrigin: otherOrigin }],
  ])('a site change with %s draws the general note, never a count', (_, siteChange) => {
    const { container } = render(bar({ index: 2, siteChange }));
    expect(container.textContent).toContain('Earlier requests came from other sites');
    expect(container.textContent).not.toContain('The first');
  });

  test('a site change at the first request is ignored: nothing came before it', () => {
    const { container } = render(
      bar({ index: 1, siteChange: { earlierCount: 1, earlierOrigin: otherOrigin } })
    );
    expect(screen.queryByText('New site')).toBeNull();
    expect(container.textContent).not.toContain('Earlier requests');
    expect(container.textContent).not.toContain('The first');
    expect(container.textContent).toContain('1 of 3 from app.bitflow.finance');
  });

  test('a site that cannot be read is not drawn as text', () => {
    const { container } = render(
      bar({ origin: hostileOrigin, siteChange: { earlierCount: 1, earlierOrigin: 'not a site' } })
    );
    expect(container.textContent).toContain('2 of 3 from Unknown site');
    expect(container.textContent).toContain('The first request came from Unknown site');
    expect(container.textContent).not.toContain('moc.live');
  });
});
