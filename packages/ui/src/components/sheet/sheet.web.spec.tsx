import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  test('keeps a contained drawer modal and exposes its open state on the outer element', () => {
    const { container } = render(
      <>
        <button type="button">Outside</button>
        <div data-testid="host">
          <Sheet isShowing variant="contained-drawer" title="Choose fee">
            <button type="button">Fast</button>
          </Sheet>
        </div>
      </>
    );

    const dialog = screen.getByRole('dialog', { name: 'Choose fee' });
    const outer = screen.getByTestId('host').firstElementChild;
    expect(container.contains(dialog)).toBe(true);
    expect(outer?.getAttribute('data-state')).toBe('open');
    expect(dialog.parentElement).toBe(outer);

    const outside = screen.getByText('Outside');
    expect(outside.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(document.body.style.pointerEvents).toBe('none');
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  test('requests dismissal when the contained backdrop is pressed', async () => {
    const onClose = vi.fn();
    render(
      <div data-testid="host">
        <Sheet isShowing variant="contained-drawer" title="Choose fee" onClose={onClose}>
          <button type="button">Fast</button>
        </Sheet>
      </div>
    );

    const outer = screen.getByTestId('host').firstElementChild;
    if (!outer) throw new Error('Contained drawer backdrop is missing');
    await waitFor(() => {
      fireEvent.pointerDown(outer);
      expect(onClose).toHaveBeenCalled();
    });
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
