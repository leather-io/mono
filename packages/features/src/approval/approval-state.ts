import type { ApprovalBlockReason, ApprovalState, ApprovalWarningReason } from './approval.types';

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

interface ResolveApprovalStateArgs<TSignable> {
  blockReasons: ApprovalBlockReason[];
  warningReasons: ApprovalWarningReason[];
  signable: TSignable;
}

export function resolveApprovalState<TSignable>({
  blockReasons,
  warningReasons,
  signable,
}: ResolveApprovalStateArgs<TSignable>): ApprovalState<TSignable> {
  const orderedBlockReasons = [...new Set(blockReasons)].sort(
    (left, right) => blockReasonRanks[left] - blockReasonRanks[right]
  );
  if (orderedBlockReasons.length > 0) return { status: 'blocked', reasons: orderedBlockReasons };
  if (warningReasons.length > 0) return { status: 'warned', reasons: warningReasons, signable };
  return { status: 'ready', signable };
}
