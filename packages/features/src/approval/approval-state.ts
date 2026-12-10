import type {
  ApprovalBlockReason,
  ApprovalNoteReason,
  ApprovalReason,
  ApprovalReasonTarget,
  ApprovalState,
  ApprovalWarningReason,
} from './approval.types';

const blockReasonRanks: Record<ApprovalBlockReason, number> = {
  'sender-mismatch': 0,
  'sender-kind-mismatch': 1,
  'network-mismatch': 2,
  'chain-id-mismatch': 3,
  'recipient-network-mismatch': 4,
  'self-transfer': 5,
  'invalid-vault-key': 6,
  'vault-keys-mismatch': 7,
  'signer-not-in-vault': 8,
  'signature-outside-vault': 9,
  'signer-already-signed': 10,
  'signer-out-of-order': 11,
  'enough-signatures': 12,
  'invalid-requester-origin': 13,
  'requester-not-connected': 14,
};

export const approvalReasonTargets: Record<ApprovalReason, ApprovalReasonTarget> = {
  'unrestricted-post-condition-mode': 'post-condition-mode',
  'unprotected-staking': 'post-condition-mode',
  'unbounded-sender-outflow': 'post-conditions',
  'unspecified-pox-action': 'post-conditions',
  'argument-network-mismatch': 'arguments',
  'high-fee': 'fee',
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
