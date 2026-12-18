import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { TAP_LEAF_VERSION } from '@scure/btc-signer/payment';
import { unique } from 'remeda';

import { bitcoinNetworkModeToCoreNetworkMode } from '../utils/bitcoin.utils';
import { tryOrNull } from './psbt-approval-decode';
import type { InputFacts } from './psbt-approval-input-facts';
import { type SigningPlan, type UnsignableInput, toSpend } from './psbt-approval-plan';
import type {
  PsbtApprovalCaution,
  PsbtApprovalFacts,
  PsbtApprovalLeaf,
  PsbtApprovalPlannedInput,
  PsbtApprovalReadingContext,
  PsbtApprovalRefusal,
} from './psbt-approval-reading.types';
import {
  commitsToSameIndexOutput,
  getSighashBlockReasons,
  getSighashWarningReasons,
} from './psbt-approval-sighash';
import { toOutpointKey } from './psbt-approval-wallet-utxos';

const emptyOpReturnScript = '6a';
const leafKeyBytes = 32;

interface CautionArgs {
  reading: PsbtApprovalFacts;
  planned: PsbtApprovalPlannedInput[];
  isAccountUnknown: boolean;
  hasSharedPlan: boolean;
}

export function getCautions({ reading, planned, isAccountUnknown, hasSharedPlan }: CautionArgs) {
  const cautions = new Set<PsbtApprovalCaution>();
  planned.forEach(input =>
    getSighashWarningReasons(input.sighash).forEach(reason => cautions.add(reason))
  );
  if (isAccountUnknown) cautions.add('unverified-amount');
  if (hasSharedPlan) cautions.add('shared-input-signature');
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

function isUnprovenAccountInput({ reading, walletMatch, isProven }: InputFacts) {
  if (isProven || walletMatch.kind === 'mismatch') return false;
  if (reading.prevout?.matchesOutpoint === false) return false;
  return (
    toSpend(reading.accountMatch) !== null || reading.prevout?.accountScript === 'nested-segwit'
  );
}

function hasUnprovenAccountInput({ facts }: RefusalArgs) {
  return facts.some(isUnprovenAccountInput);
}

function hasInconsistentScripts({ reading }: RefusalArgs) {
  return reading.inputs.some(input => !input.hasConsistentScripts);
}

function hasInconsistentTaprootData({ reading }: RefusalArgs) {
  return reading.inputs.some(input => input.accountMatch.kind === 'inconsistent');
}

function isNetworkMismatch({ context }: RefusalArgs) {
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(context.bitcoinNetwork);
  const isRequestedNetworkDifferent =
    context.requestedNetwork !== null && context.requestedNetwork !== context.network.id;
  return accountNetworkMode !== context.network.mode || isRequestedNetworkDifferent;
}

function isAccountMismatch({ reading, context }: RefusalArgs) {
  const { nativeSegwit, taproot } = reading.accountAddresses;
  const { address, index } = context.signingAccount;
  const isRequestedAccountDifferent =
    context.requestedAccount !== null && context.requestedAccount !== index;
  return isRequestedAccountDifferent || (address !== nativeSegwit && address !== taproot);
}

function asksDescriptorSigning({ context }: RefusalArgs) {
  return context.requestedDescriptor !== null;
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

function hasNothingToSign({ plan }: RefusalArgs) {
  return plan.planned.length === 0 && !hasUnsignable(plan, 'data-missing');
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

function holdsOtherKey(leaf: PsbtApprovalLeaf, accountKey: string) {
  if (leaf.leafVersion !== TAP_LEAF_VERSION) return true;
  const decoded = tryOrNull(() => btc.Script.decode(hexToBytes(leaf.scriptHex)));
  if (!decoded) return true;
  return decoded.some(
    element =>
      element instanceof Uint8Array &&
      element.length === leafKeyBytes &&
      bytesToHex(element) !== accountKey
  );
}

function needsOtherSigners({ spend, publicKey }: PsbtApprovalPlannedInput) {
  if (spend.kind !== 'taproot' || spend.keyPath !== 'none') return false;
  const accountKey = publicKey.slice(-leafKeyBytes * 2);
  return spend.leaves.every(leaf => holdsOtherKey(leaf, accountKey));
}

function isBroadcastIncomplete({ reading, context, plan }: RefusalArgs) {
  const plannedIndexes = new Set(plan.planned.map(input => input.index));
  const hasUnsignedOtherInput = reading.inputs.some(
    (input, index) => !plannedIndexes.has(index) && input.status === 'unsigned'
  );
  return context.broadcast && (hasUnsignedOtherInput || plan.planned.some(needsOtherSigners));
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
  ['descriptor-signing-unsupported', asksDescriptorSigning],
  ['message-signing-transaction', isMessageSigningTransaction],
  ['nothing-to-sign', hasNothingToSign],
  ['ledger-unsupported-spend', isLedgerUnsupportedSpend],
  ['outputs-exceed-inputs', outputsExceedInputs],
  ['broadcast-incomplete', isBroadcastIncomplete],
];

function getPlannedSighashRefusals(
  input: PsbtApprovalPlannedInput,
  { reading, context }: RefusalArgs
) {
  return getSighashBlockReasons({
    sighash: input.sighash,
    isTaproot: input.spend.kind === 'taproot',
    inputIndex: input.index,
    outputCount: reading.outputs.length,
    allowedSighash: context.allowedSighash,
  });
}

export function getRefusals(args: RefusalArgs): PsbtApprovalRefusal[] {
  return unique([
    ...refusalChecks.filter(([, applies]) => applies(args)).map(([reason]) => reason),
    ...args.plan.planned.flatMap(input => getPlannedSighashRefusals(input, args)),
  ]);
}
