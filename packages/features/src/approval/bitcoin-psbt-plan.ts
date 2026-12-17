import {
  type PsbtApprovalAccountMatch,
  type PsbtApprovalInputReading,
  commitsToAllOutputs,
  getEffectiveSighash,
  isAnyoneCanPay,
} from '@leather.io/bitcoin';

import type { BitcoinApprovalSpend } from './bitcoin-psbt-approval.types';
import { type SigningKeys, type WalletUtxos, toOutpointKey } from './bitcoin-psbt-context';
import { toBitcoinApprovalHex } from './bitcoin-psbt-display';

export function toSpend(match: PsbtApprovalAccountMatch): BitcoinApprovalSpend | null {
  if (match.kind === 'native-segwit') return { kind: 'native-segwit' };
  if (match.kind !== 'taproot') return null;
  return {
    kind: 'taproot',
    keyPath: match.keyPath,
    leaves: match.leaves.map(leaf => ({
      script: toBitcoinApprovalHex(leaf.scriptHex),
      leafVersion: leaf.leafVersion,
      leafHash: leaf.leafHash,
    })),
  };
}

export interface PlannedInput {
  index: number;
  reading: PsbtApprovalInputReading;
  spend: BitcoinApprovalSpend;
  publicKey: string;
  sighash: number;
  hasInternalKey: boolean;
}

export type UnsignableInput = 'out-of-range' | 'not-owned' | 'finalized' | 'data-missing';

export interface SigningPlan {
  planned: PlannedInput[];
  unsignable: UnsignableInput[];
}

function planInput(
  reading: PsbtApprovalInputReading,
  index: number,
  signingKeys: SigningKeys
): PlannedInput | null {
  const spend = toSpend(reading.accountMatch);
  const publicKey = spend && signingKeys[spend.kind];
  if (!spend || !publicKey || reading.status === 'finalized') return null;
  return {
    index,
    reading,
    spend,
    publicKey,
    sighash: getEffectiveSighash(reading.sighashType, spend.kind === 'taproot'),
    hasInternalKey: reading.accountMatch.kind === 'taproot' && reading.accountMatch.hasInternalKey,
  };
}

function isWalletCoinWithoutData(reading: PsbtApprovalInputReading, walletUtxos: WalletUtxos) {
  return reading.prevout === null && walletUtxos.has(toOutpointKey(reading.txid, reading.vout));
}

function getUnsignableReason(
  reading: PsbtApprovalInputReading | undefined,
  walletUtxos: WalletUtxos
): UnsignableInput | null {
  if (!reading) return 'out-of-range';
  if (reading.accountMatch.kind === 'inconsistent') return null;
  const isCoinWithoutData = isWalletCoinWithoutData(reading, walletUtxos);
  if (reading.accountMatch.kind === 'none' && !isCoinWithoutData) return 'not-owned';
  if (reading.status === 'finalized') return 'finalized';
  return isCoinWithoutData ? 'data-missing' : null;
}

export function getSigningPlan(
  inputs: PsbtApprovalInputReading[],
  signAtIndex: number[] | null,
  walletUtxos: WalletUtxos,
  signingKeys: SigningKeys
): SigningPlan {
  const indexes = signAtIndex ?? inputs.map((_, index) => index);
  const planned = indexes.flatMap(index => {
    const reading = inputs[index];
    return reading ? (planInput(reading, index, signingKeys) ?? []) : [];
  });
  const reasons = indexes.flatMap(index => getUnsignableReason(inputs[index], walletUtxos) ?? []);
  return {
    planned: [...planned].sort((left, right) => left.index - right.index),
    unsignable:
      signAtIndex === null ? reasons.filter(reason => reason === 'data-missing') : reasons,
  };
}

function bindsEveryInput(input: PlannedInput) {
  return input.spend.kind === 'taproot' && !isAnyoneCanPay(input.sighash);
}

export interface Binding {
  planned: PlannedInput[];
  allBindEveryInput: boolean;
  bindsInputSet: boolean;
  bindsAllOutputs: boolean;
  bindsSequences: boolean;
}

export function getBinding(planned: PlannedInput[]): Binding {
  const hasPlan = planned.length > 0;
  return {
    planned,
    allBindEveryInput: hasPlan && planned.every(bindsEveryInput),
    bindsInputSet: hasPlan && planned.every(input => !isAnyoneCanPay(input.sighash)),
    bindsAllOutputs: hasPlan && planned.every(input => commitsToAllOutputs(input.sighash)),
    bindsSequences:
      hasPlan &&
      planned.every(
        input =>
          !isAnyoneCanPay(input.sighash) &&
          (input.spend.kind === 'taproot' || commitsToAllOutputs(input.sighash))
      ),
  };
}
