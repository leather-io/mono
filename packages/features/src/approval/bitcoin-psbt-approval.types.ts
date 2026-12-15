import type {
  PsbtApprovalAccountAddresses,
  PsbtApprovalAddressType,
  PsbtApprovalFeeRate,
  PsbtApprovalInputStatus,
  PsbtApprovalPolicyFailure,
  PsbtApprovalPolicyKeyRole,
  PsbtApprovalPolicyScript,
  PsbtApprovalPolicyTrust,
  PsbtApprovalReadingFailure,
  PsbtApprovalSavedPolicy,
  PsbtApprovalSighashCaution,
  PsbtApprovalSighashName,
  PsbtApprovalSighashRefusal,
  PsbtApprovalTaprootKeyPath,
} from '@leather.io/bitcoin';
import type { BitcoinNetworkModes } from '@leather.io/models';

import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from './approval.types';

export type BitcoinApprovalBlockReason =
  | ApprovalRequesterBlockReason
  | PsbtApprovalSighashRefusal
  | 'network-mismatch'
  | 'account-mismatch'
  | 'message-signing-transaction'
  | 'descriptor-signing-unsupported'
  | 'duplicate-input'
  | 'wallet-utxo-mismatch'
  | 'invalid-previous-transaction'
  | 'unproven-account-input'
  | 'inconsistent-input-scripts'
  | 'inconsistent-taproot-data'
  | 'outputs-exceed-inputs'
  | 'signer-not-in-vault'
  | 'signature-outside-vault'
  | 'signer-already-signed'
  | 'sign-index-out-of-range'
  | 'sign-index-not-owned'
  | 'sign-index-finalized'
  | 'nothing-to-sign'
  | 'input-data-missing'
  | 'ledger-unsupported-spend'
  | 'broadcast-incomplete';

export type BitcoinApprovalWarningReason =
  | ApprovalRequesterWarningReason
  | PsbtApprovalSighashCaution
  | 'unverified-amount'
  | 'shared-input-signature'
  | 'high-fee'
  | 'vault-signer-unverified'
  | 'taproot-script-path'
  | 'taproot-script-tree'
  | 'non-address-output'
  | 'truncated-value';

export interface BitcoinAccountKeys {
  nativeSegwit?: string;
  taproot?: string;
}

export interface BitcoinWalletUtxo {
  txid: string;
  vout: number;
  sats: bigint;
  script: string;
}

export type BitcoinSavedPolicy = PsbtApprovalSavedPolicy;

export interface BitcoinPsbtApprovalContext extends ApprovalContextBase {
  bitcoinNetwork: BitcoinNetworkModes;
  accountKeys: BitcoinAccountKeys;
  accountExtendedKey?: string;
  savedPolicies?: BitcoinSavedPolicy[];
  walletUtxos: BitcoinWalletUtxo[];
  previousTransactions?: string[];
  referenceFeeRate: number;
}

export type BitcoinApprovalSighash = PsbtApprovalSighashName;

export interface BitcoinApprovalHex {
  hex: string;
  truncated: boolean;
}

export interface BitcoinApprovalData {
  hex: string;
  text: string;
  truncated: boolean;
}

export type BitcoinApprovalAddressType = PsbtApprovalAddressType;

export type BitcoinApprovalScript =
  | { kind: 'address'; type: BitcoinApprovalAddressType; address: string }
  | { kind: 'op-return'; data: BitcoinApprovalData }
  | { kind: 'unknown'; script: BitcoinApprovalHex };

export type BitcoinApprovalAmountSource =
  | 'previous-transaction'
  | 'wallet-utxo'
  | 'taproot-commitment';

export type BitcoinApprovalAmount =
  | { status: 'known'; sats: bigint; source: BitcoinApprovalAmountSource }
  | { status: 'unknown' };

export interface BitcoinApprovalPrevout {
  script: BitcoinApprovalScript;
  amount: BitcoinApprovalAmount;
}

export interface BitcoinApprovalLeaf {
  script: BitcoinApprovalHex;
  leafVersion: number;
  leafHash: string;
}

export type BitcoinApprovalTaprootKeyPath = PsbtApprovalTaprootKeyPath;

export type BitcoinApprovalSpend =
  | { kind: 'native-segwit' }
  | { kind: 'taproot'; keyPath: BitcoinApprovalTaprootKeyPath; leaves: BitcoinApprovalLeaf[] }
  | { kind: 'policy' };

export type BitcoinApprovalOwner = 'account' | 'policy' | 'shared' | 'other' | 'unknown';

export type BitcoinApprovalInputSigning =
  | { status: 'will-sign'; sighash: BitcoinApprovalSighash | null }
  | { status: 'will-not-sign' };

export type BitcoinApprovalInputStatus = PsbtApprovalInputStatus;

export type BitcoinApprovalRelativeLock =
  | { kind: 'none' }
  | { kind: 'blocks'; blocks: number }
  | { kind: 'time'; seconds: number }
  | { kind: 'unknown' };

