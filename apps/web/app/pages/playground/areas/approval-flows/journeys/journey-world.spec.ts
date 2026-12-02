import { describe, expect, test } from 'vitest';

import { type JourneyTransaction, createJourneyRun } from './journey-state';
import type { JourneyDefinition, JourneyStep } from './journey-types';
import {
  effectiveStep,
  isJourneyFeeAffordable,
  journeyBalances,
  journeyFeeFiat,
  journeyPortfolioValue,
} from './journey-world';

const step: JourneyStep = {
  id: 'swap',
  kind: 'transaction',
  title: 'Swap STX for sBTC',
  primaryLabel: 'Swap',
  method: 'stx_callContract',
  chain: 'stacks',
  movements: [
    { symbol: 'STX', amount: '100', direction: 'out' },
    {
      symbol: 'sBTC',
      amount: '0.001',
      direction: 'in',
      quote: { source: { name: 'Demo quote', explanation: 'Demo rate' }, minimum: '0.0009' },
    },
  ],
  fee: { amount: '0.003', symbol: 'STX' },
};
const definition: JourneyDefinition = {
  id: 'swap',
  title: 'Swap',
  category: 'apps',
  appName: 'Demo',
  origin: 'https://app.example',
  description: 'Demo',
  goal: 'Swap',
  steps: [step],
};

function receipt(status: JourneyTransaction['status'], feePaid: boolean): JourneyTransaction {
  return { requestId: `${status}-${feePaid}`, stepIndex: 0, status, feePaid, amounts: {} };
}

describe('Journey account world', () => {
  test('keeps the receive side proportional when the editable amount changes', () => {
    const changed = effectiveStep(step, { swap: '250' });
    expect(changed.movements.map(item => item.amount)).toEqual(['250', '0.0025']);
    expect(changed.movements[1]?.quote?.minimum).toBe('0.00225');
    expect(step.movements[0]?.amount).toBe('100');
  });
  test('changes balances only for confirmed assets and actually charged fees', () => {
    const initial = createJourneyRun({
      id: 'test',
      journeyId: 'swap',
      signer: 'software',
      startedAt: 0,
    });
    const run = { ...initial, transactions: [receipt('failed', true), receipt('pending', false)] };
    expect(journeyBalances(definition, run).find(item => item.symbol === 'STX')?.amount).toBe(
      '9,999.997'
    );
    const confirmed = {
      ...initial,
      transactions: [receipt('failed', true), receipt('confirmed', true)],
    };
    expect(journeyBalances(definition, confirmed).find(item => item.symbol === 'STX')?.amount).toBe(
      '9,899.994'
    );
    expect(
      journeyBalances(definition, confirmed).find(item => item.symbol === 'sBTC')?.amount
    ).toBe('0.011');
  });
  test('wallet priced balance reflects cached booked transactions', () => {
    const initial = createJourneyRun({
      id: 'portfolio',
      journeyId: 'swap',
      signer: 'software',
      startedAt: 0,
    });
    expect(journeyPortfolioValue(definition, initial)).toBe('$18,966.77');
    expect(
      journeyPortfolioValue(definition, { ...initial, transactions: [receipt('pending', false)] })
    ).toBe('$18,966.77');
    expect(
      journeyPortfolioValue(definition, { ...initial, transactions: [receipt('confirmed', true)] })
    ).toBe('$18,995.30');
  });

  test('reuses the submitted movement as context for a later approval', () => {
    const next = { ...step, id: 'withdraw' };
    const run = {
      ...createJourneyRun({ id: 'later', journeyId: 'swap', signer: 'software', startedAt: 0 }),
      transactions: [receipt('pending', false)],
      completedSteps: [0],
      stepIndex: 1,
    };
    expect(journeyBalances({ ...definition, steps: [step, next] }, run)).toContainEqual({
      symbol: 'sBTC',
      amount: '0.011',
    });
    expect(journeyBalances(definition, run)).toContainEqual({ symbol: 'sBTC', amount: '0.01' });
  });

  test('uses the review fee tier for charged balances and shows fiat from demo prices', () => {
    const editableStep: JourneyStep = {
      ...step,
      feeChoices: [{ speed: 'fast', amount: '0.006' }],
    };
    const paid: JourneyTransaction = { ...receipt('confirmed', true), feeSpeed: 'fast' };
    const confirmed = {
      ...createJourneyRun({ id: 'fees', journeyId: 'swap', signer: 'software', startedAt: 0 }),
      transactions: [paid],
    };
    expect(
      journeyBalances({ ...definition, steps: [editableStep] }, confirmed).find(
        item => item.symbol === 'STX'
      )?.amount
    ).toBe('9,899.994');
    expect(effectiveStep(step, {}, 'fast').fee).toEqual(step.fee);
    expect(journeyFeeFiat({ amount: '0.000018', symbol: 'BTC' })).toBe('$1.98');
    expect(journeyFeeFiat({ amount: '0.006', symbol: 'STX' })).toBe('< $0.01');
    expect(
      isJourneyFeeAffordable(editableStep, { amount: '0.006', symbol: 'STX' }, [
        { symbol: 'STX', amount: '100.005' },
      ])
    ).toBe(false);
  });
});
