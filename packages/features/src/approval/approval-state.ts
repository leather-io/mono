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
  'sign-in-domain-mismatch': 3,
  'network-mismatch': 4,
  'chain-id-mismatch': 5,
  'account-mismatch': 6,
  'missing-payment-key': 7,
  'sender-mismatch': 8,
  'sender-kind-mismatch': 9,
  'recipient-network-mismatch': 10,
  'message-signing-transaction': 11,
  'invalid-message-domain': 12,
  'message-too-large': 13,
  'descriptor-signing-unsupported': 14,
  'duplicate-input': 15,
  'wallet-utxo-mismatch': 16,
  'invalid-previous-transaction': 17,
  'unproven-account-input': 18,
  'inconsistent-input-scripts': 19,
  'inconsistent-taproot-data': 20,
  'sighash-none': 21,
  'invalid-sighash': 22,
  'disallowed-sighash': 23,
  'outputs-exceed-inputs': 24,
  'self-transfer': 25,
  'insufficient-balance': 26,
  'invalid-vault-key': 27,
  'duplicate-vault-key': 28,
  'vault-threshold-out-of-range': 29,
  'vault-keys-mismatch': 30,
  'signer-not-in-vault': 31,
  'vault-already-saved': 32,
  'input-outside-vault': 33,
  'signature-outside-vault': 34,
  'signer-already-signed': 35,
  'signer-out-of-order': 36,
  'enough-signatures': 37,
  'sign-index-out-of-range': 38,
  'sign-index-not-owned': 39,
  'sign-index-finalized': 40,
  'nothing-to-sign': 41,
  'input-data-missing': 42,
  'ledger-unsupported-spend': 43,
  'broadcast-incomplete': 44,
};

const warningReasonRanks: Record<ApprovalWarningReason, number> = {
  'embedded-requester': 0,
  'hidden-message-characters': 1,
  'unrestricted-post-condition-mode': 2,
  'unprotected-staking': 3,
  'unbounded-sender-outflow': 4,
  'unspecified-pox-action': 5,
  'argument-network-mismatch': 6,
  'unreadable-payout-settings': 7,
  'unreadable-pox-address': 8,
  'sighash-single': 9,
  'sighash-anyone-can-pay': 10,
  'unverified-amount': 11,
  'shared-input-signature': 12,
  'high-fee': 13,
  'vault-repeated-key': 14,
  'vault-signer-unverified': 15,
  'taproot-script-path': 16,
  'taproot-script-tree': 17,
  'non-address-output': 18,
  'truncated-value': 19,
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
  'duplicate-vault-key': 'signer',
  'vault-threshold-out-of-range': 'signer',
  'vault-already-saved': 'signer',
  'input-outside-vault': 'inputs',
  'signature-outside-vault': 'signer',
  'signer-already-signed': 'signer',
  'signer-out-of-order': 'signer',
  'enough-signatures': 'signer',
  'invalid-requester-origin': 'requester',
  'requester-not-connected': 'requester',
  'flagged-requester': 'requester',
  'sign-in-domain-mismatch': 'requester',
  'missing-payment-key': 'signer',
  'invalid-message-domain': 'message',
  'message-too-large': 'message',
  'hidden-message-characters': 'message',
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
