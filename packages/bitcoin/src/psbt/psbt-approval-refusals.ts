import { unique } from 'remeda';

import { bitcoinNetworkModeToCoreNetworkMode } from '../utils/bitcoin.utils';
import type { InputFacts } from './psbt-approval-input-facts';
import { type SigningPlan, type UnsignableInput, toSpend } from './psbt-approval-plan';
import type { PolicyRequest } from './psbt-approval-policy-plan';
import type {
  PsbtApprovalCaution,
  PsbtApprovalFacts,
  PsbtApprovalPlannedInput,
  PsbtApprovalReadingContext,
  PsbtApprovalRefusal,
} from './psbt-approval-reading.types';
import {
  commitsToAllOutputs,
  commitsToSameIndexOutput,
  getSighashBlockReasons,
  getSighashName,
  getSighashWarningReasons,
} from './psbt-approval-sighash';
import { toOutpointKey } from './psbt-approval-wallet-utxos';

const emptyOpReturnScript = '6a';

function getCosignerSighashTypes(policyRequest: PolicyRequest | null) {
  return policyRequest?.use?.policy.inputs.flatMap(input => input.otherSighashTypes) ?? [];
}

interface CautionArgs {
  reading: PsbtApprovalFacts;
  planned: PsbtApprovalPlannedInput[];
  isAccountUnknown: boolean;
  hasSharedPlan: boolean;
  policyRequest: PolicyRequest | null;
}

export function getCautions({
  reading,
  planned,
  isAccountUnknown,
  hasSharedPlan,
  policyRequest,
}: CautionArgs) {
  const cautions = new Set<PsbtApprovalCaution>(
    getCosignerSighashTypes(policyRequest).flatMap(getSighashWarningReasons)
  );
  planned.forEach(input =>
    getSighashWarningReasons(input.sighash).forEach(reason => cautions.add(reason))
  );
  if (isAccountUnknown) cautions.add('unverified-amount');
  if (hasSharedPlan) cautions.add('shared-input-signature');
  if (policyRequest?.use?.policy.trust.status === 'unverified')
    cautions.add('vault-signer-unverified');
  if (planned.some(input => input.spend.kind === 'taproot' && input.spend.leaves.length > 0))
    cautions.add('taproot-script-path');
  if (planned.some(input => input.spend.kind === 'taproot' && input.spend.keyPath === 'tweaked'))
    cautions.add('taproot-script-tree');
  const hasNonAddressOutput = reading.outputs.some(
    output =>
      output.destination.kind === 'unknown' ||
      (output.destination.kind !== 'address' && output.amount > 0n)
  );
  if (hasNonAddressOutput) cautions.add('non-address-output');
  return [...cautions];
}

interface RefusalArgs {
  reading: PsbtApprovalFacts;
  context: PsbtApprovalReadingContext;
  plan: SigningPlan;
  facts: InputFacts[];
  fee: bigint | null;
  policyRequest: PolicyRequest | null;
}

function hasUnsignable(plan: SigningPlan, reason: UnsignableInput) {
  return plan.unsignable.includes(reason);
}

function asksIndexOutOfRange({ plan }: RefusalArgs) {
  return hasUnsignable(plan, 'out-of-range');
}

function asksInputNotOwned({ plan }: RefusalArgs) {
  return hasUnsignable(plan, 'not-owned');
}

function asksFinalizedInput({ plan }: RefusalArgs) {
  return hasUnsignable(plan, 'finalized');
}

function lacksInputData({ reading, plan }: RefusalArgs) {
  const hasPlannedTaproot = plan.planned.some(input => input.spend.kind === 'taproot');
  const isTaprootDataMissing =
    hasPlannedTaproot && reading.inputs.some(input => !input.hasUtxoData);
  return (
    hasUnsignable(plan, 'data-missing') ||
    isTaprootDataMissing ||
    plan.planned.some(input => !input.reading.hasUtxoData)
  );
}

function hasDuplicateOutpoint({ reading }: RefusalArgs) {
  const outpoints = new Set(reading.inputs.map(input => toOutpointKey(input.txid, input.vout)));
  return outpoints.size !== reading.inputs.length;
}

function hasWalletUtxoMismatch({ facts }: RefusalArgs) {
  return facts.some(fact => fact.walletMatch.kind === 'mismatch');
}

function hasInvalidPreviousTransaction({ reading }: RefusalArgs) {
  return reading.inputs.some(input => input.prevout?.matchesOutpoint === false);
}

function isUnprovenAccountInput({ reading, walletMatch, isProven, isPolicy }: InputFacts) {
  if (isProven || walletMatch.kind === 'mismatch') return false;
  if (reading.prevout?.matchesOutpoint === false) return false;
  return (
    toSpend(reading.accountMatch) !== null ||
    reading.prevout?.accountScript === 'nested-segwit' ||
    isPolicy
  );
}

function hasUnprovenAccountInput({ facts }: RefusalArgs) {
  return facts.some(isUnprovenAccountInput);
}

function hasInconsistentScripts({ reading, policyRequest }: RefusalArgs) {
  return (
    reading.inputs.some(input => !input.hasConsistentScripts) ||
    policyRequest?.use?.policy.inputs.some(input => input.hasOtherWitnessScript) === true
  );
}

function hasInconsistentTaprootData({ reading }: RefusalArgs) {
  return reading.inputs.some(input => input.accountMatch.kind === 'inconsistent');
}

function isNetworkMismatch({ context, policyRequest }: RefusalArgs) {
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(context.bitcoinNetwork);
  const isRequestedNetworkDifferent =
    context.requestedNetwork !== null && context.requestedNetwork !== context.network.id;
  return (
    accountNetworkMode !== context.network.mode ||
    isRequestedNetworkDifferent ||
    policyRequest?.refusal === 'network-mismatch'
  );
}

