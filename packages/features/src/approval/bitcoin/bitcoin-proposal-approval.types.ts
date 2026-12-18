import type {
  PsbtProposalBond,
  PsbtProposalCaution,
  PsbtProposalOutputOwner,
  PsbtProposalRefusal,
  PsbtProposalTotals,
} from '@leather.io/bitcoin';
import type { BitcoinNetworkModes } from '@leather.io/models';

import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from '../approval.types';
import type {
  BitcoinApprovalScript,
  BitcoinPsbtApprovalFailure,
  BitcoinSavedPolicy,
} from './bitcoin-psbt-approval.types';

export type BitcoinProposalBlockReason = ApprovalRequesterBlockReason | PsbtProposalRefusal;

export type BitcoinProposalWarningReason =
  | ApprovalRequesterWarningReason
  | PsbtProposalCaution
  | 'high-fee';

export interface BitcoinProposalApprovalContext extends ApprovalContextBase {
  bitcoinNetwork: BitcoinNetworkModes;
  accountExtendedKey: string;
  activePolicy: BitcoinSavedPolicy;
  previousTransactions?: string[];
  referenceFeeRate: number;
}

export interface BitcoinProposalOutput {
  index: number;
  script: BitcoinApprovalScript;
  amount: bigint;
  owner: PsbtProposalOutputOwner;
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
  bond: PsbtProposalBond | null;
  outputs: BitcoinProposalOutput[];
  totals: PsbtProposalTotals;
}

export type BitcoinProposalApprovalResult = ApprovalResult<
  BitcoinProposalApproval,
  BitcoinPsbtApprovalFailure
>;
