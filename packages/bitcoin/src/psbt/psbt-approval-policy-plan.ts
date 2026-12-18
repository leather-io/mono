import {
  type SigningPlan,
  type UnsignableInput,
  isWalletCoinWithoutData,
} from './psbt-approval-plan';
import { readPsbtPolicyForApproval } from './psbt-approval-policy';
import type {
  PsbtApprovalPolicyInput,
  PsbtApprovalPolicyReading,
  PsbtApprovalPolicyRefusal,
} from './psbt-approval-policy.types';
import type {
  PsbtApprovalFacts,
  PsbtApprovalInputReading,
  PsbtApprovalPlannedInput,
  PsbtApprovalPolicyCompletion,
  PsbtApprovalPolicySignable,
  PsbtApprovalReadingContext,
  PsbtApprovalReadingFailure,
} from './psbt-approval-reading.types';
import { getEffectiveSighash } from './psbt-approval-sighash';
import type { WalletUtxos } from './psbt-approval-wallet-utxos';

export interface PolicyUse {
  policy: PsbtApprovalPolicyReading;
  targets: PsbtApprovalPolicyInput[];
  indexes: number[];
  unsignable: UnsignableInput[];
}

export interface PolicyRequest {
  descriptor: string;
  refusal: PsbtApprovalPolicyRefusal | null;
  use: PolicyUse | null;
}

type PolicyRequestRead =
  | { ok: true; request: PolicyRequest | null }
  | { ok: false; reason: PsbtApprovalReadingFailure };

function readRequestedTarget(
  reading: PsbtApprovalInputReading | undefined,
  policyInput: PsbtApprovalPolicyInput | undefined,
  walletUtxos: WalletUtxos
): PsbtApprovalPolicyInput | UnsignableInput {
  if (!reading) return 'out-of-range';
  if (!policyInput && !isWalletCoinWithoutData(reading, walletUtxos)) return 'not-owned';
  if (reading.status === 'finalized') return 'finalized';
  return policyInput ?? 'data-missing';
}

function getRequestedTargets(
  policy: PsbtApprovalPolicyReading,
  inputs: PsbtApprovalInputReading[],
  signAtIndex: number[] | null,
  walletUtxos: WalletUtxos
) {
  if (signAtIndex === null) {
    const hasCoinWithoutData = inputs.some(
      reading => reading.status !== 'finalized' && isWalletCoinWithoutData(reading, walletUtxos)
    );
    const unsignable: UnsignableInput[] = hasCoinWithoutData ? ['data-missing'] : [];
    const targets = policy.inputs.filter(input => inputs[input.index]?.status !== 'finalized');
    return { targets, unsignable };
  }
  const policyInputs = new Map(policy.inputs.map(input => [input.index, input]));
  const requested = signAtIndex.map(index =>
    readRequestedTarget(inputs[index], policyInputs.get(index), walletUtxos)
  );
  const targets = requested.flatMap(target => (typeof target === 'string' ? [] : [target]));
  return {
    targets: [...targets].sort((left, right) => left.index - right.index),
    unsignable: requested.flatMap(target => (typeof target === 'string' ? [target] : [])),
  };
}

function getPolicyUse(
  policy: PsbtApprovalPolicyReading,
  inputs: PsbtApprovalInputReading[],
  signAtIndex: number[] | null,
  walletUtxos: WalletUtxos
): PolicyUse {
  const { targets, unsignable } = getRequestedTargets(policy, inputs, signAtIndex, walletUtxos);
  const unsigned = targets.filter(input => !input.hasAccountSignature);
  return { policy, targets, indexes: unsigned.map(input => input.index), unsignable };
}

export function readPolicyRequest(
  psbt: Uint8Array,
  reading: PsbtApprovalFacts,
  context: PsbtApprovalReadingContext,
  walletUtxos: WalletUtxos
): PolicyRequestRead {
  const descriptor = context.requestedDescriptor;
  if (descriptor === null) return { ok: true, request: null };
  const { accountExtendedKey } = context;
  if (accountExtendedKey === undefined)
    return { ok: false, reason: 'missing-account-extended-key' };
  const result = readPsbtPolicyForApproval({
    psbt,
    reading,
    descriptor,
    network: context.bitcoinNetwork,
    accountExtendedKey,
    savedPolicies: context.savedPolicies ?? [],
  });
  if (result.status === 'failed') return { ok: false, reason: result.reason };
  if (result.status === 'refused')
    return { ok: true, request: { descriptor, refusal: result.reason, use: null } };
  const use = getPolicyUse(result.policy, reading.inputs, context.signAtIndex, walletUtxos);
  return { ok: true, request: { descriptor, refusal: null, use } };
}

export function getPolicySigningPlan(
  inputs: PsbtApprovalInputReading[],
  { use }: PolicyRequest
): SigningPlan {
  if (!use) return { planned: [], unsignable: [] };
  const { policy, indexes, unsignable } = use;
  const planned = indexes.flatMap((index): PsbtApprovalPlannedInput[] => {
    const reading = inputs[index];
    if (!reading) return [];
    return [
      {
        index,
        reading,
        spend: { kind: 'policy', witnessBytes: policy.witnessBytes },
        publicKey: policy.accountKey.publicKey,
        sighash: getEffectiveSighash(reading.sighashType, false),
        hasInternalKey: false,
      },
    ];
  });
  return { planned, unsignable };
}

export function getPolicyCompletion(
  { policy, indexes }: PolicyUse,
  inputs: PsbtApprovalInputReading[]
): PsbtApprovalPolicyCompletion {
  const policyIndexes = new Set(policy.inputs.map(input => input.index));
  const plannedIndexes = new Set(indexes);
  const hasOpenOtherInput = inputs.some(
    (input, index) => !policyIndexes.has(index) && input.status !== 'finalized'
  );
  if (policy.inputs.length === 0 || hasOpenOtherInput) return 'incomplete';
  const results = policy.inputs.map(input =>
    plannedIndexes.has(input.index) ? input.canFinalizeWithAccount : input.canFinalizeNow
  );
  if (results.includes(false)) return 'incomplete';
  return results.includes(null) ? 'unknown' : 'complete';
}

interface ToPolicySignableArgs {
  descriptor: string;
  policy: PsbtApprovalPolicyReading;
  planned: PsbtApprovalPlannedInput[];
  ledgerDescriptor: string | null;
}

export function toPolicySignable({
  descriptor,
  policy,
  planned,
  ledgerDescriptor,
}: ToPolicySignableArgs): PsbtApprovalPolicySignable {
  const { publicKey, changeIndex, addressIndex } = policy.accountKey;
  return {
    descriptor,
    ledgerDescriptor,
    inputsToSign: planned.map(input => ({
      index: input.index,
      publicKey,
      changeIndex,
      addressIndex,
      sighashType: input.sighash,
      witnessScript: policy.witnessScriptHex,
    })),
  };
}
