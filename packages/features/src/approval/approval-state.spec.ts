import { describe, expect, test } from 'vitest';

import { resolveApprovalState } from './approval-state';

const signable = { serializedTransaction: '00', txid: 'ab' };

describe(resolveApprovalState.name, () => {
  test('is ready with the signable when nothing blocks or warns', () => {
    expect(resolveApprovalState({ blockReasons: [], warningReasons: [], signable })).toEqual({
      status: 'ready',
      signable,
    });
  });

  test('is warned with every warning reason and the signable', () => {
    expect(
      resolveApprovalState({
        blockReasons: [],
        warningReasons: ['unrestricted-post-condition-mode', 'unbounded-sender-outflow'],
        signable,
      })
    ).toEqual({
      status: 'warned',
      reasons: ['unrestricted-post-condition-mode', 'unbounded-sender-outflow'],
      signable,
    });
  });

  test('is blocked with every block reason, most serious first, and no signable', () => {
    expect(
      resolveApprovalState({
        blockReasons: ['requester-not-connected', 'network-mismatch', 'sender-mismatch'],
        warningReasons: ['unrestricted-post-condition-mode'],
        signable,
      })
    ).toEqual({
      status: 'blocked',
      reasons: ['sender-mismatch', 'network-mismatch', 'requester-not-connected'],
    });
  });

  test('keeps each block reason once', () => {
    expect(
      resolveApprovalState({
        blockReasons: ['enough-signatures', 'signature-outside-vault', 'enough-signatures'],
        warningReasons: [],
        signable,
      })
    ).toEqual({ status: 'blocked', reasons: ['signature-outside-vault', 'enough-signatures'] });
  });
});