function isAccountMismatch({ reading, context }: RefusalArgs) {
  const { nativeSegwit, taproot } = reading.accountAddresses;
  const { address, index } = context.signingAccount;
  const isRequestedAccountDifferent =
    context.requestedAccount !== null && context.requestedAccount !== index;
  return isRequestedAccountDifferent || (address !== nativeSegwit && address !== taproot);
}

function asksUnsupportedDescriptor({ policyRequest }: RefusalArgs) {
  return policyRequest?.refusal === 'descriptor-signing-unsupported';
}

function isSignerNotInVault({ policyRequest }: RefusalArgs) {
  return policyRequest?.refusal === 'signer-not-in-vault';
}

function hasSignatureOutsideVault({ policyRequest }: RefusalArgs) {
  return policyRequest?.use?.policy.inputs.some(input => input.hasSignatureOutsidePolicy) === true;
}

function hasSignerAlreadySigned({ policyRequest }: RefusalArgs) {
  const use = policyRequest?.use;
  return use !== null && use !== undefined && use.targets.length > 0 && use.indexes.length === 0;
}

function commitsToNoOutput(sighash: number) {
  return !commitsToAllOutputs(sighash) && !commitsToSameIndexOutput(sighash);
}

function hasCosignerSighashNone({ policyRequest }: RefusalArgs) {
  return getCosignerSighashTypes(policyRequest).some(commitsToNoOutput);
}

function isEmptyOpReturn(output: PsbtApprovalFacts['outputs'][number] | undefined) {
  return output?.amount === 0n && output.scriptHex === emptyOpReturnScript;
}

function isMessageSigningTransaction({ reading, plan }: RefusalArgs) {
  const [onlyOutput] = reading.outputs;
  const isMessageShape = reading.outputs.length === 1 && isEmptyOpReturn(onlyOutput);
  const signsEmptyOpReturnAlone = plan.planned.some(
    input =>
      commitsToSameIndexOutput(input.sighash) && isEmptyOpReturn(reading.outputs[input.index])
  );
  return isMessageShape || signsEmptyOpReturnAlone;
}

function hasNothingToSign({ plan, policyRequest }: RefusalArgs) {
  if (hasUnsignable(plan, 'data-missing')) return false;
  if (policyRequest) return policyRequest.use?.targets.length === 0;
  return plan.planned.length === 0;
}

function isLedgerUnsupportedSpend({ context, plan }: RefusalArgs) {
  const hasNonStandardTaprootSpend = plan.planned.some(
    input =>
      input.spend.kind === 'taproot' &&
      (input.spend.keyPath !== 'standard' || input.spend.leaves.length > 0)
  );
  return context.signingAccount.signer === 'ledger' && hasNonStandardTaprootSpend;
}

function outputsExceedInputs({ fee }: RefusalArgs) {
  return fee !== null && fee < 0n;
}

function isBroadcastIncomplete({ reading, context, plan, policyRequest }: RefusalArgs) {
  if (policyRequest) return false;
  const plannedIndexes = new Set(plan.planned.map(input => input.index));
  const hasUnsignedOtherInput = reading.inputs.some(
    (input, index) => !plannedIndexes.has(index) && input.status === 'unsigned'
  );
  return context.broadcast && hasUnsignedOtherInput;
}

const refusalChecks: [PsbtApprovalRefusal, (args: RefusalArgs) => boolean][] = [
  ['sign-index-out-of-range', asksIndexOutOfRange],
  ['sign-index-not-owned', asksInputNotOwned],
  ['sign-index-finalized', asksFinalizedInput],
  ['input-data-missing', lacksInputData],
  ['duplicate-input', hasDuplicateOutpoint],
  ['wallet-utxo-mismatch', hasWalletUtxoMismatch],
  ['invalid-previous-transaction', hasInvalidPreviousTransaction],
  ['unproven-account-input', hasUnprovenAccountInput],
  ['inconsistent-input-scripts', hasInconsistentScripts],
  ['inconsistent-taproot-data', hasInconsistentTaprootData],
  ['network-mismatch', isNetworkMismatch],
  ['account-mismatch', isAccountMismatch],
  ['descriptor-signing-unsupported', asksUnsupportedDescriptor],
  ['signer-not-in-vault', isSignerNotInVault],
  ['signature-outside-vault', hasSignatureOutsideVault],
  ['sighash-none', hasCosignerSighashNone],
  ['message-signing-transaction', isMessageSigningTransaction],
  ['signer-already-signed', hasSignerAlreadySigned],
  ['nothing-to-sign', hasNothingToSign],
  ['ledger-unsupported-spend', isLedgerUnsupportedSpend],
  ['outputs-exceed-inputs', outputsExceedInputs],
  ['broadcast-incomplete', isBroadcastIncomplete],
];

function getPlannedSighashRefusals(
  input: PsbtApprovalPlannedInput,
  { reading, context }: RefusalArgs
): PsbtApprovalRefusal[] {
  const refusals = getSighashBlockReasons({
    sighash: input.sighash,
    isTaproot: input.spend.kind === 'taproot',
    inputIndex: input.index,
    outputCount: reading.outputs.length,
    allowedSighash: context.allowedSighash,
  });
  const isOtherPolicySighash =
    input.spend.kind === 'policy' && getSighashName(input.sighash) !== 'all';
  return isOtherPolicySighash && refusals.length === 0 ? ['disallowed-sighash'] : refusals;
}

export function getRefusals(args: RefusalArgs): PsbtApprovalRefusal[] {
  return unique([
    ...refusalChecks.filter(([, applies]) => applies(args)).map(([reason]) => reason),
    ...args.plan.planned.flatMap(input => getPlannedSighashRefusals(input, args)),
  ]);
}
