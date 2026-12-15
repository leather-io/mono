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
  'flagged-requester': 1,
  'requester-not-connected': 2,
  'network-mismatch': 3,
  'chain-id-mismatch': 4,
  'account-mismatch': 5,
  'sender-mismatch': 6,
  'sender-kind-mismatch': 7,
  'recipient-network-mismatch': 8,
  'message-signing-transaction': 9,
  'descriptor-signing-unsupported': 10,
  'duplicate-input': 11,
  'wallet-utxo-mismatch': 12,
  'invalid-previous-transaction': 13,
  'unproven-account-input': 14,
  'inconsistent-input-scripts': 15,
  'inconsistent-taproot-data': 16,
  'sighash-none': 17,
  'invalid-sighash': 18,
  'disallowed-sighash': 19,
  'outputs-exceed-inputs': 20,
  'self-transfer': 21,
  'insufficient-balance': 22,
  'invalid-vault-key': 23,
  'vault-keys-mismatch': 24,
  'signer-not-in-vault': 25,
  'signature-outside-vault': 26,
  'signer-already-signed': 27,
  'signer-out-of-order': 28,
  'enough-signatures': 29,
  'sign-index-out-of-range': 30,
  'sign-index-not-owned': 31,
  'sign-index-finalized': 32,
  'nothing-to-sign': 33,
  'input-data-missing': 34,
  'ledger-unsupported-spend': 35,
  'broadcast-incomplete': 36,
};

const warningReasonRanks: Record<ApprovalWarningReason, number> = {
  'embedded-requester': 0,
  'unrestricted-post-condition-mode': 1,
  'unprotected-staking': 2,
  'unbounded-sender-outflow': 3,
  'unspecified-pox-action': 4,
  'argument-network-mismatch': 5,
  'unreadable-payout-settings': 6,
  'unreadable-pox-address': 7,
  'sighash-single': 8,
  'sighash-anyone-can-pay': 9,
  'unverified-amount': 10,
  'shared-input-signature': 11,
  'high-fee': 12,
  'vault-repeated-key': 13,
  'vault-signer-unverified': 14,
  'taproot-script-path': 15,
  'taproot-script-tree': 16,
  'non-address-output': 17,
  'truncated-value': 18,
};

function orderReasons<TReason extends string>(reasons: TReason[], ranks: Record<TReason, number>) {
  return [...new Set(reasons)].sort((left, right) => ranks[left] - ranks[right]);
}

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
  'flagged-requester': 'requester',
  'insufficient-balance': 'sender',
  'truncated-value': 'outputs',
  'sighash-single': 'signing',
  'sighash-anyone-can-pay': 'signing',
  'unverified-amount': 'inputs',
  'taproot-script-path': 'inputs',
  'shared-input-signature': 'inputs',
  'taproot-script-tree': 'inputs',
  'non-address-output': 'outputs',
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

interface ResolveApprovalStateArgs<
  TSignable,
  TBlockReason extends ApprovalBlockReason,
  TWarningReason extends ApprovalWarningReason,
> {
  blockReasons: TBlockReason[];
  warningReasons: TWarningReason[];
  noteReasons: ApprovalNoteReason[];
  signable: TSignable;
}

export function resolveApprovalState<
  TSignable,
  TBlockReason extends ApprovalBlockReason = ApprovalBlockReason,
  TWarningReason extends ApprovalWarningReason = ApprovalWarningReason,
>({
  blockReasons,
  warningReasons,
  noteReasons,
  signable,
}: ResolveApprovalStateArgs<TSignable, TBlockReason, TWarningReason>): ApprovalState<
  TSignable,
  TBlockReason,
  TWarningReason
> {
  const orderedBlockReasons = orderReasons(blockReasons, blockReasonRanks);
  if (orderedBlockReasons.length > 0) return { status: 'blocked', reasons: orderedBlockReasons };
  const orderedWarningReasons = orderReasons(warningReasons, warningReasonRanks);
  if (orderedWarningReasons.length > 0)
    return { status: 'warned', reasons: orderedWarningReasons, notes: noteReasons, signable };
  return { status: 'ready', notes: noteReasons, signable };
}
