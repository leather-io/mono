import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { BitcoinError } from '@leather.io/bitcoin';
import type { AccountRequest } from '@leather.io/services';
import { createMoney } from '@leather.io/utils';

import { BitcoinFeesLoader } from './bitcoin-fees-loader';

interface MockFeesQueryResult {
  data: unknown;
  isLoading: boolean;
  error: unknown;
}

const h = vi.hoisted((): { result: MockFeesQueryResult } => ({
  result: { data: undefined, isLoading: true, error: null },
}));

vi.mock('@app/query/bitcoin/fees/bitcoin-transaction-fees.hooks', () => ({
  useBitcoinTransactionFees: () => h.result,
}));

const account: AccountRequest = { account: { id: { fingerprint: 'abc', accountIndex: 0 } } };

const feeRates = {
  chain: 'bitcoin',
  options: {
    low: { rate: 1, value: createMoney(141, 'BTC') },
    standard: { rate: 2, value: createMoney(282, 'BTC') },
    high: { rate: 3, value: createMoney(423, 'BTC') },
  },
};

function renderLoader() {
  return render(
    <BitcoinFeesLoader account={account} recipients={[]} utxos={[]}>
      {({ fees, isInsufficientFunds }) => (
        <div>
          <span>{isInsufficientFunds ? 'insufficient funds' : 'funded'}</span>
          <span>{fees ? `standard ${fees.standard.feeRate}` : 'no fees'}</span>
        </div>
      )}
    </BitcoinFeesLoader>
  );
}

describe(BitcoinFeesLoader.name, () => {
  beforeEach(() => {
    h.result = { data: undefined, isLoading: true, error: null };
  });

  test('renders nothing while fees load', () => {
    const { container } = renderLoader();

    expect(container.innerHTML).toEqual('');
  });

  test('renders children with fees once they load', () => {
    h.result = { data: feeRates, isLoading: false, error: null };

    renderLoader();

    expect(screen.getByText('funded')).toBeDefined();
    expect(screen.getByText('standard 2')).toBeDefined();
  });

  test('renders children with the insufficient funds flag when coin selection fails', () => {
    h.result = { data: undefined, isLoading: false, error: new BitcoinError('InsufficientFunds') };

    renderLoader();

    expect(screen.getByText('insufficient funds')).toBeDefined();
    expect(screen.getByText('no fees')).toBeDefined();
  });

  test('keeps the insufficient funds flag when the fees later load', () => {
    h.result = { data: undefined, isLoading: false, error: new BitcoinError('InsufficientFunds') };
    const { rerender } = renderLoader();

    h.result = { data: feeRates, isLoading: false, error: null };
    rerender(
      <BitcoinFeesLoader account={account} recipients={[]} utxos={[]}>
        {({ isInsufficientFunds }) => (
          <span>{isInsufficientFunds ? 'insufficient funds' : 'funded'}</span>
        )}
      </BitcoinFeesLoader>
    );

    expect(screen.getByText('insufficient funds')).toBeDefined();
  });

  test('renders nothing for other fee errors', () => {
    h.result = { data: undefined, isLoading: false, error: new Error('Network error') };

    const { container } = renderLoader();

    expect(container.innerHTML).toEqual('');
  });
});
