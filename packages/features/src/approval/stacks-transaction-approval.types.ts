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

import type {
  ApprovalNetwork,
  ApprovalRequester,
  ApprovalRequesterView,
  ApprovalSigningAccount,
  ApprovalState,
} from './approval.types';

export interface StacksTransactionApprovalContext {
  requester: ApprovalRequester;
  signingAccount: ApprovalSigningAccount;
  expectedSender: StacksExpectedSender;
  network: ApprovalNetwork;
  chainId: number;
}

export interface StacksTransactionApproval {
  requester: ApprovalRequesterView;
  signingAccount: ApprovalSigningAccount;
  expectedSender: StacksExpectedSender;
  network: ApprovalNetwork;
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
  state: ApprovalState<StacksSignable>;
}

export type StacksTransactionApprovalResult =
  | { ok: true; approval: StacksTransactionApproval }
  | { ok: false; reason: StacksTransactionApprovalFailure };
