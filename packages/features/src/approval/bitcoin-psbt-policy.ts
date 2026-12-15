import {
  type PsbtApprovalInputReading,
  type PsbtApprovalPolicyInput,
  type PsbtApprovalPolicyReading,
  type PsbtApprovalReading,
  commitsToAllOutputs,
  commitsToSameIndexOutput,
  getSighashWarningReasons,
  readPsbtPolicyForApproval,
} from '@leather.io/bitcoin';
import type { BitcoinNetworkModes } from '@leather.io/models';

import type {
  BitcoinApprovalBlockReason,
  BitcoinApprovalPolicy,
  BitcoinApprovalPolicyCompletion,
  BitcoinApprovalPolicyTotals,
  BitcoinApprovalWarningReason,
  BitcoinPolicySignable,
  BitcoinPsbtApprovalFailure,
  BitcoinSavedPolicy,
} from './bitcoin-psbt-approval.types';

type BitcoinPolicyRead =
  | {
      ok: true;
      policy: PsbtApprovalPolicyReading | null;
      blockReasons: BitcoinApprovalBlockReason[];
      warningReasons: BitcoinApprovalWarningReason[];
    }
  | { ok: false; reason: BitcoinPsbtApprovalFailure };

interface ReadBitcoinPolicyArgs {
  descriptor: string | null;
  psbt: Uint8Array;
  reading: PsbtApprovalReading;
  network: BitcoinNetworkModes;
  accountExtendedKey: string | undefined;
  savedPolicies: BitcoinSavedPolicy[];
}

function commitsToNoOutput(sighash: number) {
  return !commitsToAllOutputs(sighash) && !commitsToSameIndexOutput(sighash);
}

function getInputBlockReasons(policy: PsbtApprovalPolicyReading, presentSighashTypes: number[]) {
  const reasons: BitcoinApprovalBlockReason[] = [];
  if (policy.inputs.some(input => input.hasOtherWitnessScript))
    reasons.push('inconsistent-input-scripts');
  if (policy.inputs.some(input => input.hasSignatureOutsidePolicy))
    reasons.push('signature-outside-vault');
  if (presentSighashTypes.some(commitsToNoOutput)) reasons.push('sighash-none');
  return reasons;
}

export function readBitcoinPolicy({
  descriptor,
  psbt,
  reading,
  network,
  accountExtendedKey,
  savedPolicies,
}: ReadBitcoinPolicyArgs): BitcoinPolicyRead {
  if (descriptor === null) return { ok: true, policy: null, blockReasons: [], warningReasons: [] };
  if (accountExtendedKey === undefined)
    return { ok: false, reason: 'missing-account-extended-key' };
  const result = readPsbtPolicyForApproval({
    psbt,
    reading,
    descriptor,
    network,
    accountExtendedKey,
    savedPolicies,
  });
  if (result.status === 'failed') return { ok: false, reason: result.reason };
  if (result.status === 'refused')
    return { ok: true, policy: null, blockReasons: [result.reason], warningReasons: [] };
  const { policy } = result;
  const presentSighashTypes = policy.inputs.flatMap(input => input.otherSighashTypes);
  return {
    ok: true,
    policy,
    blockReasons: getInputBlockReasons(policy, presentSighashTypes),
    warningReasons: presentSighashTypes.flatMap(getSighashWarningReasons),
  };
}

export interface BitcoinPolicyPlan {
  targets: PsbtApprovalPolicyInput[];
  indexes: number[];
  blockReasons: BitcoinApprovalBlockReason[];
}

interface GetPolicyPlanArgs {
  policy: PsbtApprovalPolicyReading;
  inputs: PsbtApprovalInputReading[];
  signAtIndex: number[] | null;
  isCoinWithoutData(index: number): boolean;
}

