import type { BitcoinNetworkModes } from '@leather.io/models';

export type PsbtApprovalAddressType = 'p2pkh' | 'p2sh' | 'p2wpkh' | 'p2wsh' | 'p2tr';

export type PsbtApprovalDestination =
  | { kind: 'address'; type: PsbtApprovalAddressType; address: string }
  | { kind: 'op-return'; dataHex: string }
  | { kind: 'unknown' };

export type PsbtApprovalAccountScript = 'native-segwit' | 'nested-segwit' | 'taproot';

export type PsbtApprovalLeafControl = 'sole' | 'joint';

export interface PsbtApprovalLeaf {
  scriptHex: string;
  leafVersion: number;
  leafHash: string;
  control: PsbtApprovalLeafControl;
  scriptBytes: number;
  controlBlockBytes: number;
}

export type PsbtApprovalTaprootKeyPath = 'standard' | 'tweaked' | 'none';

export type PsbtApprovalAccountMatch =
  | { kind: 'none' }
  | { kind: 'native-segwit' }
  | {
      kind: 'taproot';
      keyPath: PsbtApprovalTaprootKeyPath;
      hasInternalKey: boolean;
      leaves: PsbtApprovalLeaf[];
    }
  | { kind: 'inconsistent' };

export interface PsbtApprovalPrevout {
  scriptHex: string;
  destination: PsbtApprovalDestination;
  accountScript: PsbtApprovalAccountScript | null;
  amount: bigint;
  source: 'previous-transaction' | 'witness-utxo';
  matchesOutpoint: boolean;
}

export type PsbtApprovalInputStatus = 'unsigned' | 'signed' | 'finalized';

export interface PsbtApprovalInputReading {
  txid: string;
  vout: number;
  sequence: number;
  prevout: PsbtApprovalPrevout | null;
  sighashType: number | null;
  hasConsistentScripts: boolean;
  status: PsbtApprovalInputStatus;
  hasUtxoData: boolean;
  accountMatch: PsbtApprovalAccountMatch;
}

export interface PsbtApprovalOutputReading {
  scriptHex: string;
  amount: bigint;
  destination: PsbtApprovalDestination;
  accountScript: PsbtApprovalAccountScript | null;
}

export interface PsbtApprovalAccountAddresses {
  nativeSegwit: string | null;
  taproot: string | null;
}

export interface PsbtApprovalReading {
  version: number;
  lockTime: number;
  transactionId: string | null;
  unsignedSize: number;
  accountAddresses: PsbtApprovalAccountAddresses;
  inputs: PsbtApprovalInputReading[];
  outputs: PsbtApprovalOutputReading[];
}

export interface PsbtApprovalAccountKeys {
  nativeSegwit: Uint8Array | null;
  taproot: Uint8Array | null;
}

export interface ReadPsbtForApprovalArgs {
  psbt: Uint8Array;
  network: BitcoinNetworkModes;
  accountKeys: PsbtApprovalAccountKeys;
  previousTransactions?: Uint8Array[];
}

export type PsbtApprovalReadingFailure =
  | 'undecodable-psbt'
  | 'psbt-too-large'
  | 'invalid-account-key'
  | 'psbt-too-complex'
  | 'conflicting-lock-time'
  | 'invalid-previous-transactions'
  | 'internal-error';

export type PsbtApprovalReadingResult =
  | { ok: true; reading: PsbtApprovalReading }
  | { ok: false; reason: PsbtApprovalReadingFailure };

export type PsbtApprovalSighashName =
  | 'default'
  | 'all'
  | 'none'
  | 'single'
  | 'all-anyone-can-pay'
  | 'none-anyone-can-pay'
  | 'single-anyone-can-pay';

export type PsbtApprovalSighashRefusal = 'invalid-sighash' | 'sighash-none' | 'disallowed-sighash';

export type PsbtApprovalSighashCaution = 'sighash-single' | 'sighash-anyone-can-pay';

export type PsbtApprovalFeeRate =
  | { status: 'bounded'; atLeastSatsPerVbyte: number; atMostSatsPerVbyte: number }
  | { status: 'unknown' };

export interface PsbtApprovalWitnessBounds {
  atLeast: number;
  atMost: number;
}

export type PsbtApprovalSizedSpend =
  | { kind: 'native-segwit' }
  | { kind: 'taproot'; keyPath: PsbtApprovalTaprootKeyPath }
  | { kind: 'policy'; witnessBytes: PsbtApprovalWitnessBounds };

export interface PsbtApprovalSizedInput {
  index: number;
  spend: PsbtApprovalSizedSpend;
  sighash: number;
  reading: PsbtApprovalInputReading;
}
