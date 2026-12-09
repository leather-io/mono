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

  test('leaves the page interactive around a contained drawer', () => {
    render(
      <>
        <button type="button">Outside</button>
        <Sheet isShowing variant="contained-drawer" title="Choose fee">
          <button type="button">Fast</button>
        </Sheet>
      </>
    );

    const outside = screen.getByRole('button', { name: 'Outside' });
    expect(outside.closest('[aria-hidden="true"]')).toBeNull();
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(false);
    expect(document.body.style.pointerEvents).not.toBe('none');

    outside.focus();
    expect(document.activeElement).toBe(outside);
  });

  test('lets Escape reach inputs while a contained drawer is open', () => {
    const onKeyDown = vi.fn();
    render(
      <Sheet isShowing variant="contained-drawer" title="Choose fee">
        <input aria-label="Custom fee" onKeyDown={onKeyDown} />
      </Sheet>
    );

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Custom fee' }), { key: 'Escape' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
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

  test('keeps the default dialog modal', () => {
    render(
      <>
        <button type="button">Outside</button>
        <Sheet isShowing title="Activity">
          <p>No transactions</p>
        </Sheet>
      </>
    );

    const outside = screen.getByText('Outside');
    expect(outside.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(document.body.hasAttribute('data-scroll-locked')).toBe(true);
    expect(document.body.style.pointerEvents).toBe('none');
  });
});
