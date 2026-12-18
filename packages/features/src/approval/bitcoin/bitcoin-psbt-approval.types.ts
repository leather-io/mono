import type {
  PsbtApprovalAccountAddresses,
  PsbtApprovalAddressType,
  PsbtApprovalCaution,
  PsbtApprovalInputAmount,
  PsbtApprovalInputOwner,
  PsbtApprovalInputStatus,
  PsbtApprovalReadingFailure,
  PsbtApprovalRefusal,
  PsbtApprovalSighashName,
  PsbtApprovalSigningInput,
  PsbtApprovalTaprootKeyPath,
  PsbtApprovalTotals,
} from '@leather.io/bitcoin';
import type { BitcoinNetworkModes } from '@leather.io/models';

import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from '../approval.types';

export type BitcoinApprovalBlockReason = ApprovalRequesterBlockReason | PsbtApprovalRefusal;

export type BitcoinApprovalWarningReason =
  | ApprovalRequesterWarningReason
  | PsbtApprovalCaution
  | 'high-fee'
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

export interface BitcoinPsbtApprovalContext extends ApprovalContextBase {
  bitcoinNetwork: BitcoinNetworkModes;
  accountKeys: BitcoinAccountKeys;
  walletUtxos: BitcoinWalletUtxo[];
  previousTransactions?: string[];
  referenceFeeRate: number;
}

export interface BitcoinApprovalHex {
  hex: string;
  truncated: boolean;
}

export interface BitcoinApprovalData {
  hex: string;
  text: string;
  truncated: boolean;
}

export type BitcoinApprovalScript =
  | { kind: 'address'; type: PsbtApprovalAddressType; address: string }
  | { kind: 'op-return'; data: BitcoinApprovalData }
  | { kind: 'unknown'; script: BitcoinApprovalHex };

export type BitcoinApprovalPrevoutScript =
  | { status: 'proven'; script: BitcoinApprovalScript }
  | { status: 'unproven'; claimed: BitcoinApprovalScript };

export interface BitcoinApprovalPrevout {
  script: BitcoinApprovalPrevoutScript;
  amount: PsbtApprovalInputAmount;
}

export interface BitcoinApprovalLeaf {
  script: BitcoinApprovalHex;
  leafVersion: number;
  leafHash: string;
}

export type BitcoinApprovalSpend =
  | { kind: 'native-segwit' }
  | { kind: 'taproot'; keyPath: PsbtApprovalTaprootKeyPath; leaves: BitcoinApprovalLeaf[] };

export type BitcoinApprovalInputSigning =
  | { status: 'will-sign'; sighash: PsbtApprovalSighashName | null }
  | { status: 'will-not-sign' };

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
  owner: PsbtApprovalInputOwner;
  spend: BitcoinApprovalSpend | null;
  signing: BitcoinApprovalInputSigning;
  psbtStatus: PsbtApprovalInputStatus;
}

export type BitcoinApprovalOutputCommitment = 'all-signatures' | 'some-signatures' | 'none';

export type BitcoinApprovalOutputOwner = 'account' | 'other';

export interface BitcoinApprovalOutput {
  index: number;
  script: BitcoinApprovalScript;
  amount: bigint;
  owner: BitcoinApprovalOutputOwner;
  commitment: BitcoinApprovalOutputCommitment;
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

export interface BitcoinPsbtSignable {
  psbtHex: string;
  inputsToSign: PsbtApprovalSigningInput[];
  broadcast: boolean;
}

export interface BitcoinPsbtApproval
  extends ApprovalBase<
    BitcoinPsbtSignable,
    BitcoinApprovalBlockReason,
    BitcoinApprovalWarningReason
  > {
  bitcoinNetwork: BitcoinNetworkModes;
  accountAddresses: PsbtApprovalAccountAddresses;
  transaction: BitcoinApprovalTransaction;
  inputs: BitcoinApprovalInput[];
  outputs: BitcoinApprovalOutput[];
  totals: PsbtApprovalTotals;
  broadcast: boolean;
}

export type BitcoinPsbtApprovalFailure =
  | PsbtApprovalReadingFailure
  | 'invalid-request'
  | 'invalid-wallet-utxos';

export type BitcoinPsbtApprovalResult = ApprovalResult<
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalFailure
>;
