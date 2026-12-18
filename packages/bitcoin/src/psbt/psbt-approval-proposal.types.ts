import type { BitcoinNetworkModes, NetworkModes } from '@leather.io/models';

import type {
  PsbtApprovalPolicyRefusal,
  PsbtApprovalSavedPolicy,
} from './psbt-approval-policy.types';
import type {
  PsbtApprovalFeeRate,
  PsbtApprovalOutflow,
  PsbtApprovalOutputReading,
  PsbtApprovalReadingFailure,
  PsbtApprovalTotal,
} from './psbt-approval-reading.types';

export interface PsbtProposalReadingContext {
  signingAccount: { address: string; index: number };
  network: { id: string; mode: NetworkModes };
  bitcoinNetwork: BitcoinNetworkModes;
  accountExtendedKey: string;
  activePolicy: PsbtApprovalSavedPolicy;
  previousTransactions?: Uint8Array[];
  requestedDescriptor: string;
  requestedNetwork: string | null;
  requestedAccount: number | null;
}

export type PsbtProposalRefusal =
  | PsbtApprovalPolicyRefusal
  | 'account-mismatch'
  | 'duplicate-input'
  | 'invalid-previous-transaction'
  | 'unproven-account-input'
  | 'inconsistent-input-scripts'
  | 'disallowed-sighash'
  | 'outputs-exceed-inputs'
  | 'vault-keys-mismatch'
  | 'input-outside-vault'
  | 'signature-outside-vault';

export type PsbtProposalCaution = 'non-address-output';

export interface PsbtProposalBond {
  address: string;
  unlockHeight: number;
  hash: string;
  counterpartyKey: string;
  threshold: number;
  keyCount: number;
}

export type PsbtProposalOutputOwner = 'bond' | 'policy' | 'other';

export interface PsbtProposalOutput {
  reading: PsbtApprovalOutputReading;
  owner: PsbtProposalOutputOwner;
}

export interface PsbtProposalTotals {
  spend: PsbtApprovalTotal;
  returned: bigint;
  outflow: PsbtApprovalOutflow;
  fee: PsbtApprovalTotal;
  feeRate: PsbtApprovalFeeRate;
}

export interface PsbtProposalReading {
  bond: PsbtProposalBond | null;
  outputs: PsbtProposalOutput[];
  totals: PsbtProposalTotals;
  refusals: PsbtProposalRefusal[];
  cautions: PsbtProposalCaution[];
  signable: boolean;
}

export type PsbtProposalReadingResult =
  | { ok: true; reading: PsbtProposalReading }
  | { ok: false; reason: PsbtApprovalReadingFailure };
