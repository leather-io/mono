import {
  type PsbtApprovalFeeRate,
  type PsbtApprovalReading,
  estimateFeeRate,
} from '@leather.io/bitcoin';
import {
  DEFAULT_MAX_RAW_TX_FEE_RATE_SATS_PER_VBYTE,
  DEFAULT_TRANSACTION_MAXFEE_SATS,
  MAX_FEE_RATE_MULTIPLIER,
} from '@leather.io/constants';

import type {
  BitcoinApprovalOutflow,
  BitcoinApprovalOutput,
  BitcoinApprovalTotal,
  BitcoinApprovalTotals,
} from './bitcoin-psbt-approval.types';
import type { InputFacts } from './bitcoin-psbt-inputs';
import type { Binding } from './bitcoin-psbt-plan';

function toTotal(sats: bigint | null): BitcoinApprovalTotal {
  return sats === null ? { status: 'unknown' } : { status: 'known', sats };
}

interface TotalsArgs {
  reading: PsbtApprovalReading;
  facts: InputFacts[];
  outputs: BitcoinApprovalOutput[];
  binding: Binding;
  referenceFeeRate: number | null;
}

interface TotalsResult {
  totals: BitcoinApprovalTotals;
  isAccountUnknown: boolean;
  hasSharedPlan: boolean;
  isHighFee: boolean;
  signedFee: bigint | null;
}

function exceedsFeeLimits(
  fee: bigint | null,
  feeRate: PsbtApprovalFeeRate,
  referenceFeeRate: number | null
) {
  if (fee !== null && fee > BigInt(DEFAULT_TRANSACTION_MAXFEE_SATS)) return true;
  if (feeRate.status !== 'bounded') return false;
  if (feeRate.atMostSatsPerVbyte > DEFAULT_MAX_RAW_TX_FEE_RATE_SATS_PER_VBYTE) return true;
  return (
    referenceFeeRate !== null &&
    feeRate.atMostSatsPerVbyte > referenceFeeRate * MAX_FEE_RATE_MULTIPLIER
  );
}

function toOutflow(spend: bigint | null, returned: bigint | null): BitcoinApprovalOutflow {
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

export function getTotals({
  reading,
  facts,
  outputs,
  binding,
  referenceFeeRate,
}: TotalsArgs): TotalsResult {
  const isOwnershipUnknown = facts.some(fact => fact.owner === 'unknown');
  const hasSharedPlan = binding.planned.some(input => facts[input.index]?.owner === 'shared');
  const hasSharedInput = facts.some(fact => fact.owner === 'shared');
  const spend =
    binding.bindsInputSet && !isOwnershipUnknown && !hasSharedInput
      ? sumTotals(facts.filter(fact => fact.owner === 'account'))
      : null;
  const returned = binding.bindsAllOutputs
    ? outputs
        .filter(output => output.owner === 'account')
        .reduce((total, output) => total + output.amount, 0n)
    : null;
  const inputTotal = sumTotals(facts);
  const outputTotal = reading.outputs.reduce((total, output) => total + output.amount, 0n);
  const bindsInputsAndOutputs = binding.bindsInputSet && binding.bindsAllOutputs;
  const fee = bindsInputsAndOutputs && inputTotal !== null ? inputTotal - outputTotal : null;
  const feeRate = estimateFeeRate({ reading, planned: binding.planned, fee });
  const accountOutflow = toOutflow(spend, returned);
  const isReceiving = accountOutflow.status === 'known' && accountOutflow.direction === 'receives';
  return {
    isAccountUnknown: isOwnershipUnknown || hasSharedInput,
    signedFee: fee,
    hasSharedPlan,
    isHighFee: !isReceiving && exceedsFeeLimits(fee, feeRate, referenceFeeRate),
    totals: {
      accountSpend: toTotal(spend),
      accountReturn: toTotal(returned),
      accountOutflow,
      fee: toTotal(fee !== null && fee >= 0n ? fee : null),
      feeRate,
    },
  };
}
