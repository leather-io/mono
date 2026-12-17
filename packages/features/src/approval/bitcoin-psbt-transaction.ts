import type { PsbtApprovalInputReading, PsbtApprovalReading } from '@leather.io/bitcoin';

import type {
  BitcoinApprovalLockTime,
  BitcoinApprovalReplacementSignal,
  BitcoinApprovalTransaction,
} from './bitcoin-psbt-approval.types';
import type { InputFacts } from './bitcoin-psbt-inputs';
import type { Binding } from './bitcoin-psbt-plan';

const finalSequence = 0xffffffff;
const replaceableSequenceLimit = 0xfffffffe;
const lockTimeThreshold = 500_000_000;

function getLockTime(reading: PsbtApprovalReading, binding: Binding): BitcoinApprovalLockTime {
  const isDisabled = reading.inputs.every(input => input.sequence === finalSequence);
  if (reading.lockTime === 0 || (isDisabled && binding.bindsSequences)) return { kind: 'none' };
  if (reading.lockTime < lockTimeThreshold)
    return { kind: 'block-height', height: reading.lockTime };
  return { kind: 'timestamp', seconds: reading.lockTime };
}

function signalsReplacement(input: PsbtApprovalInputReading) {
  return input.sequence < replaceableSequenceLimit;
}

function getReplacementSignal(
  reading: PsbtApprovalReading,
  binding: Binding
): BitcoinApprovalReplacementSignal {
  if (binding.planned.some(input => signalsReplacement(input.reading)))
    return 'signals-replacement';
  if (!binding.bindsSequences) return 'unknown';
  return reading.inputs.some(signalsReplacement) ? 'signals-replacement' : 'no-replacement-signal';
}

export function getTransaction(
  reading: PsbtApprovalReading,
  binding: Binding,
  facts: InputFacts[]
): BitcoinApprovalTransaction {
  const bindsWholeTransaction =
    binding.bindsInputSet && binding.bindsAllOutputs && binding.bindsSequences;
  const areScriptsProven = facts.every(fact => fact.isScriptFinal);
  return {
    version: reading.version >>> 0,
    lockTime: getLockTime(reading, binding),
    replacementSignal: getReplacementSignal(reading, binding),
    transactionId: bindsWholeTransaction && areScriptsProven ? reading.transactionId : null,
  };
}
