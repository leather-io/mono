import type {
  StacksApprovalAnchorMode,
  StacksApprovalFee,
  StacksApprovalPayload,
  StacksApprovalPostCondition,
  StacksApprovalTransactionNetwork,
  StacksApprovalTransfer,
  StacksExpectedSender,
  StacksPostConditionLevel,
  StacksSignable,
  StacksSignerMembership,
  StacksTransactionApprovalFailure,
  StacksTransactionCaution,
  StacksTransactionRefusal,
  StacksVaultSignatures,
} from '@leather.io/stacks';

import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from '../approval.types';

export type StacksApprovalBlockReason = StacksTransactionRefusal | ApprovalRequesterBlockReason;

export type StacksApprovalWarningReason =
  | StacksTransactionCaution
  | 'high-fee'
  | ApprovalRequesterWarningReason;

export interface StacksTransactionApprovalContext extends ApprovalContextBase {
  expectedSender: StacksExpectedSender;
  chainId: number;
}

export interface StacksTransactionApproval
  extends ApprovalBase<StacksSignable, StacksApprovalBlockReason, StacksApprovalWarningReason> {
  expectedSender: StacksExpectedSender;
  transactionNetwork: StacksApprovalTransactionNetwork;
  sender: string;
  signerMembership: StacksSignerMembership;
  vaultSignatures: StacksVaultSignatures | null;
  payload: StacksApprovalPayload;
  transfers: StacksApprovalTransfer[];
  postConditionMode: StacksPostConditionLevel;
  postConditions: StacksApprovalPostCondition[];
  fee: StacksApprovalFee;
  nonce: bigint;
  anchorMode: StacksApprovalAnchorMode;
}

export type StacksTransactionApprovalResult = ApprovalResult<
  StacksTransactionApproval,
  StacksTransactionApprovalFailure
>;
