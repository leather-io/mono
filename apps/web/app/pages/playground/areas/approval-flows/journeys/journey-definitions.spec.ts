import BigNumber from 'bignumber.js';
import { describe, expect, test } from 'vitest';

import { journeyDefinitions } from './journey-definitions';
import { journeyHandoff, journeySubmissionFeedback } from './journey-handoff';
import { resolveJourney } from './journey-world';

describe('Journey request fixtures', () => {
  test('shows an immediate receipt only when the Bitcoin PSBT is broadcast', () => {
    const signOnly = resolveJourney('psbt-sign');
    const broadcast = resolveJourney('psbt-sign:sign-and-broadcast');
    const signStep = signOnly?.steps.find(step => step.id === 'sign-psbt');
    const sendStep = broadcast?.steps.find(step => step.id === 'sign-psbt');
    if (!signOnly || !broadcast || !signStep || !sendStep)
      throw new Error('Expected both PSBT approval fixtures');
    const signHandoff = journeyHandoff(signOnly, signStep);
    const sendHandoff = journeyHandoff(broadcast, sendStep);
    expect(signHandoff.destination).toBe('dismiss');
    expect(journeySubmissionFeedback('signed', signStep, signHandoff.destination)).toMatchObject({
      label: 'Transaction signed',
    });
    expect(sendHandoff.destination).toBe('app-receipt');
    expect(journeySubmissionFeedback('pending', sendStep, sendHandoff.destination)).toMatchObject({
      label: 'Transaction submitted',
    });
  });

  test('every amount can be used by the shared balance model, including every variant', () => {
    for (const definition of journeyDefinitions) {
      const steps = [
        ...definition.steps,
        ...(definition.variants?.flatMap(variant => variant.steps) ?? []),
      ];
      for (const step of steps) {
        for (const movement of [...step.movements, ...(step.outcomeMovements ?? [])]) {
          const amount = new BigNumber(movement.amount.replaceAll(',', ''));
          expect(amount.isFinite(), `${definition.id}/${step.id}/${movement.symbol}`).toBe(true);
          expect(amount.isPositive()).toBe(true);
        }
      }
    }
  });
});