export interface BitcoinApprovalInput {
  index: number;
  txid: string;
  vout: number;
  sequence: number;
  relativeLock: BitcoinApprovalRelativeLock;
  prevout: BitcoinApprovalPrevout | null;
  owner: BitcoinApprovalOwner;
  spend: BitcoinApprovalSpend | null;
  signing: BitcoinApprovalInputSigning;
  psbtStatus: BitcoinApprovalInputStatus;
}

export type BitcoinApprovalOutputCommitment = 'all-signatures' | 'some-signatures' | 'none';

export type BitcoinApprovalOutputOwner = 'account' | 'policy' | 'other';

export interface BitcoinApprovalOutput {
  index: number;
  script: BitcoinApprovalScript;
  amount: bigint;
  owner: BitcoinApprovalOutputOwner;
  commitment: BitcoinApprovalOutputCommitment;
}

export type BitcoinApprovalTotal = { status: 'known'; sats: bigint } | { status: 'unknown' };

export type BitcoinApprovalFeeRate = PsbtApprovalFeeRate;

export type BitcoinApprovalFlowDirection = 'pays' | 'receives';

export type BitcoinApprovalOutflow =
  | { status: 'known'; direction: BitcoinApprovalFlowDirection; sats: bigint }
  | { status: 'unknown' };

export interface BitcoinApprovalTotals {
  accountSpend: BitcoinApprovalTotal;
  accountReturn: BitcoinApprovalTotal;
  accountOutflow: BitcoinApprovalOutflow;
  fee: BitcoinApprovalTotal;
  feeRate: BitcoinApprovalFeeRate;
}

export type BitcoinApprovalLockTime =
  | { kind: 'none' }
  | { kind: 'block-height'; height: number }
  | { kind: 'timestamp'; seconds: number };

export type BitcoinApprovalReplacementSignal =
  | 'signals-replacement'
  | 'no-replacement-signal'
  | 'unknown';

export interface BitcoinApprovalTransaction {
  version: number;
  lockTime: BitcoinApprovalLockTime;
  replacementSignal: BitcoinApprovalReplacementSignal;
  transactionId: string | null;
}

export type BitcoinAccountAddresses = PsbtApprovalAccountAddresses;

export type BitcoinSigningKey = 'native-segwit' | 'taproot';

export interface BitcoinSigningInput {
  index: number;
  key: BitcoinSigningKey;
  publicKey: string;
  supplyInternalKey: boolean;
  sighashType: number;
  taprootKeyPath: boolean;
  leafHashes: string[];
}

export interface BitcoinPolicySigningInput {
  index: number;
  publicKey: string;
  changeIndex: number;
  addressIndex: number;
  sighashType: number;
  witnessScript: string;
}

export interface BitcoinPolicySignable {
  descriptor: string;
  ledgerDescriptor: string | null;
  inputsToSign: BitcoinPolicySigningInput[];
}

export interface BitcoinPsbtSignable {
  psbtHex: string;
  inputsToSign: BitcoinSigningInput[];
  broadcast: boolean;
  policy?: BitcoinPolicySignable;
}

export type BitcoinApprovalPolicyScript = PsbtApprovalPolicyScript;

export type BitcoinApprovalPolicyTrust = PsbtApprovalPolicyTrust;

export type BitcoinApprovalPolicySignerRole = PsbtApprovalPolicyKeyRole;

export interface BitcoinApprovalPolicySigner {
  publicKey: string;
  role: BitcoinApprovalPolicySignerRole;
  isAccount: boolean;
  hasSigned: boolean;
}

export type BitcoinApprovalPolicyCompletion = 'complete' | 'incomplete' | 'unknown';

export interface BitcoinApprovalPolicyTotals {
  spend: BitcoinApprovalTotal;
  returned: BitcoinApprovalTotal;
  outflow: BitcoinApprovalOutflow;
}

export interface BitcoinApprovalPolicy {
  address: string;
  script: BitcoinApprovalPolicyScript;
  trust: BitcoinApprovalPolicyTrust;
  signaturesPresent: number;
  signers: BitcoinApprovalPolicySigner[];
  completion: BitcoinApprovalPolicyCompletion;
  totals: BitcoinApprovalPolicyTotals;
  broadcastRequested: boolean;
}

export interface BitcoinPsbtApproval
  extends ApprovalBase<
    BitcoinPsbtSignable,
    BitcoinApprovalBlockReason,
    BitcoinApprovalWarningReason
  > {
  bitcoinNetwork: BitcoinNetworkModes;
  accountAddresses: BitcoinAccountAddresses;
  transaction: BitcoinApprovalTransaction;
  inputs: BitcoinApprovalInput[];
  outputs: BitcoinApprovalOutput[];
  totals: BitcoinApprovalTotals;
  policy: BitcoinApprovalPolicy | null;
  broadcast: boolean;
}

export type BitcoinPsbtApprovalFailure =
  | PsbtApprovalReadingFailure
  | PsbtApprovalPolicyFailure
  | 'invalid-request'
  | 'missing-account-extended-key'
  | 'empty-transaction'
  | 'invalid-amount'
  | 'invalid-wallet-utxos';

export type BitcoinPsbtApprovalResult = ApprovalResult<
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalFailure
>;
