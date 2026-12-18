import { cleanup, render, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';

import { PrototypeAside, PrototypeAsideProvider } from './prototype-aside';
import { PrototypeTarget, measureTarget } from './prototype-target';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('only shows device controls in a prototype slot and measures the selected target', () => {
  const slot = document.createElement('div');
  const controls = (
    <PrototypeAside>
      <PrototypeTarget id="confirm" selector="button">
        <button type="button">Confirm on device</button>
      </PrototypeTarget>
    </PrototypeAside>
  );
  const { container, rerender } = render(controls);
  expect(container.textContent).toBe('');
  rerender(<PrototypeAsideProvider value={slot}>{controls}</PrototypeAsideProvider>);
  const button = within(slot).getByRole('button', { name: 'Confirm on device' });
  vi.stubGlobal('CSS', { escape: encodeURIComponent });
  vi.spyOn(slot, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 200, 150));
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(new DOMRect(15, 30, 50, 20));
  expect(measureTarget(slot, 'confirm', 0.5)).toEqual({
    left: 10,
    top: 20,
    width: 100,
    height: 40,
  });
  rerender(controls);
  expect(slot.textContent).toBe('');
});
