import {
  type PsbtApprovalBinding,
  type PsbtApprovalOutputReading,
  type PsbtApprovalReading,
  commitsToAllOutputs,
  commitsToSameIndexOutput,
} from '@leather.io/bitcoin';

import type {
  BitcoinApprovalOutput,
  BitcoinApprovalOutputCommitment,
} from './bitcoin-psbt-approval.types';
import { toBitcoinApprovalScript } from './bitcoin-psbt-display';

function getOutputCommitments(binding: PsbtApprovalBinding, outputCount: number) {
  const committingAll = binding.planned.filter(input => commitsToAllOutputs(input.sighash)).length;
  const singleIndexes = new Set(
    binding.planned
      .filter(input => commitsToSameIndexOutput(input.sighash))
      .map(input => input.index)
  );
  return Array.from({ length: outputCount }, (_, index): BitcoinApprovalOutputCommitment => {
    const committing = committingAll + (singleIndexes.has(index) ? 1 : 0);
    if (committing === 0) return 'none';
    return committing === binding.planned.length ? 'all-signatures' : 'some-signatures';
  });
}

function getOutputOwner(
  output: PsbtApprovalOutputReading,
  policyScriptHex: string | null
): BitcoinApprovalOutput['owner'] {
  if (output.scriptHex === policyScriptHex) return 'policy';
  return output.accountScript === 'native-segwit' || output.accountScript === 'taproot'
    ? 'account'
    : 'other';
}

export function toApprovalOutputs(reading: PsbtApprovalReading) {
  const policyScriptHex = reading.policy?.scriptHex ?? null;
  const commitments = getOutputCommitments(reading.binding, reading.outputs.length);
  return reading.outputs.map(
    (output, index): BitcoinApprovalOutput => ({
      index,
      script: toBitcoinApprovalScript(output.destination, output.scriptHex),
      amount: output.amount,
      owner: getOutputOwner(output, policyScriptHex),
      commitment: commitments[index] ?? 'none',
    })
  );
}
