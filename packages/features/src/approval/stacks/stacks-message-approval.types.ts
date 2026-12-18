import type {
  StacksApprovalClarityValue,
  StacksStructuredMessageFailure,
} from '@leather.io/stacks';

import type { ApprovalText } from '../approval-text';
import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from '../approval.types';

export type StacksMessageBlockReason =
  | ApprovalRequesterBlockReason
  | 'sign-in-domain-mismatch'
  | 'network-mismatch'
  | 'chain-id-mismatch'
  | 'account-mismatch'
  | 'invalid-message-domain'
  | 'message-too-large';

export type StacksMessageWarningReason =
  | ApprovalRequesterWarningReason
  | 'hidden-message-characters';

export interface StacksMessageApprovalContext extends ApprovalContextBase {
  chainId: number;
  publicKey: string;
}

export interface StacksApprovalMessageDomain {
  value: StacksApprovalClarityValue;
  name: string | null;
  version: string | null;
  chainId: bigint | null;
}

export type StacksApprovalMessage =
  | { kind: 'plain'; text: ApprovalText }
  | { kind: 'structured'; value: StacksApprovalClarityValue; domain: StacksApprovalMessageDomain };

export type StacksMessageSignable =
  | { kind: 'plain'; message: string; messageHash: string; publicKey: string }
  | {
      kind: 'structured';
      message: string;
      domain: string;
      messageHash: string;
      publicKey: string;
    };

export interface StacksMessageApproval
  extends ApprovalBase<
    StacksMessageSignable,
    StacksMessageBlockReason,
    StacksMessageWarningReason
  > {
  publicKey: string;
  message: StacksApprovalMessage;
  messageHash: string | null;
}

export type StacksMessageApprovalFailure =
  | StacksStructuredMessageFailure
  | 'invalid-request'
  | 'invalid-account-key';

export type StacksMessageApprovalResult = ApprovalResult<
  StacksMessageApproval,
  StacksMessageApprovalFailure
>;
