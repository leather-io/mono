import {
  type PsbtApprovalAccountMatch,
  type PsbtApprovalInputReading,
  type PsbtApprovalReading,
  getSighashName,
} from '@leather.io/bitcoin';

import type {
  BitcoinApprovalInput,
  BitcoinApprovalPrevoutScript,
  BitcoinApprovalRelativeLock,
  BitcoinApprovalScript,
  BitcoinApprovalSpend,
} from './bitcoin-psbt-approval.types';
import { toBitcoinApprovalHex, toBitcoinApprovalScript } from './bitcoin-psbt-display';

const relativeLockMinVersion = 2;
const relativeLockDisableFlag = 0x80000000;
const relativeLockTimeFlag = 0x00400000;
const relativeLockValueMask = 0x0000ffff;
const relativeLockGranularitySeconds = 512;

function toSpend(match: PsbtApprovalAccountMatch): BitcoinApprovalSpend | null {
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

function toPrevoutScript(
  script: BitcoinApprovalScript,
  isScriptFinal: boolean
): BitcoinApprovalPrevoutScript {
  return isScriptFinal ? { status: 'proven', script } : { status: 'unproven', claimed: script };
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

export function toApprovalInputs(reading: PsbtApprovalReading) {
  const { binding, inputFacts } = reading;
  const plannedByIndex = new Map(binding.planned.map(input => [input.index, input]));
  return inputFacts.map((fact, index): BitcoinApprovalInput => {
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
            script: toPrevoutScript(
              toBitcoinApprovalScript(input.prevout.destination, input.prevout.scriptHex),
              fact.isScriptFinal
            ),
            amount: fact.amount,
          }
        : null,
      owner: fact.owner,
      spend: fact.isScriptFinal ? toSpend(input.accountMatch) : null,
      signing: plannedInput
        ? { status: 'will-sign', sighash: getSighashName(plannedInput.sighash) }
        : { status: 'will-not-sign' },
      psbtStatus: input.status,
    };
  });
}
