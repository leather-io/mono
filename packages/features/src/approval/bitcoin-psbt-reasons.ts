import {
  type PsbtApprovalReading,
  bitcoinNetworkModeToCoreNetworkMode,
  commitsToSameIndexOutput,
  getSighashBlockReasons,
  getSighashWarningReasons,
} from '@leather.io/bitcoin';

import type { ApprovalShownContext } from './approval-model';
import type {
  BitcoinApprovalBlockReason,
  BitcoinApprovalInput,
  BitcoinApprovalOutput,
  BitcoinApprovalWarningReason,
} from './bitcoin-psbt-approval.types';
import { type BitcoinApprovalModel, toOutpointKey } from './bitcoin-psbt-context';
import { isTruncatedScript } from './bitcoin-psbt-display';
import type { InputFacts } from './bitcoin-psbt-inputs';
import {
  type PlannedInput,
  type SigningPlan,
  type UnsignableInput,
  toSpend,
} from './bitcoin-psbt-plan';
import type { BitcoinPsbtRequest } from './bitcoin-psbt-request';

const emptyOpReturnScript = '6a';

interface WarningArgs {
  planned: PlannedInput[];
  inputs: BitcoinApprovalInput[];
  outputs: BitcoinApprovalOutput[];
  isAccountUnknown: boolean;
  hasSharedPlan: boolean;
  isHighFee: boolean;
}

export function getWarningReasons({
  planned,
  inputs,
  outputs,
  isAccountUnknown,
  hasSharedPlan,
  isHighFee,
}: WarningArgs) {
  const reasons = new Set<BitcoinApprovalWarningReason>();
  planned.forEach(input =>
    getSighashWarningReasons(input.sighash).forEach(reason => reasons.add(reason))
  );
  if (isAccountUnknown) reasons.add('unverified-amount');
  if (hasSharedPlan) reasons.add('shared-input-signature');
  if (isHighFee) reasons.add('high-fee');
  if (planned.some(input => input.spend.kind === 'taproot' && input.spend.leaves.length > 0))
    reasons.add('taproot-script-path');
  if (planned.some(input => input.spend.kind === 'taproot' && input.spend.keyPath === 'tweaked'))
    reasons.add('taproot-script-tree');
  const hasNonAddressOutput = outputs.some(
    output =>
      output.script.kind === 'unknown' || (output.script.kind !== 'address' && output.amount > 0n)
  );
  if (hasNonAddressOutput) reasons.add('non-address-output');
  const hasTruncatedValue =
    outputs.some(output => isTruncatedScript(output.script)) ||
    inputs.some(
      input =>
        (input.prevout !== null && isTruncatedScript(input.prevout.script)) ||
        (input.spend?.kind === 'taproot' && input.spend.leaves.some(leaf => leaf.script.truncated))
    );
  if (hasTruncatedValue) reasons.add('truncated-value');
  return [...reasons];
}

interface BlockArgs {
  reading: PsbtApprovalReading;
  request: BitcoinPsbtRequest;
  shown: ApprovalShownContext<BitcoinApprovalModel>;
  plan: SigningPlan;
  facts: InputFacts[];
  fee: bigint | null;
}

function hasUnsignable(plan: SigningPlan, reason: UnsignableInput) {
  return plan.unsignable.includes(reason);
}

function asksIndexOutOfRange({ plan }: BlockArgs) {
  return hasUnsignable(plan, 'out-of-range');
}

function asksInputNotOwned({ plan }: BlockArgs) {
  return hasUnsignable(plan, 'not-owned');
}

function asksFinalizedInput({ plan }: BlockArgs) {
  return hasUnsignable(plan, 'finalized');
}

function lacksInputData({ reading, plan }: BlockArgs) {
  const hasPlannedTaproot = plan.planned.some(input => input.spend.kind === 'taproot');
  const isTaprootDataMissing =
    hasPlannedTaproot && reading.inputs.some(input => !input.hasUtxoData);
  return (
    hasUnsignable(plan, 'data-missing') ||
    isTaprootDataMissing ||
    plan.planned.some(input => !input.reading.hasUtxoData)
  );
}

function hasDuplicateOutpoint({ reading }: BlockArgs) {
  const outpoints = new Set(reading.inputs.map(input => toOutpointKey(input.txid, input.vout)));
  return outpoints.size !== reading.inputs.length;
}

function hasWalletUtxoMismatch({ facts }: BlockArgs) {
  return facts.some(fact => fact.walletMatch.kind === 'mismatch');
}

