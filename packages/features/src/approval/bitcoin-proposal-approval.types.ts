import type { BitcoinNetworkModes } from '@leather.io/models';

import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from './approval.types';
import type {
  BitcoinApprovalFeeRate,
  BitcoinApprovalOutflow,
  BitcoinApprovalScript,
  BitcoinApprovalTotal,
  BitcoinPsbtApprovalFailure,
  BitcoinSavedPolicy,
} from './bitcoin-psbt-approval.types';

export type BitcoinProposalBlockReason =
  | ApprovalRequesterBlockReason
  | 'network-mismatch'
  | 'account-mismatch'
  | 'descriptor-signing-unsupported'
  | 'duplicate-input'
  | 'invalid-previous-transaction'
  | 'unproven-account-input'
  | 'inconsistent-input-scripts'
  | 'disallowed-sighash'
  | 'outputs-exceed-inputs'
  | 'vault-keys-mismatch'
  | 'signer-not-in-vault'
  | 'input-outside-vault'
  | 'signature-outside-vault';

export type BitcoinProposalWarningReason =
  | ApprovalRequesterWarningReason
  | 'high-fee'
  | 'non-address-output';

export interface BitcoinProposalApprovalContext extends ApprovalContextBase {
  bitcoinNetwork: BitcoinNetworkModes;
  accountExtendedKey: string;
  activePolicy: BitcoinSavedPolicy;
  previousTransactions?: string[];
  referenceFeeRate: number;
}

export interface BitcoinProposalBond {
  address: string;
  unlockHeight: number;
  hash: string;
  counterpartyKey: string;
  threshold: number;
  keyCount: number;
}

export type BitcoinProposalOutputOwner = 'bond' | 'policy' | 'other';

export interface BitcoinProposalOutput {
  index: number;
  script: BitcoinApprovalScript;
  amount: bigint;
  owner: BitcoinProposalOutputOwner;
}

export interface BitcoinProposalTotals {
  spend: BitcoinApprovalTotal;
  returned: bigint;
  outflow: BitcoinApprovalOutflow;
  fee: BitcoinApprovalTotal;
  feeRate: BitcoinApprovalFeeRate;
}

export interface BitcoinProposalSignable {
  policyAddress: string;
  psbtHex: string;
}

export interface BitcoinProposalApproval
  extends ApprovalBase<
    BitcoinProposalSignable,
    BitcoinProposalBlockReason,
    BitcoinProposalWarningReason
  > {
  bitcoinNetwork: BitcoinNetworkModes;
  policyAddress: string;
  bond: BitcoinProposalBond | null;
  outputs: BitcoinProposalOutput[];
  totals: BitcoinProposalTotals;
}

export type BitcoinProposalApprovalResult = ApprovalResult<
  BitcoinProposalApproval,
  BitcoinPsbtApprovalFailure
>;
