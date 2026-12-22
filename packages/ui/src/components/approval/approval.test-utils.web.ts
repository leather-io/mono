import { expect } from 'vitest';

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
