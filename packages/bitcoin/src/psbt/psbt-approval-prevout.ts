import { bytesToHex } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { type TransactionInput } from '@scure/btc-signer/psbt';
import { equalBytes } from '@scure/btc-signer/utils';

import { emptyBytes, toTransactionId, tryOrNull } from './psbt-approval-decode';
import type { PsbtApprovalPrevout } from './psbt-approval-reading.types';

const maxPreviousTransactions = 1_000;
const maxPreviousTransactionBytes = 4_000_000;
const maxPreviousTransactionsBytes = 8_000_000;

interface RawPrevout {
  script: Uint8Array;
  amount: bigint;
  source: PsbtApprovalPrevout['source'];
  matchesOutpoint: boolean;
}

interface PreviousOutput {
  script: Uint8Array;
  amount: bigint;
}

export type PreviousTransactions = Map<string, PreviousOutput[]>;

function hasAllowedSizes(transactions: Uint8Array[]) {
  if (transactions.length > maxPreviousTransactions) return false;
  const totalBytes = transactions.reduce((total, bytes) => total + bytes.length, 0);
  return (
    totalBytes <= maxPreviousTransactionsBytes &&
    transactions.every(bytes => bytes.length <= maxPreviousTransactionBytes)
  );
}

export function parsePreviousTransactions(transactions: Uint8Array[]): PreviousTransactions | null {
  if (!hasAllowedSizes(transactions)) return null;
  const byTransactionId: PreviousTransactions = new Map();
  const isValid = transactions.every(bytes => {
    const decoded = tryOrNull(() => btc.RawTx.decode(bytes));
    if (!decoded) return false;
    const stripped = tryOrNull(() =>
      btc.RawTx.encode({ ...decoded, segwitFlag: false, witnesses: undefined })
    );
    if (!stripped) return false;
    const outputs = decoded.outputs.flatMap(output => {
      const script: unknown = output.script;
      const amount: unknown = output.amount;
      return script instanceof Uint8Array && typeof amount === 'bigint' ? [{ script, amount }] : [];
    });
    if (outputs.length !== decoded.outputs.length) return false;
    byTransactionId.set(toTransactionId(stripped), outputs);
    return true;
  });
  return isValid ? byTransactionId : null;
}

function getSuppliedPrevout(
  input: TransactionInput,
  previousTransactions: PreviousTransactions
): RawPrevout | null {
  if (input.txid === undefined || input.index === undefined) return null;
  const outputs = previousTransactions.get(bytesToHex(input.txid));
  if (!outputs) return null;
  const output = outputs[input.index];
  const claimed = input.witnessUtxo;
  if (!output)
    return {
      script: claimed?.script ?? emptyBytes,
      amount: claimed?.amount ?? 0n,
      source: 'previous-transaction',
      matchesOutpoint: false,
    };
  const matchesClaim =
    !claimed || (equalBytes(claimed.script, output.script) && claimed.amount === output.amount);
  return {
    script: output.script,
    amount: output.amount,
    source: 'previous-transaction',
    matchesOutpoint: matchesClaim,
  };
}

export function getRawPrevout(
  input: TransactionInput,
  previousTransactions: PreviousTransactions
): RawPrevout | null {
  if (!input.nonWitnessUtxo) {
    const supplied = getSuppliedPrevout(input, previousTransactions);
    if (supplied) return supplied;
  }
  if (input.nonWitnessUtxo) {
    if (input.index === undefined) return null;
    const output = input.nonWitnessUtxo.outputs[input.index];
    if (!output) return null;
    const previousTransaction = btc.RawTx.encode({
      ...input.nonWitnessUtxo,
      segwitFlag: false,
      witnesses: undefined,
    });
    const matchesOutpoint =
      input.txid !== undefined && toTransactionId(previousTransaction) === bytesToHex(input.txid);
    const script: unknown = output.script;
    const amount: unknown = output.amount;
    if (!(script instanceof Uint8Array) || typeof amount !== 'bigint') return null;
    const claimed = input.witnessUtxo;
    const matchesClaim =
      !claimed || (equalBytes(claimed.script, script) && claimed.amount === amount);
    return {
      script,
      amount,
      source: 'previous-transaction',
      matchesOutpoint: matchesOutpoint && matchesClaim,
    };
  }
  if (input.witnessUtxo)
    return {
      script: input.witnessUtxo.script,
      amount: input.witnessUtxo.amount,
      source: 'witness-utxo',
      matchesOutpoint: true,
    };
  return null;
}
