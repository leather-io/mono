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
  'sender-mismatch': 4,
  'sender-kind-mismatch': 5,
  'recipient-network-mismatch': 6,
  'self-transfer': 7,
  'invalid-vault-key': 8,
  'vault-keys-mismatch': 9,
  'signer-not-in-vault': 10,
  'signature-outside-vault': 11,
  'signer-already-signed': 12,
  'signer-out-of-order': 13,
  'enough-signatures': 14,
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
