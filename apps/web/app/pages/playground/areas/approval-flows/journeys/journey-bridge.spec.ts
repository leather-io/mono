import { describe, expect, test } from 'vitest';

import { activeBridgeReceipt, bridgeStatus } from './journey-bridge';
import { type JourneyRun, createJourneyRun, isJourneyRun, reduceJourneyRun } from './journey-state';
import { journeyBalances, resolveJourney } from './journey-world';

const journeyId = 'internal-swap:bridge-attention';
const requestId = 'demo-bridge-btc-deposit';

function eventContext(run: JourneyRun) {
  return { runId: run.id, revision: run.revision, at: 1, requestId };
}

function submitBridge() {
  const initialized = createJourneyRun({
    id: 'run-bridge',
    journeyId,
    signer: 'software',
    startedAt: 0,
  });
  const initial = reduceJourneyRun(initialized, {
    ...eventContext(initialized),
    type: 'configure',
    amount: { stepId: 'bridge-deposit', value: '0.002' },
  });
  const requested = reduceJourneyRun(initial, {
    ...eventContext(initial),
    type: 'request',
    kind: 'transaction',
  });
  return reduceJourneyRun(requested, { ...eventContext(requested), type: 'approve' });
}

describe('BTC to sBTC bridge recovery', () => {
  test('retries the notification and credits only after the same Bitcoin deposit confirms', () => {
    const submitted = submitBridge();
    const definition = resolveJourney(journeyId);
    if (!definition) throw new Error('Bridge fixture missing');

    expect(submitted.transactions).toMatchObject([
      { requestId, status: 'pending', bridgeStatus: 'notification-failed' },
    ]);
    expect(reduceJourneyRun(submitted, { ...eventContext(submitted), type: 'fail' })).toBe(
      submitted
    );

    const notified = reduceJourneyRun(submitted, {
      ...eventContext(submitted),
      type: 'retry-bridge-notification',
    });
    expect(notified.transactions).toMatchObject([
      { requestId, status: 'pending', bridgeStatus: 'notified' },
    ]);
    expect(reduceJourneyRun(notified, { ...eventContext(notified), type: 'credit-sbtc' })).toBe(
      notified
    );

    const confirmed = reduceJourneyRun(notified, {
      ...eventContext(notified),
      type: 'confirm',
    });
    expect(reduceJourneyRun(confirmed, { ...eventContext(confirmed), type: 'continue' })).toBe(
      confirmed
    );
    expect(journeyBalances(definition, confirmed)).toEqual(
      expect.arrayContaining([
        { symbol: 'BTC', amount: '0.0822033' },
        { symbol: 'sBTC', amount: '0.01' },
      ])
    );

    const credited = reduceJourneyRun(confirmed, {
      ...eventContext(confirmed),
      type: 'credit-sbtc',
    });
    expect(credited.transactions).toMatchObject([
      { requestId, status: 'confirmed', bridgeStatus: 'credited' },
    ]);
    expect(isJourneyRun(credited)).toBe(true);
    expect(journeyBalances(definition, credited)).toEqual(
      expect.arrayContaining([
        { symbol: 'BTC', amount: '0.0822033' },
        { symbol: 'sBTC', amount: '0.012' },
      ])
    );
    expect(reduceJourneyRun(credited, { ...eventContext(credited), type: 'credit-sbtc' })).toBe(
      credited
    );
    expect(
      reduceJourneyRun(credited, { ...eventContext(credited), type: 'continue' })
    ).toMatchObject({
      stage: 'ready',
      completedSteps: [0],
    });
  });

  test('resumes older receipts after Bitcoin has confirmed', () => {
    const submitted = submitBridge();
    const legacy = {
      ...submitted,
      transactions: submitted.transactions.map(receipt => ({
        ...receipt,
        bridgeStatus: undefined,
      })),
    };
    const confirmed = reduceJourneyRun(legacy, { ...eventContext(legacy), type: 'confirm' });
    const receipt = activeBridgeReceipt(confirmed);
    expect(receipt && bridgeStatus(receipt)).toBe('notification-failed');
    const notified = reduceJourneyRun(confirmed, {
      ...eventContext(confirmed),
      type: 'retry-bridge-notification',
    });
    expect(notified.transactions).toMatchObject([
      { requestId, status: 'confirmed', bridgeStatus: 'notified' },
    ]);
  });
});
