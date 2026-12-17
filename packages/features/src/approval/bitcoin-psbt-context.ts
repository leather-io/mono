import { bytesToHex, hexToBytes } from '@stacks/common';

import { type PsbtApprovalAccountKeys, toXOnlyAccountKey } from '@leather.io/bitcoin';
import { isEvenLengthHex } from '@leather.io/utils';

import type {
  BitcoinAccountKeys,
  BitcoinApprovalBlockReason,
  BitcoinApprovalWarningReason,
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
  BitcoinPsbtApprovalFailure,
  BitcoinPsbtSignable,
  BitcoinSigningKey,
  BitcoinWalletUtxo,
} from './bitcoin-psbt-approval.types';

export const maxMoneySats = 21_000_000n * 100_000_000n;
const transactionIdHex = /^[0-9a-f]{64}$/;
const maxWalletUtxos = 100_000;
export const maxSignIndexes = 10_000;

export type Checked<T> = { ok: true; value: T } | { ok: false; reason: BitcoinPsbtApprovalFailure };

export function fail<T>(reason: BitcoinPsbtApprovalFailure): Checked<T> {
  return { ok: false, reason };
}

export function pass<T>(value: T): Checked<T> {
  return { ok: true, value };
}

function parseAccountKey(key: string | undefined): Checked<Uint8Array | null> {
  if (key === undefined) return pass(null);
  if (!isEvenLengthHex(key)) return fail('invalid-account-key');
  return pass(hexToBytes(key.toLowerCase()));
}

export function parseAccountKeys(
  accountKeys: BitcoinAccountKeys
): Checked<PsbtApprovalAccountKeys> {
  const nativeSegwit = parseAccountKey(accountKeys.nativeSegwit);
  if (!nativeSegwit.ok) return nativeSegwit;
  const taproot = parseAccountKey(accountKeys.taproot);
  if (!taproot.ok) return taproot;
  return pass({ nativeSegwit: nativeSegwit.value, taproot: taproot.value });
}

export type SigningKeys = Record<BitcoinSigningKey, string | null>;

function toKeyHex(key: Uint8Array | null) {
  return key ? bytesToHex(key) : null;
}

export function toSigningKeys({ nativeSegwit, taproot }: PsbtApprovalAccountKeys): SigningKeys {
  return {
    'native-segwit': toKeyHex(nativeSegwit),
    taproot: toKeyHex(taproot && toXOnlyAccountKey(taproot)),
  };
}

interface BitcoinApprovalExtras {
  bitcoinNetwork: BitcoinPsbtApprovalContext['bitcoinNetwork'];
  accountKeys: BitcoinAccountKeys;
  walletUtxos: BitcoinWalletUtxo[];
  previousTransactions: string[];
  referenceFeeRate: number;
}

export interface BitcoinApprovalModel {
  context: BitcoinPsbtApprovalContext;
  extras: BitcoinApprovalExtras;
  signable: BitcoinPsbtSignable;
  approval: BitcoinPsbtApproval;
  failure: BitcoinPsbtApprovalFailure;
  blockReason: BitcoinApprovalBlockReason;
  warningReason: BitcoinApprovalWarningReason;
}

export interface WalletUtxo {
  sats: bigint;
  scriptHex: string;
}

export type WalletUtxos = Map<string, WalletUtxo>;

export function toOutpointKey(txid: string, vout: number) {
  return `${txid}:${vout}`;
}

function isValidWalletUtxo(utxo: BitcoinWalletUtxo) {
  return (
    transactionIdHex.test(utxo.txid.toLowerCase()) &&
    Number.isSafeInteger(utxo.vout) &&
    utxo.vout >= 0 &&
    utxo.sats >= 0n &&
    utxo.sats <= maxMoneySats &&
    isEvenLengthHex(utxo.script)
  );
}

export function parseWalletUtxos(utxos: BitcoinWalletUtxo[]): Checked<WalletUtxos> {
  if (utxos.length > maxWalletUtxos || !utxos.every(isValidWalletUtxo))
    return fail('invalid-wallet-utxos');
  const byOutpoint: WalletUtxos = new Map();
  const isConsistent = utxos.every(utxo => {
    const key = toOutpointKey(utxo.txid.toLowerCase(), utxo.vout);
    const value = { sats: utxo.sats, scriptHex: utxo.script.toLowerCase() };
    const existing = byOutpoint.get(key);
    byOutpoint.set(key, value);
    return !existing || (existing.sats === value.sats && existing.scriptHex === value.scriptHex);
  });
  return isConsistent ? pass(byOutpoint) : fail('invalid-wallet-utxos');
}

export function parsePreviousTransactions(transactions: string[]): Checked<Uint8Array[]> {
  if (!transactions.every(transaction => isEvenLengthHex(transaction)))
    return fail('invalid-previous-transactions');
  return pass(transactions.map(transaction => hexToBytes(transaction.toLowerCase())));
}

export function toReferenceFeeRate(value: number) {
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function copyBitcoinExtras({
  bitcoinNetwork,
  accountKeys,
  walletUtxos,
  previousTransactions,
  referenceFeeRate,
}: BitcoinPsbtApprovalContext): BitcoinApprovalExtras {
  const { nativeSegwit, taproot } = accountKeys;
  return {
    bitcoinNetwork,
    accountKeys: { nativeSegwit, taproot },
    walletUtxos: walletUtxos
      .slice(0, maxWalletUtxos + 1)
      .map(({ txid, vout, sats, script }) => ({ txid, vout, sats, script })),
    previousTransactions: [...(previousTransactions ?? [])],
    referenceFeeRate,
  };
}
