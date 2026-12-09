import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { Sheet } from './sheet.web';

describe(Sheet.name, () => {
  test('keeps a contained drawer in its host and requests dismissal on Escape', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Sheet isShowing variant="contained-drawer" title="Choose fee" onClose={onClose}>
        <button type="button">Fast</button>
      </Sheet>
    );

    const dialog = screen.getByRole('dialog', { name: 'Choose fee' });
    expect(container.contains(dialog)).toBe(true);
    expect(dialog.contains(screen.getByRole('button', { name: 'Fast' }))).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('keeps the default dialog in the viewport portal', () => {
    const onClose = vi.fn();
    const { container } = render(
      <Sheet isShowing title="Activity" description="Recent wallet activity" onClose={onClose}>
        <p>No transactions</p>
      </Sheet>
    );

    const dialog = screen.getByRole('dialog', {
      name: 'Activity',
      description: 'Recent wallet activity',
    });
    expect(container.contains(dialog)).toBe(false);
    expect(dialog.contains(screen.getByText('No transactions'))).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
