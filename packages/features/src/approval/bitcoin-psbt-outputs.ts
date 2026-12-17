import {
  type PsbtApprovalReading,
  commitsToAllOutputs,
  commitsToSameIndexOutput,
} from '@leather.io/bitcoin';

import type {
  BitcoinApprovalOutput,
  BitcoinApprovalOutputCommitment,
} from './bitcoin-psbt-approval.types';
import { toBitcoinApprovalScript } from './bitcoin-psbt-display';
import type { Binding } from './bitcoin-psbt-plan';

function getOutputCommitments(binding: Binding, outputCount: number) {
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

export function toApprovalOutputs(reading: PsbtApprovalReading, binding: Binding) {
  const commitments = getOutputCommitments(binding, reading.outputs.length);
  return reading.outputs.map(
    (output, index): BitcoinApprovalOutput => ({
      index,
      script: toBitcoinApprovalScript(output.destination, output.scriptHex),
      amount: output.amount,
      owner:
        output.accountScript === 'native-segwit' || output.accountScript === 'taproot'
          ? 'account'
          : 'other',
      commitment: commitments[index] ?? 'none',
    })
  );
}