function hasInvalidPreviousTransaction({ reading }: BlockArgs) {
  return reading.inputs.some(input => input.prevout?.matchesOutpoint === false);
}

function isUnprovenAccountInput({ reading, walletMatch, isProven }: InputFacts) {
  if (isProven || walletMatch.kind === 'mismatch') return false;
  if (reading.prevout?.matchesOutpoint === false) return false;
  return (
    toSpend(reading.accountMatch) !== null || reading.prevout?.accountScript === 'nested-segwit'
  );
}

function hasUnprovenAccountInput({ facts }: BlockArgs) {
  return facts.some(isUnprovenAccountInput);
}

function hasInconsistentScripts({ reading }: BlockArgs) {
  return reading.inputs.some(input => !input.hasConsistentScripts);
}

function hasInconsistentTaprootData({ reading }: BlockArgs) {
  return reading.inputs.some(input => input.accountMatch.kind === 'inconsistent');
}

function isNetworkMismatch({ request, shown }: BlockArgs) {
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(shown.bitcoinNetwork);
  const isRequestedNetworkDifferent =
    request.network !== null && request.network !== shown.network.id;
  return accountNetworkMode !== shown.network.mode || isRequestedNetworkDifferent;
}

function isAccountMismatch({ reading, request, shown }: BlockArgs) {
  const { nativeSegwit, taproot } = reading.accountAddresses;
  const { address, index } = shown.signingAccount;
  const isRequestedAccountDifferent = request.account !== null && request.account !== index;
  return isRequestedAccountDifferent || (address !== nativeSegwit && address !== taproot);
}

function asksDescriptorSigning({ request }: BlockArgs) {
  return request.descriptor !== null;
}

function isEmptyOpReturn(output: PsbtApprovalReading['outputs'][number] | undefined) {
  return output?.amount === 0n && output.scriptHex === emptyOpReturnScript;
}

function isMessageSigningTransaction({ reading, plan }: BlockArgs) {
  const [onlyOutput] = reading.outputs;
  const isMessageShape = reading.outputs.length === 1 && isEmptyOpReturn(onlyOutput);
  const signsEmptyOpReturnAlone = plan.planned.some(
    input =>
      commitsToSameIndexOutput(input.sighash) && isEmptyOpReturn(reading.outputs[input.index])
  );
  return isMessageShape || signsEmptyOpReturnAlone;
}

function hasNothingToSign({ plan }: BlockArgs) {
  return plan.planned.length === 0 && !hasUnsignable(plan, 'data-missing');
}

function isLedgerUnsupportedSpend({ shown, plan }: BlockArgs) {
  const hasNonStandardTaprootSpend = plan.planned.some(
    input =>
      input.spend.kind === 'taproot' &&
      (input.spend.keyPath !== 'standard' || input.spend.leaves.length > 0)
  );
  return shown.signingAccount.signer === 'ledger' && hasNonStandardTaprootSpend;
}

function outputsExceedInputs({ fee }: BlockArgs) {
  return fee !== null && fee < 0n;
}

function isBroadcastIncomplete({ reading, request, plan }: BlockArgs) {
  const plannedIndexes = new Set(plan.planned.map(input => input.index));
  const hasUnsignedOtherInput = reading.inputs.some(
    (input, index) => !plannedIndexes.has(index) && input.status === 'unsigned'
  );
  return request.broadcast && hasUnsignedOtherInput;
}

const blockChecks: [BitcoinApprovalBlockReason, (args: BlockArgs) => boolean][] = [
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
  ['descriptor-signing-unsupported', asksDescriptorSigning],
  ['message-signing-transaction', isMessageSigningTransaction],
  ['nothing-to-sign', hasNothingToSign],
  ['ledger-unsupported-spend', isLedgerUnsupportedSpend],
  ['outputs-exceed-inputs', outputsExceedInputs],
  ['broadcast-incomplete', isBroadcastIncomplete],
];

function getPlannedSighashBlockReasons(input: PlannedInput, { reading, request }: BlockArgs) {
  return getSighashBlockReasons({
    sighash: input.sighash,
    isTaproot: input.spend.kind === 'taproot',
    inputIndex: input.index,
    outputCount: reading.outputs.length,
    allowedSighash: request.allowedSighash,
  });
}

export function getBlockReasons(args: BlockArgs): BitcoinApprovalBlockReason[] {
  return [
    ...blockChecks.filter(([, applies]) => applies(args)).map(([reason]) => reason),
    ...args.plan.planned.flatMap(input => getPlannedSighashBlockReasons(input, args)),
  ];
}
