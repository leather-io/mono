import type { BitcoinNetworkModes, NetworkModes } from '@leather.io/models';

import type {
  PsbtApprovalPolicyFailure,
  PsbtApprovalPolicyInput,
  PsbtApprovalPolicyKey,
  PsbtApprovalPolicyRefusal,
  PsbtApprovalPolicyScript,
  PsbtApprovalPolicyTrust,
  PsbtApprovalSavedPolicy,
} from './psbt-approval-policy.types';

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

export type PsbtApprovalSigningKey = 'native-segwit' | 'taproot';

export type PsbtApprovalAccountMatch =
  | { kind: 'none' }
  | { kind: 'native-segwit' }
  | {
      kind: 'taproot';
      keyPath: PsbtApprovalTaprootKeyPath;
      hasInternalKey: boolean;
      leaves: PsbtApprovalLeaf[];
      signingKey: PsbtApprovalSigningKey;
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

export interface PsbtApprovalFacts {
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

export interface ReadPsbtFactsArgs {
  psbt: Uint8Array;
  network: BitcoinNetworkModes;
  accountKeys: PsbtApprovalAccountKeys;
  previousTransactions?: Uint8Array[];
}

export type PsbtApprovalFactsFailure =
  | 'undecodable-psbt'
  | 'psbt-too-large'
  | 'invalid-account-key'
  | 'psbt-too-complex'
  | 'conflicting-lock-time'
  | 'invalid-previous-transactions'
  | 'internal-error';

export type PsbtApprovalFactsResult =
  | { ok: true; reading: PsbtApprovalFacts }
  | { ok: false; reason: PsbtApprovalFactsFailure };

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

export type PsbtApprovalSpend =
  | { kind: 'native-segwit' }
  | {
      kind: 'taproot';
      keyPath: PsbtApprovalTaprootKeyPath;
      leaves: PsbtApprovalLeaf[];
      signingKey: PsbtApprovalSigningKey;
    }
  | { kind: 'policy'; witnessBytes: PsbtApprovalWitnessBounds };

export interface PsbtApprovalSizedInput {
  index: number;
  reading: PsbtApprovalInputReading;
  spend: PsbtApprovalSpend;
  sighash: number;
}

export interface PsbtApprovalPlannedInput {
  index: number;
  reading: PsbtApprovalInputReading;
  spend: PsbtApprovalSpend;
  publicKey: string;
  sighash: number;
  hasInternalKey: boolean;
}

export interface PsbtApprovalBinding {
  planned: PsbtApprovalPlannedInput[];
  allBindEveryInput: boolean;
  bindsInputSet: boolean;
  bindsAllOutputs: boolean;
  bindsSequences: boolean;
}

export type PsbtApprovalInputOwner = 'account' | 'policy' | 'shared' | 'other' | 'unknown';

export type PsbtApprovalAmountSource =
  | 'previous-transaction'
  | 'wallet-utxo'
  | 'taproot-commitment';

export type PsbtApprovalInputAmount =
  | { status: 'known'; sats: bigint; source: PsbtApprovalAmountSource }
  | { status: 'unknown' };

export interface PsbtApprovalInputFacts {
  reading: PsbtApprovalInputReading;
  owner: PsbtApprovalInputOwner;
  amount: PsbtApprovalInputAmount;
  isScriptFinal: boolean;
  isPolicy: boolean;
}

export type PsbtApprovalTotal = { status: 'known'; sats: bigint } | { status: 'unknown' };

export type PsbtApprovalFlowDirection = 'pays' | 'receives';

export type PsbtApprovalOutflow =
  | { status: 'known'; direction: PsbtApprovalFlowDirection; sats: bigint }
  | { status: 'unknown' };

export interface PsbtApprovalTotals {
  accountSpend: PsbtApprovalTotal;
  accountReturn: PsbtApprovalTotal;
  accountOutflow: PsbtApprovalOutflow;
  fee: PsbtApprovalTotal;
  feeRate: PsbtApprovalFeeRate;
}

export interface PsbtApprovalSigningInput {
  index: number;
  key: PsbtApprovalSigningKey;
  publicKey: string;
  supplyInternalKey: boolean;
  sighashType: number;
  taprootKeyPath: boolean;
  leafHashes: string[];
}

export interface PsbtApprovalPolicySigningInput {
  index: number;
  publicKey: string;
  changeIndex: number;
  addressIndex: number;
  sighashType: number;
  witnessScript: string;
}

export interface PsbtApprovalPolicySignable {
  descriptor: string;
  ledgerDescriptor: string | null;
  inputsToSign: PsbtApprovalPolicySigningInput[];
}

export interface PsbtApprovalSignable {
  inputsToSign: PsbtApprovalSigningInput[];
  policy?: PsbtApprovalPolicySignable;
}

export type PsbtApprovalRefusal =
  | PsbtApprovalSighashRefusal
  | PsbtApprovalPolicyRefusal
  | 'account-mismatch'
  | 'message-signing-transaction'
  | 'duplicate-input'
  | 'wallet-utxo-mismatch'
  | 'invalid-previous-transaction'
  | 'unproven-account-input'
  | 'inconsistent-input-scripts'
  | 'inconsistent-taproot-data'
  | 'outputs-exceed-inputs'
  | 'signature-outside-vault'
  | 'signer-already-signed'
  | 'sign-index-out-of-range'
  | 'sign-index-not-owned'
  | 'sign-index-finalized'
  | 'nothing-to-sign'
  | 'input-data-missing'
  | 'ledger-unsupported-spend'
  | 'broadcast-incomplete';

export type PsbtApprovalCaution =
  | PsbtApprovalSighashCaution
  | 'unverified-amount'
  | 'shared-input-signature'
  | 'vault-signer-unverified'
  | 'taproot-script-path'
  | 'taproot-script-tree'
  | 'non-address-output';

export interface PsbtApprovalWalletUtxo {
  txid: string;
  vout: number;
  sats: bigint;
  scriptHex: string;
}

export interface PsbtApprovalReadingContext {
  signingAccount: { address: string; index: number; signer: 'software' | 'ledger' };
  network: { id: string; mode: NetworkModes };
  bitcoinNetwork: BitcoinNetworkModes;
  accountKeys: PsbtApprovalAccountKeys;
  accountExtendedKey?: string;
  savedPolicies?: PsbtApprovalSavedPolicy[];
  walletUtxos: PsbtApprovalWalletUtxo[];
  previousTransactions?: Uint8Array[];
  signAtIndex: number[] | null;
  allowedSighash: number[];
  broadcast: boolean;
  requestedDescriptor: string | null;
  requestedNetwork: string | null;
  requestedAccount: number | null;
}

export type PsbtApprovalPolicyCompletion = 'complete' | 'incomplete' | 'unknown';

export interface PsbtApprovalPolicyTotals {
  spend: PsbtApprovalTotal;
  returned: PsbtApprovalTotal;
  outflow: PsbtApprovalOutflow;
}

export interface PsbtApprovalPolicyUse {
  address: string;
  scriptHex: string;
  script: PsbtApprovalPolicyScript;
  trust: PsbtApprovalPolicyTrust;
  keys: PsbtApprovalPolicyKey[];
  accountPublicKey: string;
  inputs: PsbtApprovalPolicyInput[];
  targets: PsbtApprovalPolicyInput[];
  completion: PsbtApprovalPolicyCompletion;
  totals: PsbtApprovalPolicyTotals;
}

export interface PsbtApprovalReading extends PsbtApprovalFacts {
  inputFacts: PsbtApprovalInputFacts[];
  binding: PsbtApprovalBinding;
  totals: PsbtApprovalTotals;
  policy: PsbtApprovalPolicyUse | null;
  broadcast: boolean;
  refusals: PsbtApprovalRefusal[];
  cautions: PsbtApprovalCaution[];
  signable: PsbtApprovalSignable | null;
}

export type PsbtApprovalReadingFailure =
  | PsbtApprovalFactsFailure
  | PsbtApprovalPolicyFailure
  | 'empty-transaction'
  | 'invalid-amount'
  | 'missing-account-extended-key';

export type PsbtApprovalReadingResult =
  | { ok: true; reading: PsbtApprovalReading }
  | { ok: false; reason: PsbtApprovalReadingFailure };
