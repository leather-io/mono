import type { BitcoinNetworkModes } from '@leather.io/models';

import type {
  ApprovalNetwork,
  ApprovalRequester,
  ApprovalRequesterView,
  ApprovalSigningAccount,
  ApprovalState,
} from './approval.types';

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

export interface BitcoinPsbtApprovalContext {
  requester: ApprovalRequester;
  signingAccount: ApprovalSigningAccount;
  network: ApprovalNetwork;
  bitcoinNetwork: BitcoinNetworkModes;
  accountKeys: BitcoinAccountKeys;
  walletUtxos?: BitcoinWalletUtxo[];
  previousTransactions?: string[];
  referenceFeeRate?: number;
}

export type BitcoinApprovalSighash =
  | 'default'
  | 'all'
  | 'none'
  | 'single'
  | 'all-anyone-can-pay'
  | 'none-anyone-can-pay'
  | 'single-anyone-can-pay';

export interface BitcoinApprovalHex {
  hex: string;
  truncated: boolean;
}

export interface BitcoinApprovalData {
  hex: string;
  text: string;
  truncated: boolean;
}

export type BitcoinApprovalAddressType = 'p2pkh' | 'p2sh' | 'p2wpkh' | 'p2wsh' | 'p2tr';

export type BitcoinApprovalScript =
  | { kind: 'address'; type: BitcoinApprovalAddressType; address: string }
  | { kind: 'op-return'; data: BitcoinApprovalData }
  | { kind: 'runestone'; data: BitcoinApprovalHex }
  | { kind: 'unknown'; script: BitcoinApprovalHex };

export type BitcoinApprovalAmountSource =
  | 'previous-transaction'
  | 'wallet-utxo'
  | 'taproot-commitment'
  | 'own-signature';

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

export type BitcoinApprovalTaprootKeyPath = 'standard' | 'tweaked' | 'none';

export type BitcoinApprovalSpend =
  | { kind: 'native-segwit' }
  | { kind: 'taproot'; keyPath: BitcoinApprovalTaprootKeyPath; leaves: BitcoinApprovalLeaf[] };

export type BitcoinApprovalOwner = 'account' | 'shared' | 'other' | 'unknown';

export type BitcoinApprovalInputSigning =
  | { status: 'will-sign'; sighash: BitcoinApprovalSighash }
  | { status: 'not-signed' };

export type BitcoinApprovalInputStatus = 'unsigned' | 'signed' | 'finalized';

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
  status: BitcoinApprovalInputStatus;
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

export type BitcoinApprovalTotal = { status: 'known'; sats: bigint } | { status: 'unknown' };

export type BitcoinApprovalFeeRate =
  | { status: 'bounded'; atLeastSatsPerVbyte: number; atMostSatsPerVbyte: number }
  | { status: 'unknown' };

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

export interface BitcoinAccountAddresses {
  nativeSegwit: string | null;
  taproot: string | null;
}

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

export interface BitcoinPsbtSignable {
  psbtHex: string;
  inputsToSign: BitcoinSigningInput[];
  broadcast: boolean;
}

export interface BitcoinPsbtApproval {
  requester: ApprovalRequesterView;
  signingAccount: ApprovalSigningAccount;
  network: ApprovalNetwork;
  bitcoinNetwork: BitcoinNetworkModes;
  accountAddresses: BitcoinAccountAddresses;
  transaction: BitcoinApprovalTransaction;
  inputs: BitcoinApprovalInput[];
  outputs: BitcoinApprovalOutput[];
  totals: BitcoinApprovalTotals;
  broadcast: boolean;
  state: ApprovalState<BitcoinPsbtSignable>;
}

export type BitcoinPsbtApprovalFailure =
  | 'invalid-request'
  | 'undecodable-psbt'
  | 'psbt-too-large'
  | 'psbt-too-complex'
  | 'empty-transaction'
  | 'invalid-amount'
  | 'invalid-account-key'
  | 'invalid-wallet-utxos'
  | 'invalid-previous-transactions'
  | 'conflicting-lock-time'
  | 'internal-error';

export type BitcoinPsbtApprovalResult =
  | { ok: true; approval: BitcoinPsbtApproval }
  | { ok: false; reason: BitcoinPsbtApprovalFailure };
