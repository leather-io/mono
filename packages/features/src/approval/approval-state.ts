import type {
  ApprovalBlockReason,
  ApprovalNoteReason,
  ApprovalReason,
  ApprovalReasonTarget,
  ApprovalState,
  ApprovalWarningReason,
} from './approval.types';

const blockReasonRanks: Record<ApprovalBlockReason, number> = {
  'invalid-requester-origin': 0,
  'requester-not-connected': 1,
  'network-mismatch': 2,
  'chain-id-mismatch': 3,
  'account-mismatch': 4,
  'sender-mismatch': 5,
  'sender-kind-mismatch': 6,
  'recipient-network-mismatch': 7,
  'message-signing-transaction': 8,
  'descriptor-signing-unsupported': 9,
  'duplicate-input': 10,
  'wallet-utxo-mismatch': 11,
  'invalid-previous-transaction': 12,
  'unproven-account-input': 13,
  'inconsistent-input-scripts': 14,
  'inconsistent-taproot-data': 15,
  'sighash-none': 16,
  'invalid-sighash': 17,
  'disallowed-sighash': 18,
  'outputs-exceed-inputs': 19,
  'self-transfer': 20,
  'invalid-vault-key': 21,
  'vault-keys-mismatch': 22,
  'signer-not-in-vault': 23,
  'signature-outside-vault': 24,
  'signer-already-signed': 25,
  'signer-out-of-order': 26,
  'enough-signatures': 27,
  'sign-index-out-of-range': 28,
  'sign-index-not-owned': 29,
  'sign-index-finalized': 30,
  'nothing-to-sign': 31,
  'input-data-missing': 32,
  'ledger-unsupported-spend': 33,
  'broadcast-incomplete': 34,
};

export const approvalReasonTargets: Record<ApprovalReason, ApprovalReasonTarget> = {
  'embedded-requester': 'requester',
  'unrestricted-post-condition-mode': 'post-condition-mode',
  'unprotected-staking': 'post-condition-mode',
  'unbounded-sender-outflow': 'post-conditions',
  'unspecified-pox-action': 'post-conditions',
  'argument-network-mismatch': 'arguments',
  'unreadable-payout-settings': 'arguments',
  'unreadable-pox-address': 'arguments',
  'high-fee': 'fee',
  'vault-repeated-key': 'signer',
  'vault-signer-unverified': 'signer',
  'sender-mismatch': 'sender',
  'sender-kind-mismatch': 'sender',
  'network-mismatch': 'network',
  'chain-id-mismatch': 'network',
  'recipient-network-mismatch': 'recipient',
  'self-transfer': 'recipient',
  'invalid-vault-key': 'signer',
  'vault-keys-mismatch': 'signer',
  'signer-not-in-vault': 'signer',
  'signature-outside-vault': 'signer',
  'signer-already-signed': 'signer',
  'signer-out-of-order': 'signer',
  'enough-signatures': 'signer',
  'invalid-requester-origin': 'requester',
  'requester-not-connected': 'requester',
  'truncated-value': 'outputs',
  'sighash-single': 'signing',
  'sighash-anyone-can-pay': 'signing',
  'unverified-amount': 'inputs',
  'taproot-script-path': 'inputs',
  'shared-input-signature': 'inputs',
  'taproot-script-tree': 'inputs',
  'non-address-output': 'outputs',
  'runestone-output': 'outputs',
  'account-mismatch': 'sender',
  'message-signing-transaction': 'signing',
  'descriptor-signing-unsupported': 'signer',
  'duplicate-input': 'inputs',
  'wallet-utxo-mismatch': 'inputs',
  'invalid-previous-transaction': 'inputs',
  'unproven-account-input': 'inputs',
  'inconsistent-input-scripts': 'inputs',
  'inconsistent-taproot-data': 'inputs',
  'sighash-none': 'signing',
  'invalid-sighash': 'signing',
  'disallowed-sighash': 'signing',
  'outputs-exceed-inputs': 'outputs',
  'sign-index-out-of-range': 'signing',
  'sign-index-not-owned': 'signing',
  'sign-index-finalized': 'signing',
  'nothing-to-sign': 'signing',
  'input-data-missing': 'inputs',
  'ledger-unsupported-spend': 'signer',
  'broadcast-incomplete': 'signing',
};

interface ResolveApprovalStateArgs<TSignable> {
  blockReasons: ApprovalBlockReason[];
  warningReasons: ApprovalWarningReason[];
  noteReasons: ApprovalNoteReason[];
  signable: TSignable;
}

export function resolveApprovalState<TSignable>({
  blockReasons,
  warningReasons,
  noteReasons,
  signable,
}: ResolveApprovalStateArgs<TSignable>): ApprovalState<TSignable> {
  const orderedBlockReasons = [...new Set(blockReasons)].sort(
    (left, right) => blockReasonRanks[left] - blockReasonRanks[right]
  );
  if (orderedBlockReasons.length > 0) return { status: 'blocked', reasons: orderedBlockReasons };
  if (warningReasons.length > 0)
    return { status: 'warned', reasons: warningReasons, notes: noteReasons, signable };
  return { status: 'ready', notes: noteReasons, signable };
}
