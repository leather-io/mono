import type { InputFacts } from './psbt-approval-input-facts';
import type {
  PsbtApprovalBinding,
  PsbtApprovalFacts,
  PsbtApprovalOutflow,
  PsbtApprovalOutputReading,
  PsbtApprovalTotal,
  PsbtApprovalTotals,
} from './psbt-approval-reading.types';
import { commitsToAllOutputs, commitsToSameIndexOutput } from './psbt-approval-sighash';
import { estimateFeeRate } from './psbt-approval-size';

function toTotal(sats: bigint | null): PsbtApprovalTotal {
  return sats === null ? { status: 'unknown' } : { status: 'known', sats };
}

interface TotalsArgs {
  reading: PsbtApprovalFacts;
  facts: InputFacts[];
  binding: PsbtApprovalBinding;
}

interface TotalsResult {
  totals: PsbtApprovalTotals;
  isAccountUnknown: boolean;
  hasSharedPlan: boolean;
  signedFee: bigint | null;
}

function toOutflow(spend: bigint | null, returned: bigint | null): PsbtApprovalOutflow {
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

function getSignedSpend(facts: InputFacts[], { planned }: PsbtApprovalBinding) {
  const signed = planned.flatMap(input => facts[input.index] ?? []);
  const isAccountPlan = signed.length > 0 && signed.every(fact => fact.owner === 'account');
  return isAccountPlan ? sumTotals(signed) : null;
}

function getGuaranteedReturn({ outputs }: PsbtApprovalFacts, { planned }: PsbtApprovalBinding) {
  if (planned.length === 0) return null;
  const bindsAllOutputs = planned.some(input => commitsToAllOutputs(input.sighash));
  const sameIndexOutputs = new Set(
    planned.filter(input => commitsToSameIndexOutput(input.sighash)).map(input => input.index)
  );
  return outputs
    .filter((_, index) => bindsAllOutputs || sameIndexOutputs.has(index))
    .filter(isAccountOutput)
    .reduce((total, output) => total + output.amount, 0n);
}

export function getTotals({ reading, facts, binding }: TotalsArgs): TotalsResult {
  const isOwnershipUnknown = facts.some(fact => fact.owner === 'unknown');
  const hasSharedPlan = binding.planned.some(input => facts[input.index]?.owner === 'shared');
  const hasSharedInput = facts.some(fact => fact.owner === 'shared');
  const spend =
    binding.bindsInputSet && !isOwnershipUnknown && !hasSharedInput
      ? sumTotals(facts.filter(fact => fact.owner === 'account'))
      : null;
  const returned = binding.bindsAllOutputs
    ? reading.outputs.filter(isAccountOutput).reduce((total, output) => total + output.amount, 0n)
    : null;
  const inputTotal = sumTotals(facts);
  const outputTotal = reading.outputs.reduce((total, output) => total + output.amount, 0n);
  const bindsInputsAndOutputs = binding.bindsInputSet && binding.bindsAllOutputs;
  const fee = bindsInputsAndOutputs && inputTotal !== null ? inputTotal - outputTotal : null;
  return {
    isAccountUnknown: isOwnershipUnknown || hasSharedInput,
    signedFee: fee,
    hasSharedPlan,
    totals: {
      accountSpend: toTotal(spend),
      accountReturn: toTotal(returned),
      accountOutflow: toOutflow(spend, returned),
      signedSpend: toTotal(getSignedSpend(facts, binding)),
      guaranteedReturn: toTotal(getGuaranteedReturn(reading, binding)),
      fee: toTotal(fee !== null && fee >= 0n ? fee : null),
      feeRate: estimateFeeRate({ reading, planned: binding.planned, fee }),
    },
  };
}
