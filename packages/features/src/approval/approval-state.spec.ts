import { describe, expect, test } from 'vitest';

import { approvalReasonTargets, resolveApprovalState } from './approval-state';

const signable = { serializedTransaction: '00', txid: 'ab' };

describe(resolveApprovalState.name, () => {
  test('is ready with the signable when nothing blocks or warns', () => {
    expect(
      resolveApprovalState({ blockReasons: [], warningReasons: [], noteReasons: [], signable })
    ).toEqual({
      status: 'ready',
      notes: [],
      signable,
    });
  });

  test('is warned with every warning reason and the signable', () => {
    expect(
      resolveApprovalState({
        blockReasons: [],
        warningReasons: ['unrestricted-post-condition-mode', 'unbounded-sender-outflow'],
        noteReasons: [],
        signable,
      })
    ).toEqual({
      status: 'warned',
      reasons: ['unrestricted-post-condition-mode', 'unbounded-sender-outflow'],
      notes: [],
      signable,
    });
  });

  test('is blocked with every block reason, causes before their consequences, and no signable', () => {
    expect(
      resolveApprovalState({
        blockReasons: ['requester-not-connected', 'network-mismatch', 'sender-mismatch'],
        warningReasons: ['unrestricted-post-condition-mode'],
        noteReasons: [],
        signable,
      })
    ).toEqual({
      status: 'blocked',
      reasons: ['requester-not-connected', 'network-mismatch', 'sender-mismatch'],
    });
  });

  test('keeps each block reason once', () => {
    expect(
      resolveApprovalState({
        blockReasons: ['enough-signatures', 'signature-outside-vault', 'enough-signatures'],
        warningReasons: [],
        noteReasons: [],
        signable,
      })
    ).toEqual({ status: 'blocked', reasons: ['signature-outside-vault', 'enough-signatures'] });
  });
});

describe('approvalReasonTargets', () => {
  test('points both unrestricted staking warnings at the same place', () => {
    expect(approvalReasonTargets['unrestricted-post-condition-mode']).toEqual(
      approvalReasonTargets['unprotected-staking']
    );
  });

  test('points the fee warning at the fee', () => {
    expect(approvalReasonTargets['high-fee']).toEqual('fee');
  });
});
