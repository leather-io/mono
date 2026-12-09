import { describe, expect, test } from 'vitest';

import { activeBridgeReceipt, bridgeStatus } from './journey-bridge';
import { type JourneyRun, createJourneyRun, isJourneyRun, reduceJourneyRun } from './journey-state';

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
  test('retries the same deposit notification before finishing the approval journey', () => {
    const submitted = submitBridge();
    expect(submitted.transactions).toMatchObject([
      { requestId, status: 'pending', bridgeStatus: 'notification-failed' },
    ]);

    const notified = reduceJourneyRun(submitted, {
      ...eventContext(submitted),
      type: 'retry-bridge-notification',
    });
    expect(notified.transactions).toMatchObject([
      { requestId, status: 'pending', bridgeStatus: 'notified' },
    ]);
    expect(reduceJourneyRun(submitted, { ...eventContext(submitted), type: 'continue' })).toBe(
      submitted
    );
    expect(isJourneyRun(notified)).toBe(true);
    expect(
      reduceJourneyRun(notified, { ...eventContext(notified), type: 'continue' })
    ).toMatchObject({
      stage: 'ready',
      completedSteps: [0],
    });
  });

  test('resumes older receipts after Bitcoin has confirmed', () => {
    const submitted = submitBridge();
    const confirmed: JourneyRun = {
      ...submitted,
      stage: 'confirmed',
      feePaid: true,
      transactions: submitted.transactions.map(receipt => ({
        ...receipt,
        bridgeStatus: undefined,
        status: 'confirmed',
        feePaid: true,
      })),
    };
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
