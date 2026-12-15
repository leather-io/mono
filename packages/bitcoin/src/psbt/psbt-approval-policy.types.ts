import type { BitcoinNetworkModes } from '@leather.io/models';

import type { PsbtApprovalReading, PsbtApprovalWitnessBounds } from './psbt-approval-reading.types';

export interface PsbtApprovalSavedPolicy {
  address: string;
  descriptor: string;
}

export interface ReadPsbtPolicyForApprovalArgs {
  psbt: Uint8Array;
  reading: PsbtApprovalReading;
  descriptor: string;
  network: BitcoinNetworkModes;
  accountExtendedKey: string;
  savedPolicies: PsbtApprovalSavedPolicy[];
}

export type PsbtApprovalPolicyScript =
  | { kind: 'multisig'; threshold: number; keyCount: number }
  | {
      kind: 'bond';
      threshold: number;
      keyCount: number;
      unlockHeight: number;
      hash: string;
      counterpartyKey: string;
    }
  | { kind: 'miniscript' };

export type PsbtApprovalPolicyTrust =
  | { status: 'saved' }
  | { status: 'bond-of-saved'; savedPolicyAddress: string }
  | { status: 'unverified' };

export type PsbtApprovalPolicyKeyRole = 'signer' | 'counterparty';

export interface PsbtApprovalPolicyKey {
  publicKey: string;
  role: PsbtApprovalPolicyKeyRole;
}

export interface PsbtApprovalPolicyInput {
  index: number;
  hasOtherWitnessScript: boolean;
  validSigners: string[];
  otherSighashTypes: number[];
  hasAccountSignature: boolean;
  hasSignatureOutsidePolicy: boolean;
  canFinalizeNow: boolean | null;
  canFinalizeWithAccount: boolean | null;
}

export interface PsbtApprovalPolicyReading {
  address: string;
  scriptHex: string;
  witnessScriptHex: string;
  script: PsbtApprovalPolicyScript;
  trust: PsbtApprovalPolicyTrust;
  keys: PsbtApprovalPolicyKey[];
  accountKey: { publicKey: string; changeIndex: number; addressIndex: number };
  witnessBytes: PsbtApprovalWitnessBounds;
  inputs: PsbtApprovalPolicyInput[];
  resolveLedgerDescriptor(): string | null;
}

export type PsbtApprovalPolicyRefusal =
  | 'descriptor-signing-unsupported'
  | 'network-mismatch'
  | 'signer-not-in-vault';

export type PsbtApprovalPolicyFailure =
  | 'invalid-account-key'
  | 'invalid-saved-policy'
  | 'undecodable-psbt'
  | 'psbt-too-complex'
  | 'internal-error';

export type PsbtApprovalPolicyResult =
  | { status: 'read'; policy: PsbtApprovalPolicyReading }
  | { status: 'refused'; reason: PsbtApprovalPolicyRefusal }
  | { status: 'failed'; reason: PsbtApprovalPolicyFailure };

export interface ReadPolicyRegistrationForApprovalArgs {
  descriptor: string;
  network: BitcoinNetworkModes;
  accountExtendedKey: string;
}

export interface PsbtApprovalPolicyRegistration {
  address: string;
  threshold: number;
  publicKeys: string[];
  accountKey: string | null;
}

export type PsbtApprovalPolicyRegistrationResult =
  | { status: 'read'; accountAddress: string; policy: PsbtApprovalPolicyRegistration }
  | { status: 'refused'; accountAddress: string; reason: PsbtApprovalPolicyRefusal }
  | { status: 'failed'; reason: 'invalid-account-key' | 'internal-error' };
