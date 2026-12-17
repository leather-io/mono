import {
  type PsbtApprovalAccountMatch,
  type PsbtApprovalInputReading,
  type PsbtApprovalReading,
  getSighashName,
} from '@leather.io/bitcoin';

import type {
  BitcoinApprovalAmount,
  BitcoinApprovalInput,
  BitcoinApprovalOwner,
  BitcoinApprovalRelativeLock,
} from './bitcoin-psbt-approval.types';
import { type WalletUtxo, type WalletUtxos, toOutpointKey } from './bitcoin-psbt-context';
import { toBitcoinApprovalScript } from './bitcoin-psbt-display';
import { type Binding, toSpend } from './bitcoin-psbt-plan';

const relativeLockMinVersion = 2;
const relativeLockDisableFlag = 0x80000000;
const relativeLockTimeFlag = 0x00400000;
const relativeLockValueMask = 0x0000ffff;
const relativeLockGranularitySeconds = 512;

type WalletMatch = { kind: 'none' } | { kind: 'match'; utxo: WalletUtxo } | { kind: 'mismatch' };

function getWalletMatch(input: PsbtApprovalInputReading, walletUtxos: WalletUtxos): WalletMatch {
  const utxo = walletUtxos.get(toOutpointKey(input.txid, input.vout));
  if (!utxo) return { kind: 'none' };
  if (!input.prevout) return { kind: 'match', utxo };
  const isSame = input.prevout.scriptHex === utxo.scriptHex && input.prevout.amount === utxo.sats;
  return isSame ? { kind: 'match', utxo } : { kind: 'mismatch' };
}

function getTaprootOwner(match: PsbtApprovalAccountMatch): BitcoinApprovalOwner | null {
  if (match.kind !== 'taproot') return null;
  if (match.keyPath !== 'none') return 'account';
  return match.leaves.some(leaf => leaf.control === 'sole') ? 'account' : 'shared';
}

function getInputOwner(
  input: PsbtApprovalInputReading,
  walletMatch: WalletMatch,
  isScriptKnown: boolean
): BitcoinApprovalOwner {
  if (walletMatch.kind === 'match') return 'account';
  if (!isScriptKnown) return 'unknown';
  if (input.prevout?.accountScript) return 'account';
  return getTaprootOwner(input.accountMatch) ?? 'other';
}

export interface InputFacts {
  reading: PsbtApprovalInputReading;
  walletMatch: WalletMatch;
  owner: BitcoinApprovalOwner;
  amount: BitcoinApprovalAmount;
  isScriptFinal: boolean;
  isProven: boolean;
}

function isProvenByData(input: PsbtApprovalInputReading, walletMatch: WalletMatch) {
  const isProvenTransaction =
    input.prevout?.source === 'previous-transaction' && input.prevout.matchesOutpoint;
  return isProvenTransaction || walletMatch.kind === 'match';
}

function getAmount(
  input: PsbtApprovalInputReading,
  walletMatch: WalletMatch,
  binding: Binding
): BitcoinApprovalAmount {
  const { prevout } = input;
  if (walletMatch.kind === 'mismatch') return { status: 'unknown' };
  if (prevout && !prevout.matchesOutpoint) return { status: 'unknown' };
  if (prevout?.source === 'previous-transaction')
    return { status: 'known', sats: prevout.amount, source: 'previous-transaction' };
  if (walletMatch.kind === 'match')
    return { status: 'known', sats: walletMatch.utxo.sats, source: 'wallet-utxo' };
  if (!prevout) return { status: 'unknown' };
  if (binding.allBindEveryInput)
    return { status: 'known', sats: prevout.amount, source: 'taproot-commitment' };
  return { status: 'unknown' };
}

export function getInputFacts(
  reading: PsbtApprovalReading,
  binding: Binding,
  walletUtxos: WalletUtxos
): InputFacts[] {
  return reading.inputs.map(input => {
    const walletMatch = getWalletMatch(input, walletUtxos);
    const amount = getAmount(input, walletMatch, binding);
    const isProven = isProvenByData(input, walletMatch);
    const isCommittedByTaproot = input.prevout !== null && binding.allBindEveryInput;
    const isScriptFinal = isProven || isCommittedByTaproot;
    return {
      reading: input,
      walletMatch,
      owner: getInputOwner(input, walletMatch, isScriptFinal),
      amount,
      isScriptFinal,
      isProven,
    };
  });
}

function getRelativeLock(
  reading: PsbtApprovalReading,
  input: PsbtApprovalInputReading,
  isSequenceBound: boolean
): BitcoinApprovalRelativeLock {
  if (!isSequenceBound) return { kind: 'unknown' };
  const isDisabled = (input.sequence & relativeLockDisableFlag) !== 0;
  const value = input.sequence & relativeLockValueMask;
  if (reading.version >>> 0 < relativeLockMinVersion || isDisabled || value === 0)
    return { kind: 'none' };
  if ((input.sequence & relativeLockTimeFlag) !== 0)
    return { kind: 'time', seconds: value * relativeLockGranularitySeconds };
  return { kind: 'blocks', blocks: value };
}

export function toApprovalInputs(
  reading: PsbtApprovalReading,
  binding: Binding,
  facts: InputFacts[]
) {
  const plannedByIndex = new Map(binding.planned.map(input => [input.index, input]));
  return facts.map((fact, index): BitcoinApprovalInput => {
    const input = fact.reading;
    const plannedInput = plannedByIndex.get(index);
    return {
      index,
      txid: input.txid,
      vout: input.vout,
      sequence: input.sequence,
      relativeLock: getRelativeLock(
        reading,
        input,
        plannedInput !== undefined || binding.bindsSequences
      ),
      prevout: input.prevout
        ? {
            script: toBitcoinApprovalScript(input.prevout.destination, input.prevout.scriptHex),
            amount: fact.amount,
          }
        : null,
      owner: fact.owner,
      spend: toSpend(input.accountMatch),
      signing: plannedInput
        ? { status: 'will-sign', sighash: getSighashName(plannedInput.sighash) }
        : { status: 'will-not-sign' },
      psbtStatus: input.status,
    };
  });
}
