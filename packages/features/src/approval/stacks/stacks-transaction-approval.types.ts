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
  StacksVaultSigner,
} from '@leather.io/stacks';

import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from '../approval.types';

export type StacksApprovalBlockReason =
  | StacksTransactionRefusal
  | 'insufficient-balance'
  | ApprovalRequesterBlockReason;

export type StacksApprovalWarningReason =
  | StacksTransactionCaution
  | 'high-fee'
  | ApprovalRequesterWarningReason;

export interface StacksTransactionApprovalContext extends ApprovalContextBase {
  expectedSender: StacksExpectedSender;
  chainId: number;
  availableStxBalance?: bigint;
}

export interface StacksTransactionView {
  transactionNetwork: StacksApprovalTransactionNetwork;
  sender: string;
  signerMembership: StacksSignerMembership;
  vaultSignatures: StacksVaultSignatures | null;
  vaultSigners: StacksVaultSigner[] | null;
  payload: StacksApprovalPayload;
  transfers: StacksApprovalTransfer[];
  postConditionMode: StacksPostConditionLevel;
  postConditions: StacksApprovalPostCondition[];
  fee: StacksApprovalFee;
  nonce: bigint;
  anchorMode: StacksApprovalAnchorMode;
}

export interface StacksTransactionApproval
  extends ApprovalBase<StacksSignable, StacksApprovalBlockReason, StacksApprovalWarningReason>,
    StacksTransactionView {
  expectedSender: StacksExpectedSender;
  availableStxBalance: bigint | null;
}

export type StacksTransactionApprovalResult = ApprovalResult<
  StacksTransactionApproval,
  StacksTransactionApprovalFailure
>;
