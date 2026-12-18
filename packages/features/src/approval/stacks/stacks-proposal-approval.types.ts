import type {
  StacksProposalNetworkId,
  StacksProposalPolicy,
  StacksTransactionApprovalFailure,
} from '@leather.io/stacks';

import type { ApprovalBase, ApprovalContextBase, ApprovalResult } from '../approval.types';
import type {
  StacksApprovalBlockReason,
  StacksApprovalWarningReason,
  StacksTransactionView,
} from './stacks-transaction-approval.types';

export type StacksProposalBlockReason = StacksApprovalBlockReason | 'account-mismatch';

export type StacksProposalWarningReason = StacksApprovalWarningReason;

export interface StacksProposalApprovalContext extends ApprovalContextBase {
  chainId: number;
  activePolicy: StacksProposalPolicy;
  publicKey: string;
  availableStxBalance?: bigint;
}

export interface StacksProposalSignable {
  network: StacksProposalNetworkId;
  multisigAddress: string;
  rawPayload: string;
  response: { transaction: string; status: 'proposed' };
}

export interface StacksProposalApproval
  extends ApprovalBase<
      StacksProposalSignable,
      StacksProposalBlockReason,
      StacksProposalWarningReason
    >,
    StacksTransactionView {
  policyAddress: string;
  threshold: number;
  availableStxBalance: bigint | null;
}

export type StacksProposalApprovalFailure =
  | StacksTransactionApprovalFailure
  | 'invalid-account-key';

export type StacksProposalApprovalResult = ApprovalResult<
  StacksProposalApproval,
  StacksProposalApprovalFailure
>;
