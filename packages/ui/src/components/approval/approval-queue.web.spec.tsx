import { type ComponentProps } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalQueueBar } from './approval-queue.web';
import { advanceTime, stubReducedMotion } from './approval.test-utils.web';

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

function previous() {
  return screen.getByRole('button', { name: 'Previous request' });
}

function next() {
  return screen.getByRole('button', { name: 'Next request' });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  stubReducedMotion();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe(ApprovalQueueBar.name, () => {
  test('announces the queue position without duplicating site details', () => {
    const { container } = render(bar());
    expect(container.textContent).toBe('2 of 3');
    expect(screen.getByText('2 of 3').getAttribute('aria-live')).toBe('polite');
  });

  test('hides the bar when only one request remains', () => {
    const view = render(bar({ onRejectAll: vi.fn() }));
    expect(next()).toBeTruthy();
    view.rerender(bar({ index: 1, total: 1, onRejectAll: vi.fn() }));
    expect(view.container.innerHTML).toBe('');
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

  test.each([otherOrigin, hostileOrigin])('keeps site changes out of the bar for %s', current => {
    const { container } = render(bar({ origin: current }));
    expect(container.textContent).toBe('2 of 3');
  });

  test('changing the site at the same position resets the review time', () => {
    const onRejectAll = vi.fn();
    const view = render(bar({ onRejectAll }));
    advanceTime(reviewTimeMs);
    view.rerender(bar({ origin: otherOrigin, onRejectAll }));
    fireEvent.click(screen.getByRole('button', { name: 'Reject all' }));
    expect(onRejectAll).not.toHaveBeenCalled();
  });
});
