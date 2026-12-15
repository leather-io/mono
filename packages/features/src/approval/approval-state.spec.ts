import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { approvalReasonTargets, resolveApprovalState } from './approval-state';
import type { ApprovalBlockReason, ApprovalWarningReason } from './approval.types';

const signable = { serializedTransaction: '00', txid: 'ab' };

describe(resolveApprovalState.name, () => {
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
  const everyBlockReason: ApprovalBlockReason[] = [
    'sender-mismatch',
    'sender-kind-mismatch',
    'network-mismatch',
    'chain-id-mismatch',
    'recipient-network-mismatch',
    'self-transfer',
    'invalid-vault-key',
    'vault-keys-mismatch',
    'signer-not-in-vault',
    'signature-outside-vault',
    'signer-already-signed',
    'signer-out-of-order',
    'enough-signatures',
    'invalid-requester-origin',
    'requester-not-connected',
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
    blockReasons: fc.array(fc.constantFrom(...everyBlockReason), { maxLength: 20, size: 'max' }),
    everyReason: fc.shuffledSubarray(everyBlockReason, { minLength: everyBlockReason.length }),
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
        expect(state.reasons).toEqual(full.reasons.filter(reason => blockReasons.includes(reason)));
        expect(full.reasons).toHaveLength(everyBlockReason.length);
        expect('signable' in state).toBe(false);
      })
    );
  });

  test('keeps the signable and every warning when nothing blocks', () => {
    fc.assert(
      fc.property(cases, ({ warningReasons }) => {
        expect(resolve([], warningReasons)).toEqual(
          warningReasons.length > 0
            ? { status: 'warned', reasons: warningReasons, notes: [], signable }
            : { status: 'ready', notes: [], signable }
        );
      })
    );
  });
});
