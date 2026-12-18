import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { CopyIcon, Tooltip } from '@leather.io/ui';

import { AddressRow } from './list-row';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe(AddressRow.name, () => {
  test('explains an icon action on focus and keeps it separate from opening the row', async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      }
    );
    const open = vi.fn();
    const copy = vi.fn();
    render(
      <Tooltip.Provider>
        <AddressRow
          address="bc1qexampleaddress"
          name="Alex"
          actions={[{ label: 'Copy address', icon: <CopyIcon />, onClick: copy }]}
          onClick={open}
        />
      </Tooltip.Provider>
    );

    const action = screen.getByRole('button', { name: 'Copy address' });
    fireEvent.focus(action);
    expect((await screen.findByRole('tooltip')).textContent).toBe('Copy address');
    fireEvent.click(action);
    expect(copy).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Alex'));
    expect(open).toHaveBeenCalledTimes(1);
  });
});
