import { hexToBytes } from '@stacks/common';

import { type PsbtApprovalWalletUtxo, maxMoneySats, maxSavedPolicies } from '@leather.io/bitcoin';
import { isEvenLengthHex } from '@leather.io/utils';

import { copyBitcoinAccountKeys } from './bitcoin-account-keys';
import type {
  BitcoinAccountKeys,
  BitcoinApprovalBlockReason,
  BitcoinApprovalWarningReason,
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
  BitcoinPsbtApprovalFailure,
  BitcoinPsbtSignable,
  BitcoinSavedPolicy,
  BitcoinWalletUtxo,
} from './bitcoin-psbt-approval.types';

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

interface BitcoinApprovalExtras {
  bitcoinNetwork: BitcoinPsbtApprovalContext['bitcoinNetwork'];
  accountKeys: BitcoinAccountKeys;
  accountExtendedKey: string | undefined;
  savedPolicies: BitcoinSavedPolicy[];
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

function toOutpointKey(txid: string, vout: number) {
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

export function parseWalletUtxos(utxos: BitcoinWalletUtxo[]): Checked<PsbtApprovalWalletUtxo[]> {
  if (utxos.length > maxWalletUtxos || !utxos.every(isValidWalletUtxo))
    return fail('invalid-wallet-utxos');
  const byOutpoint = new Map<string, PsbtApprovalWalletUtxo>();
  const isConsistent = utxos.every(utxo => {
    const txid = utxo.txid.toLowerCase();
    const value = { txid, vout: utxo.vout, sats: utxo.sats, scriptHex: utxo.script.toLowerCase() };
    const key = toOutpointKey(txid, utxo.vout);
    const existing = byOutpoint.get(key);
    byOutpoint.set(key, value);
    return !existing || (existing.sats === value.sats && existing.scriptHex === value.scriptHex);
  });
  return isConsistent ? pass([...byOutpoint.values()]) : fail('invalid-wallet-utxos');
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
  accountExtendedKey,
  savedPolicies,
  walletUtxos,
  previousTransactions,
  referenceFeeRate,
}: BitcoinPsbtApprovalContext): BitcoinApprovalExtras {
  return {
    bitcoinNetwork,
    accountKeys: copyBitcoinAccountKeys(accountKeys),
    accountExtendedKey,
    savedPolicies: (savedPolicies ?? [])
      .slice(0, maxSavedPolicies + 1)
      .map(({ address, descriptor }) => ({ address, descriptor })),
    walletUtxos: walletUtxos
      .slice(0, maxWalletUtxos + 1)
      .map(({ txid, vout, sats, script }) => ({ txid, vout, sats, script })),
    previousTransactions: [...(previousTransactions ?? [])],
    referenceFeeRate,
  };
}
