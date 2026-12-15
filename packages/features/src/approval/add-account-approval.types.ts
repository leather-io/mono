import type { BitcoinNetworkModes } from '@leather.io/models';
import type { StacksPolicySigner } from '@leather.io/stacks';

import type { ApprovalText } from './approval-text';
import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequestFailure,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from './approval.types';

export type AddAccountMode = 'add' | 'verify';

export type AddAccountBlockReason =
  | ApprovalRequesterBlockReason
  | 'network-mismatch'
  | 'account-mismatch'
  | 'descriptor-signing-unsupported'
  | 'invalid-vault-key'
  | 'duplicate-vault-key'
  | 'vault-threshold-out-of-range'
  | 'signer-not-in-vault';

export type AddAccountWarningReason =
  | ApprovalRequesterWarningReason
  | 'hidden-message-characters'
  | 'vault-name-changes';

export interface AddAccountSavedPolicy {
  id: string;
  name: string;
}

interface AddAccountContextBase extends ApprovalContextBase {
  canAddAccounts: boolean;
  parentAccountId: string;
  savedPolicies: AddAccountSavedPolicy[];
}

export interface BitcoinAddAccountContext extends AddAccountContextBase {
  bitcoinNetwork: BitcoinNetworkModes;
  accountExtendedKey: string;
}

export interface StacksAddAccountContext extends AddAccountContextBase {
  publicKey: string;
}

export type AddAccountSigner = StacksPolicySigner;

interface PolicyRecordBase {
  id: string;
  parentAccountId: string;
  networkId: string;
  address: string;
  role: 'signer';
}

export interface BitcoinPolicyRecord extends PolicyRecordBase {
  chain: 'bitcoin';
  descriptor: string;
}

export interface StacksPolicyRecord extends PolicyRecordBase {
  chain: 'stacks';
  publicKeys: string[];
  threshold: number;
}

interface BitcoinPolicyResponse {
  address: string;
  descriptor: string;
  role: 'signer';
}

interface StacksPolicyResponse {
  address: string;
  publicKeys: string[];
  threshold: number;
  role: 'signer';
}

type AddAccountSignable<TRecord, TResponse> =
  | {
      mode: 'add';
      policy: TRecord;
      name: string;
      response: TResponse & { added: true; accountId: string; name: string };
    }
  | { mode: 'verify'; response: TResponse & { added: false } };

export type BitcoinAddAccountSignable = AddAccountSignable<
  BitcoinPolicyRecord,
  BitcoinPolicyResponse
>;

export type StacksAddAccountSignable = AddAccountSignable<StacksPolicyRecord, StacksPolicyResponse>;

interface AddAccountApproval<TSignable>
  extends ApprovalBase<TSignable, AddAccountBlockReason, AddAccountWarningReason> {
  mode: AddAccountMode;
  name: string;
  saved: { name: ApprovalText } | null;
  address: string | null;
  kind: 'multisig';
  threshold: number | null;
  signers: AddAccountSigner[];
}

export interface BitcoinAddAccountApproval extends AddAccountApproval<BitcoinAddAccountSignable> {
  bitcoinNetwork: BitcoinNetworkModes;
}

export type StacksAddAccountApproval = AddAccountApproval<StacksAddAccountSignable>;

export type AddAccountApprovalFailure = ApprovalRequestFailure | 'invalid-saved-policy';

export type BitcoinAddAccountApprovalResult = ApprovalResult<
  BitcoinAddAccountApproval,
  AddAccountApprovalFailure
>;

export type StacksAddAccountApprovalResult = ApprovalResult<
  StacksAddAccountApproval,
  AddAccountApprovalFailure
>;
