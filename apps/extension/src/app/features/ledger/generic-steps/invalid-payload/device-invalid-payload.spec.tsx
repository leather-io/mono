import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { LedgerDeviceInvalidPayload } from './device-invalid-payload';

const mocks = vi.hoisted(() => ({
  dismissLedgerAction: vi.fn(),
}));

vi.mock('leather-styles/jsx', () => ({
  Box({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
  },
  Flex({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
  },
  styled: {
    span({ children }: { children: React.ReactNode }) {
      return <span>{children}</span>;
    },
  },
}));

vi.mock('@leather.io/ui', () => ({
  Button({ children, onClick }: { children: React.ReactNode; onClick(): void }) {
    return <button onClick={onClick}>{children}</button>;
  },
}));

vi.mock('@app/features/ledger/illustrations/ledger-illu-connect-ledger-error', () => ({
  ConnectLedgerErr: () => null,
}));

vi.mock('../../components/ledger-wrapper', () => ({
  LedgerWrapper({ children }: { children: React.ReactNode }) {
    return <div>{children}</div>;
  },
}));

vi.mock('@app/features/ledger/flow/ledger-flow.context', () => ({
  useLedgerSteps: () => ({ dismissLedgerAction: mocks.dismissLedgerAction }),
}));

describe(LedgerDeviceInvalidPayload.name, () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('asks to enable blind signing', () => {
    render(
      <LedgerDeviceInvalidPayload errorMessage="Data is invalid : Blind signing must be enabled" />
    );

    expect(screen.getByText('Blind signing required')).toBeTruthy();
    expect(screen.getByText(/enable blind signing in Settings/)).toBeTruthy();
  });

  test('explains that the transaction is too large to review and shows the device reason', () => {
    render(<LedgerDeviceInvalidPayload errorMessage="Data is invalid : Value out of range" />);

    expect(screen.getByText('Transaction too large to review')).toBeTruthy();
    expect(screen.getByText(/Blind signing will not help/)).toBeTruthy();
    expect(screen.getByText('Your Ledger returned: "Value out of range"')).toBeTruthy();
  });

  test('asks to update the stacks app when it cannot show every review screen', () => {
    render(
      <LedgerDeviceInvalidPayload errorMessage="Data is invalid : display_idx_out_of_range" />
    );

    expect(screen.getByText('Stacks app update needed')).toBeTruthy();
    expect(screen.getByText(/Update the Stacks app to 0.27.1 or later/)).toBeTruthy();
  });

  test('shows an unknown device reason verbatim', () => {
    render(
      <LedgerDeviceInvalidPayload errorMessage="Data is invalid : Unexpected post-condition" />
    );

    expect(screen.getByText('Ledger rejected the request')).toBeTruthy();
    expect(
      screen.getByText(
        'Your Ledger returned: "Unexpected post-condition". Try again, and if it repeats, share this message when asking for help.'
      )
    ).toBeTruthy();
  });

  test('keeps the generic copy when the device gives no reason', () => {
    render(<LedgerDeviceInvalidPayload />);

    expect(screen.getByText('Data Invalid')).toBeTruthy();
    expect(
      screen.getByText('Your Ledger device has rejected the payload stating it is invalid')
    ).toBeTruthy();
  });

  test('closes the flow', () => {
    render(<LedgerDeviceInvalidPayload />);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(mocks.dismissLedgerAction).toHaveBeenCalledOnce();
  });
});