function getRequestedTargets({
  policy,
  inputs,
  signAtIndex,
  isCoinWithoutData,
}: GetPolicyPlanArgs) {
  const blockReasons: BitcoinApprovalBlockReason[] = [];
  if (signAtIndex === null) {
    const hasCoinWithoutData = inputs.some(
      (reading, index) => reading.status !== 'finalized' && isCoinWithoutData(index)
    );
    if (hasCoinWithoutData) blockReasons.push('input-data-missing');
    const targets = policy.inputs.filter(input => inputs[input.index]?.status !== 'finalized');
    return { targets, blockReasons };
  }
  const policyInputs = new Map(policy.inputs.map(input => [input.index, input]));
  const targets = signAtIndex.flatMap(index => {
    const reading = inputs[index];
    const policyInput = policyInputs.get(index);
    if (!reading) {
      blockReasons.push('sign-index-out-of-range');
      return [];
    }
    if (!policyInput && !isCoinWithoutData(index)) {
      blockReasons.push('sign-index-not-owned');
      return [];
    }
    if (reading.status === 'finalized') {
      blockReasons.push('sign-index-finalized');
      return [];
    }
    if (!policyInput) {
      blockReasons.push('input-data-missing');
      return [];
    }
    return [policyInput];
  });
  return { targets: [...targets].sort((left, right) => left.index - right.index), blockReasons };
}

export function getPolicyPlan(args: GetPolicyPlanArgs): BitcoinPolicyPlan {
  const { targets, blockReasons } = getRequestedTargets(args);
  const unsigned = targets.filter(input => !input.hasAccountSignature);
  const lacksCoinData = blockReasons.includes('input-data-missing');
  if (targets.length > 0 && unsigned.length === 0) blockReasons.push('signer-already-signed');
  if (targets.length === 0 && !lacksCoinData) blockReasons.push('nothing-to-sign');
  return { targets, indexes: unsigned.map(input => input.index), blockReasons };
}

export function getPolicyCompletion(
  policy: PsbtApprovalPolicyReading,
  inputs: PsbtApprovalInputReading[],
  plan: BitcoinPolicyPlan
): BitcoinApprovalPolicyCompletion {
  const policyIndexes = new Set(policy.inputs.map(input => input.index));
  const plannedIndexes = new Set(plan.indexes);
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

interface ToApprovalPolicyArgs {
  policy: PsbtApprovalPolicyReading;
  plan: BitcoinPolicyPlan;
  completion: BitcoinApprovalPolicyCompletion;
  totals: BitcoinApprovalPolicyTotals;
  broadcastRequested: boolean;
}

export function toApprovalPolicy({
  policy,
  plan,
  completion,
  totals,
  broadcastRequested,
}: ToApprovalPolicyArgs): BitcoinApprovalPolicy {
  const shownInputs = plan.targets.length > 0 ? plan.targets : policy.inputs;
  const thresholdKeys = new Set(
    policy.keys.filter(key => key.role === 'signer').map(key => key.publicKey)
  );
  const signatureCounts = shownInputs.map(
    input => input.validSigners.filter(signer => thresholdKeys.has(signer)).length
  );
  return {
    address: policy.address,
    script: policy.script,
    trust: policy.trust,
    signaturesPresent: signatureCounts.length > 0 ? Math.min(...signatureCounts) : 0,
    signers: policy.keys.map(({ publicKey, role }) => ({
      publicKey,
      role,
      isAccount: publicKey === policy.accountKey.publicKey,
      hasSigned:
        shownInputs.length > 0 &&
        shownInputs.every(input => input.validSigners.includes(publicKey)),
    })),
    completion,
    totals,
    broadcastRequested,
  };
}

interface PlannedPolicyInput {
  index: number;
  sighash: number;
}

interface ToPolicySignableArgs {
  descriptor: string;
  policy: PsbtApprovalPolicyReading;
  planned: PlannedPolicyInput[];
  ledgerDescriptor: string | null;
}

export function toPolicySignable({
  descriptor,
  policy,
  planned,
  ledgerDescriptor,
}: ToPolicySignableArgs): BitcoinPolicySignable {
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
