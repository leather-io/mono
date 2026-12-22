import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { approvalReasonTargets, resolveApprovalState } from './approval-state';
import type { ApprovalBlockReason, ApprovalWarningReason } from './approval.types';

const signable = { serializedTransaction: '00', txid: 'ab' };

describe(resolveApprovalState.name, () => {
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

describe('properties of generated reasons', () => {
  const blockReasonsInOrder: ApprovalBlockReason[] = [
    'invalid-requester-origin',
    'requester-not-connected',
    'network-mismatch',
    'chain-id-mismatch',
    'account-mismatch',
    'sender-mismatch',
    'sender-kind-mismatch',
    'recipient-network-mismatch',
    'message-signing-transaction',
    'descriptor-signing-unsupported',
    'duplicate-input',
    'wallet-utxo-mismatch',
    'invalid-previous-transaction',
    'unproven-account-input',
    'inconsistent-input-scripts',
    'inconsistent-taproot-data',
    'sighash-none',
    'invalid-sighash',
    'disallowed-sighash',
    'outputs-exceed-inputs',
    'self-transfer',
    'invalid-vault-key',
    'vault-keys-mismatch',
    'signer-not-in-vault',
    'signature-outside-vault',
    'signer-already-signed',
    'signer-out-of-order',
    'enough-signatures',
    'sign-index-out-of-range',
    'sign-index-not-owned',
    'sign-index-finalized',
    'nothing-to-sign',
    'input-data-missing',
    'ledger-unsupported-spend',
    'broadcast-incomplete',
  ];
  const everyWarningReason: ApprovalWarningReason[] = [
    'embedded-requester',
    'unrestricted-post-condition-mode',
    'high-fee',
    'vault-signer-unverified',
  ];

  function resolve(blockReasons: ApprovalBlockReason[], warningReasons: ApprovalWarningReason[]) {
    return resolveApprovalState({ blockReasons, warningReasons, noteReasons: [], signable });
  }

  const cases = fc.record({
    blockReasons: fc.array(fc.constantFrom(...blockReasonsInOrder), { maxLength: 20, size: 'max' }),
    everyReason: fc.shuffledSubarray(blockReasonsInOrder, {
      minLength: blockReasonsInOrder.length,
    }),
    warningReasons: fc.shuffledSubarray(everyWarningReason),
  });

  test('blocks with each block reason once, in one order whatever order they came in', () => {
    fc.assert(
      fc.property(cases, ({ blockReasons, everyReason, warningReasons }) => {
        const state = resolve(blockReasons, warningReasons);
        const full = resolve(everyReason, []);
        if (state.status !== 'blocked' || full.status !== 'blocked') {
          expect(blockReasons).toEqual([]);
          return;
        }
        const reordered = everyReason.filter(reason => blockReasons.includes(reason));
        expect(state).toEqual(resolve(reordered, []));
        expect(full.reasons).toEqual(blockReasonsInOrder);
        expect(state.reasons).toEqual(
          blockReasonsInOrder.filter(reason => blockReasons.includes(reason))
        );
        expect('signable' in state).toBe(false);
      })
    );
  });

  test('keeps the signable and every warning when nothing blocks', () => {
    fc.assert(
      fc.property(cases, ({ warningReasons }) => {
        const reasons = everyWarningReason.filter(reason => warningReasons.includes(reason));
        expect(resolve([], warningReasons)).toEqual(
          warningReasons.length > 0
            ? { status: 'warned', reasons, notes: [], signable }
            : { status: 'ready', notes: [], signable }
        );
      })
    );
  });
});
