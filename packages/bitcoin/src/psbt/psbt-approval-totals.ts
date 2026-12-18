import type { InputFacts } from './psbt-approval-input-facts';
import type { PsbtApprovalPolicyReading } from './psbt-approval-policy.types';
import type {
  PsbtApprovalBinding,
  PsbtApprovalFacts,
  PsbtApprovalOutflow,
  PsbtApprovalOutputReading,
  PsbtApprovalPlannedInput,
  PsbtApprovalPolicyTotals,
  PsbtApprovalSizedInput,
  PsbtApprovalTotal,
  PsbtApprovalTotals,
  PsbtApprovalWitnessBounds,
} from './psbt-approval-reading.types';
import { getEffectiveSighash } from './psbt-approval-sighash';
import { estimateFeeRate } from './psbt-approval-size';

export function toTotal(sats: bigint | null): PsbtApprovalTotal {
  return sats === null ? { status: 'unknown' } : { status: 'known', sats };
}

interface TotalsArgs {
  reading: PsbtApprovalFacts;
  facts: InputFacts[];
  binding: PsbtApprovalBinding;
  policy: PsbtApprovalPolicyReading | null;
}

interface TotalsResult {
  totals: PsbtApprovalTotals;
  policyTotals: PsbtApprovalPolicyTotals;
  isAccountUnknown: boolean;
  hasSharedPlan: boolean;
  signedFee: bigint | null;
}

export function toOutflow(spend: bigint | null, returned: bigint | null): PsbtApprovalOutflow {
  if (spend === null || returned === null) return { status: 'unknown' };
  const net = spend - returned;
  return net < 0n
    ? { status: 'known', direction: 'receives', sats: -net }
    : { status: 'known', direction: 'pays', sats: net };
}

function sumTotals(facts: InputFacts[]) {
  return facts.reduce<bigint | null>(
    (total, { amount }) =>
      total === null || amount.status !== 'known' ? null : total + amount.sats,
    0n
  );
}

function isAccountOutput(output: PsbtApprovalOutputReading) {
  return output.accountScript === 'native-segwit' || output.accountScript === 'taproot';
}

function sumOutputs(outputs: PsbtApprovalOutputReading[]) {
  return outputs.reduce((total, output) => total + output.amount, 0n);
}

function getSizedInputs(
  facts: InputFacts[],
  planned: PsbtApprovalPlannedInput[],
  policyWitnessBytes: PsbtApprovalWitnessBounds | null
): PsbtApprovalSizedInput[] {
  if (policyWitnessBytes === null) return planned;
  const plannedIndexes = new Set(planned.map(input => input.index));
  const otherPolicyInputs = facts.flatMap((fact, index): PsbtApprovalSizedInput[] =>
    fact.isPolicy && !plannedIndexes.has(index)
      ? [
          {
            index,
            reading: fact.reading,
            spend: { kind: 'policy', witnessBytes: policyWitnessBytes },
            sighash: getEffectiveSighash(fact.reading.sighashType, false),
          },
        ]
      : []
  );
  return [...planned, ...otherPolicyInputs];
}

export function getTotals({ reading, facts, binding, policy }: TotalsArgs): TotalsResult {
  const isOwnershipUnknown = facts.some(fact => fact.owner === 'unknown');
  const hasSharedPlan = binding.planned.some(input => facts[input.index]?.owner === 'shared');
  const hasSharedInput = facts.some(fact => fact.owner === 'shared');
  const isSpendKnown = binding.bindsInputSet && !isOwnershipUnknown && !hasSharedInput;
  const spend = isSpendKnown ? sumTotals(facts.filter(fact => fact.owner === 'account')) : null;
  const returned = binding.bindsAllOutputs
    ? sumOutputs(reading.outputs.filter(isAccountOutput))
    : null;
  const policySpend = isSpendKnown
    ? sumTotals(facts.filter(fact => fact.owner === 'policy'))
    : null;
  const policyScriptHex = policy?.scriptHex ?? null;
  const policyReturned = binding.bindsAllOutputs
    ? sumOutputs(reading.outputs.filter(output => output.scriptHex === policyScriptHex))
    : null;
  const inputTotal = sumTotals(facts);
  const outputTotal = reading.outputs.reduce((total, output) => total + output.amount, 0n);
  const bindsInputsAndOutputs = binding.bindsInputSet && binding.bindsAllOutputs;
  const fee = bindsInputsAndOutputs && inputTotal !== null ? inputTotal - outputTotal : null;
  return {
    isAccountUnknown: isOwnershipUnknown || hasSharedInput,
    signedFee: fee,
    hasSharedPlan,
    policyTotals: {
      spend: toTotal(policySpend),
      returned: toTotal(policyReturned),
      outflow: toOutflow(policySpend, policyReturned),
    },
    totals: {
      accountSpend: toTotal(spend),
      accountReturn: toTotal(returned),
      accountOutflow: toOutflow(spend, returned),
      fee: toTotal(fee !== null && fee >= 0n ? fee : null),
      feeRate: estimateFeeRate({
        reading,
        planned: getSizedInputs(facts, binding.planned, policy?.witnessBytes ?? null),
        fee,
      }),
    },
  };
}
