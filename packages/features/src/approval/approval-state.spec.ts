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

  test('lists each warning reason once, in a fixed order, whatever order it is given', () => {
    const state = resolveApprovalState({
      blockReasons: [],
      warningReasons: [
        'truncated-value',
        'non-address-output',
        'taproot-script-tree',
        'taproot-script-path',
        'vault-signer-unverified',
        'vault-repeated-key',
        'high-fee',
        'shared-input-signature',
        'unverified-amount',
        'sighash-anyone-can-pay',
        'sighash-single',
        'unreadable-pox-address',
        'unreadable-payout-settings',
        'argument-network-mismatch',
        'unspecified-pox-action',
        'unbounded-sender-outflow',
        'unprotected-staking',
        'unrestricted-post-condition-mode',
        'embedded-requester',
        'high-fee',
      ],
      noteReasons: [],
      signable,
    });
    expect(state).toMatchObject({
      status: 'warned',
      reasons: [
        'embedded-requester',
        'unrestricted-post-condition-mode',
        'unprotected-staking',
        'unbounded-sender-outflow',
        'unspecified-pox-action',
        'argument-network-mismatch',
        'unreadable-payout-settings',
        'unreadable-pox-address',
        'sighash-single',
        'sighash-anyone-can-pay',
        'unverified-amount',
        'shared-input-signature',
        'high-fee',
        'vault-repeated-key',
        'vault-signer-unverified',
        'taproot-script-path',
        'taproot-script-tree',
        'non-address-output',
        'truncated-value',
      ],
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
  test('points the flagged requester at the requester and the short balance at the sender', () => {
    expect(approvalReasonTargets['flagged-requester']).toEqual('requester');
    expect(approvalReasonTargets['insufficient-balance']).toEqual('sender');
  });

  test('points both unrestricted staking warnings at the same place', () => {
    expect(approvalReasonTargets['unrestricted-post-condition-mode']).toEqual(
      approvalReasonTargets['unprotected-staking']
    );
  });

  test('points the fee warning at the fee', () => {
    expect(approvalReasonTargets['high-fee']).toEqual('fee');
  });
});
