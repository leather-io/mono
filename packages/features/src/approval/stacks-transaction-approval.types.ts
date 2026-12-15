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
  StacksVaultSignatures,
} from '@leather.io/stacks';

import type { ApprovalBase, ApprovalContextBase, ApprovalResult } from './approval.types';

export interface StacksTransactionApprovalContext extends ApprovalContextBase {
  expectedSender: StacksExpectedSender;
  chainId: number;
}

export interface StacksTransactionApproval extends ApprovalBase<StacksSignable> {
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
