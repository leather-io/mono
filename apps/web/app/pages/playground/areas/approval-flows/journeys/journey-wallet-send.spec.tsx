import { describe, expect, test } from 'vitest';

import type { JourneyStep } from './journey-types';
import { sendDraftError } from './journey-wallet-send';

const bitcoinAddress = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT';
const stacksAddress = 'SPXH3HNBPM5YP15VH16ZXZ9AX6CK289K3MCXRKCB';
const bitcoinStep: JourneyStep = {
  id: 'send',
  kind: 'transaction',
  title: 'Send Bitcoin',
  primaryLabel: 'Send',
  method: 'Leather · Bitcoin transfer',
  chain: 'bitcoin',
  movements: [{ symbol: 'BTC', amount: '0.001', direction: 'out' }],
  fee: { symbol: 'BTC', amount: '0.00001' },
};
const stacksStep: JourneyStep = {
  ...bitcoinStep,
  chain: 'stacks',
  movements: [{ symbol: 'sBTC', amount: '0.001', direction: 'out' }],
  fee: { symbol: 'STX', amount: '0.003' },
};

describe('Wallet send validation', () => {
  test('requires a recipient on the selected network and a positive precise amount', () => {
    const balances = [{ symbol: 'BTC', amount: '1' }];
    expect(
      sendDraftError(bitcoinStep, balances, { recipient: stacksAddress, amount: '0.1' })
    ).toContain('recipient');
    expect(
      sendDraftError(bitcoinStep, balances, { recipient: bitcoinAddress, amount: '0' })
    ).toContain('greater than zero');
    expect(
      sendDraftError(bitcoinStep, balances, { recipient: bitcoinAddress, amount: '0.000000001' })
    ).toContain('decimal places');
    expect(
      sendDraftError(bitcoinStep, balances, { recipient: bitcoinAddress, amount: '0.1' })
    ).toBeUndefined();
  });

  test('reserves same-asset fees and checks a separate fee balance for token sends', () => {
    expect(
      sendDraftError(bitcoinStep, [{ symbol: 'BTC', amount: '1' }], {
        recipient: bitcoinAddress,
        amount: '1',
      })
    ).toContain('including the fee');
    const tokenBalances = [{ symbol: 'sBTC', amount: '0.01' }];
    expect(
      sendDraftError(stacksStep, tokenBalances, { recipient: stacksAddress, amount: '0.001' })
    ).toContain('STX');
    expect(
      sendDraftError(stacksStep, [...tokenBalances, { symbol: 'STX', amount: '0.003' }], {
        recipient: stacksAddress,
        amount: '0.001',
      })
    ).toBeUndefined();
  });
});
