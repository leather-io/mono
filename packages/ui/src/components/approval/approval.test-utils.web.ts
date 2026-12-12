import { act } from 'react';

import { expect, vi } from 'vitest';

export const longUnbroken = 'x'.repeat(180);
export const textShorteningStyles = ['nowrap', 'trunc_', 'lc_', 'tov_', 'title=', '…'];
export const shorteningStyles = [...textShorteningStyles, 'ov_hidden'];
export const resizeCallbacks: (() => void)[] = [];

export class ResizeObserverStub {
  constructor(callback: ResizeObserverCallback) {
    resizeCallbacks.push(() => callback([], this));
  }
  observe() {
    return undefined;
  }
  unobserve() {
    return undefined;
  }
  disconnect() {
    return undefined;
  }
}

export function expectNothingShortened(container: HTMLElement) {
  shorteningStyles.forEach(style => expect(container.innerHTML).not.toContain(style));
}

export function describedText(element: HTMLElement) {
  return String(element.getAttribute('aria-describedby'))
    .split(' ')
    .map(id => element.ownerDocument.getElementById(id)?.textContent)
    .join(' | ');
}

export function advanceTime(durationMs: number) {
  act(() => {
    vi.advanceTimersByTime(durationMs);
  });
}

export function stubReducedMotion() {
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
}

export function stubAnimationFrame(frameMs: number) {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(performance.now()), frameMs)
  );
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => window.clearTimeout(handle));
}
