import { hexToBytes } from '@stacks/common';

import {
  type PsbtApprovalAccountKeys,
  type PsbtApprovalAccountMatch,
  type PsbtApprovalInputReading,
  type PsbtApprovalReading,
  bitcoinNetworkModeToCoreNetworkMode,
  commitsToAllOutputs,
  commitsToSameIndexOutput,
  estimateFeeRate,
  getEffectiveSighash,
  getSighashBlockReasons,
  getSighashName,
  getSighashWarningReasons,
  isAnyoneCanPay,
  readPsbtForApproval,
} from '@leather.io/bitcoin';
import {
  DEFAULT_MAX_RAW_TX_FEE_RATE_SATS_PER_VBYTE,
  DEFAULT_TRANSACTION_MAXFEE_SATS,
  MAX_FEE_RATE_MULTIPLIER,
} from '@leather.io/constants';

import { createApproval } from './approval-model';
import type {
  ApprovalBlockReason,
  ApprovalContextBase,
  ApprovalWarningReason,
} from './approval.types';
import type {
  BitcoinAccountKeys,
  BitcoinApprovalAmount,
  BitcoinApprovalFeeRate,
  BitcoinApprovalInput,
  BitcoinApprovalLockTime,
  BitcoinApprovalOutflow,
  BitcoinApprovalOutput,
  BitcoinApprovalOutputCommitment,
  BitcoinApprovalOwner,
  BitcoinApprovalRelativeLock,
  BitcoinApprovalReplacementSignal,
  BitcoinApprovalSpend,
  BitcoinApprovalTotal,
  BitcoinApprovalTotals,
  BitcoinApprovalTransaction,
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
  BitcoinPsbtApprovalFailure,
  BitcoinPsbtApprovalResult,
  BitcoinPsbtSignable,
  BitcoinSigningInput,
  BitcoinSigningKey,
  BitcoinWalletUtxo,
} from './bitcoin-psbt-approval.types';
import {
  isTruncatedScript,
  toBitcoinApprovalHex,
  toBitcoinApprovalScript,
} from './bitcoin-psbt-display';
import {
  type BitcoinPsbtRequest,
  isEvenLengthHex,
  parseBitcoinPsbtRequest,
} from './bitcoin-psbt-request';

const maxMoneySats = 21_000_000n * 100_000_000n;
const finalSequence = 0xffffffff;
const replaceableSequenceLimit = 0xfffffffe;
const lockTimeThreshold = 500_000_000;
const transactionIdHex = /^[0-9a-f]{64}$/;
const emptyOpReturnScript = '6a';
const compressedKeyHexLength = 66;
const keyPrefixHexLength = 2;
const relativeLockMinVersion = 2;
const relativeLockDisableFlag = 0x80000000;
const relativeLockTimeFlag = 0x00400000;
const relativeLockValueMask = 0x0000ffff;
const relativeLockGranularitySeconds = 512;
const maxWalletUtxos = 100_000;

type Checked<T> = { ok: true; value: T } | { ok: false; reason: BitcoinPsbtApprovalFailure };

function fail<T>(reason: BitcoinPsbtApprovalFailure): Checked<T> {
  return { ok: false, reason };
}

function pass<T>(value: T): Checked<T> {
  return { ok: true, value };
}

function parseAccountKey(key: string | undefined): Checked<Uint8Array | null> {
  if (key === undefined) return pass(null);
  if (!isEvenLengthHex(key)) return fail('invalid-account-key');
  return pass(hexToBytes(key.toLowerCase()));
}

function parseAccountKeys(accountKeys: BitcoinAccountKeys): Checked<PsbtApprovalAccountKeys> {
  const nativeSegwit = parseAccountKey(accountKeys.nativeSegwit);
  if (!nativeSegwit.ok) return nativeSegwit;
  const taproot = parseAccountKey(accountKeys.taproot);
  if (!taproot.ok) return taproot;
  return pass({ nativeSegwit: nativeSegwit.value, taproot: taproot.value });
}

type SigningKeys = Record<BitcoinSigningKey, string>;

function toSigningKeys(accountKeys: BitcoinAccountKeys): SigningKeys {
  const taproot = accountKeys.taproot?.toLowerCase() ?? '';
  return {
    'native-segwit': accountKeys.nativeSegwit?.toLowerCase() ?? '',
    taproot:
      taproot.length === compressedKeyHexLength ? taproot.slice(keyPrefixHexLength) : taproot,
  };
}

interface WalletUtxo {
  sats: bigint;
  scriptHex: string;
}

type WalletUtxos = Map<string, WalletUtxo>;

function toOutpointKey(txid: string, vout: number) {
  return `${txid}:${vout}`;
}

function isValidWalletUtxo(utxo: BitcoinWalletUtxo) {
  return (
    transactionIdHex.test(utxo.txid.toLowerCase()) &&
    Number.isSafeInteger(utxo.vout) &&
    utxo.vout >= 0 &&
    utxo.sats >= 0n &&
    utxo.sats <= maxMoneySats &&
    isEvenLengthHex(utxo.script)
  );
}

function parseWalletUtxos(utxos: BitcoinWalletUtxo[]): Checked<WalletUtxos> {
  if (utxos.length > maxWalletUtxos || !utxos.every(isValidWalletUtxo))
    return fail('invalid-wallet-utxos');
  const byOutpoint: WalletUtxos = new Map();
  const isConsistent = utxos.every(utxo => {
    const key = toOutpointKey(utxo.txid.toLowerCase(), utxo.vout);
    const value = { sats: utxo.sats, scriptHex: utxo.script.toLowerCase() };
    const existing = byOutpoint.get(key);
    byOutpoint.set(key, value);
    return !existing || (existing.sats === value.sats && existing.scriptHex === value.scriptHex);
  });
  return isConsistent ? pass(byOutpoint) : fail('invalid-wallet-utxos');
}

function parsePreviousTransactions(transactions: string[] | undefined): Checked<Uint8Array[]> {
  if (transactions === undefined) return pass([]);
  if (!transactions.every(transaction => isEvenLengthHex(transaction)))
    return fail('invalid-previous-transactions');
  return pass(transactions.map(transaction => hexToBytes(transaction.toLowerCase())));
}

function hasValidAmounts(reading: PsbtApprovalReading) {
  const outputTotal = reading.outputs.reduce((total, output) => total + output.amount, 0n);
  const inputTotal = reading.inputs.reduce(
    (total, input) => total + (input.prevout?.amount ?? 0n),
    0n
  );
  return outputTotal <= maxMoneySats && inputTotal <= maxMoneySats;
}

function toSpend(match: PsbtApprovalAccountMatch): BitcoinApprovalSpend | null {
  if (match.kind === 'native-segwit') return { kind: 'native-segwit' };
  if (match.kind !== 'taproot') return null;
  return {
    kind: 'taproot',
    keyPath: match.keyPath,
    leaves: match.leaves.map(leaf => ({
      script: toBitcoinApprovalHex(leaf.scriptHex),
      leafVersion: leaf.leafVersion,
      leafHash: leaf.leafHash,
    })),
  };
}

type WalletMatch = { kind: 'none' } | { kind: 'match'; utxo: WalletUtxo } | { kind: 'mismatch' };

function getWalletMatch(input: PsbtApprovalInputReading, walletUtxos: WalletUtxos): WalletMatch {
  const utxo = walletUtxos.get(toOutpointKey(input.txid, input.vout));
  if (!utxo) return { kind: 'none' };
  if (!input.prevout) return { kind: 'match', utxo };
  const isSame = input.prevout.scriptHex === utxo.scriptHex && input.prevout.amount === utxo.sats;
  return isSame ? { kind: 'match', utxo } : { kind: 'mismatch' };
}

function getTaprootOwner(match: PsbtApprovalAccountMatch): BitcoinApprovalOwner | null {
  if (match.kind !== 'taproot') return null;
  if (match.keyPath !== 'none') return 'account';
  return match.leaves.some(leaf => leaf.control === 'sole') ? 'account' : 'shared';
}

function getInputOwner(
  input: PsbtApprovalInputReading,
  walletMatch: WalletMatch,
  isScriptKnown: boolean
): BitcoinApprovalOwner {
  if (walletMatch.kind === 'match') return 'account';
  if (!isScriptKnown) return 'unknown';
  if ((input.prevout?.accountScript ?? null) !== null) return 'account';
  return getTaprootOwner(input.accountMatch) ?? 'other';
}

interface PlannedInput {
  index: number;
  reading: PsbtApprovalInputReading;
  spend: BitcoinApprovalSpend;
  sighash: number;
  hasInternalKey: boolean;
}

interface SigningPlan {
  planned: PlannedInput[];
  blockReasons: ApprovalBlockReason[];
}

function planInput(reading: PsbtApprovalInputReading, index: number): PlannedInput | null {
  const spend = toSpend(reading.accountMatch);
  if (!spend || reading.status === 'finalized') return null;
  return {
    index,
    reading,
    spend,
    sighash: getEffectiveSighash(reading.sighashType, spend.kind === 'taproot'),
    hasInternalKey: reading.accountMatch.kind === 'taproot' && reading.accountMatch.hasInternalKey,
  };
}

function getSigningPlan(
  inputs: PsbtApprovalInputReading[],
  signAtIndex: number[] | null
): SigningPlan {
  if (signAtIndex === null) {
    const planned = inputs.flatMap((reading, index) => planInput(reading, index) ?? []);
    return { planned, blockReasons: [] };
  }
  const blockReasons: ApprovalBlockReason[] = [];
  const planned = signAtIndex.flatMap(index => {
    const reading = inputs[index];
    if (!reading) {
      blockReasons.push('sign-index-out-of-range');
      return [];
    }
    if (reading.accountMatch.kind === 'inconsistent') return [];
    if (reading.accountMatch.kind === 'none') {
      blockReasons.push('sign-index-not-owned');
      return [];
    }
    if (reading.status === 'finalized') {
      blockReasons.push('sign-index-finalized');
      return [];
    }
    return planInput(reading, index) ?? [];
  });
  return { planned: [...planned].sort((left, right) => left.index - right.index), blockReasons };
}

function bindsEveryInput(input: PlannedInput) {
  return input.spend.kind === 'taproot' && !isAnyoneCanPay(input.sighash);
}

interface Binding {
  planned: PlannedInput[];
  allBindEveryInput: boolean;
  bindsInputSet: boolean;
  bindsAllOutputs: boolean;
  bindsSequences: boolean;
}

function getBinding(planned: PlannedInput[]): Binding {
  const hasPlan = planned.length > 0;
  return {
    planned,
    allBindEveryInput: hasPlan && planned.every(bindsEveryInput),
    bindsInputSet: hasPlan && planned.every(input => !isAnyoneCanPay(input.sighash)),
    bindsAllOutputs: hasPlan && planned.every(input => commitsToAllOutputs(input.sighash)),
    bindsSequences:
      hasPlan &&
      planned.every(
        input =>
          !isAnyoneCanPay(input.sighash) &&
          (input.spend.kind === 'taproot' || commitsToAllOutputs(input.sighash))
      ),
  };
}

interface InputFacts {
  reading: PsbtApprovalInputReading;
  walletMatch: WalletMatch;
  owner: BitcoinApprovalOwner;
  amount: BitcoinApprovalAmount;
  totalAmount: bigint | null;
  isScriptFinal: boolean;
  isProven: boolean;
}

function isProvenByData(input: PsbtApprovalInputReading, walletMatch: WalletMatch) {
  const isProvenTransaction =
    input.prevout?.source === 'previous-transaction' && input.prevout.matchesOutpoint;
  return isProvenTransaction || walletMatch.kind === 'match';
}

function getAmount(
  input: PsbtApprovalInputReading,
  walletMatch: WalletMatch,
  binding: Binding
): BitcoinApprovalAmount {
  const { prevout } = input;
  if (walletMatch.kind === 'mismatch') return { status: 'unknown' };
  if (prevout && !prevout.matchesOutpoint) return { status: 'unknown' };
  if (prevout?.source === 'previous-transaction')
    return { status: 'known', sats: prevout.amount, source: 'previous-transaction' };
  if (walletMatch.kind === 'match')
    return { status: 'known', sats: walletMatch.utxo.sats, source: 'wallet-utxo' };
  if (!prevout) return { status: 'unknown' };
  if (binding.allBindEveryInput)
    return { status: 'known', sats: prevout.amount, source: 'taproot-commitment' };
  return { status: 'unknown' };
}

function getInputFacts(
  reading: PsbtApprovalReading,
  binding: Binding,
  walletUtxos: WalletUtxos
): InputFacts[] {
  return reading.inputs.map(input => {
    const walletMatch = getWalletMatch(input, walletUtxos);
    const amount = getAmount(input, walletMatch, binding);
    const isProven = isProvenByData(input, walletMatch);
    const isCommittedByTaproot = input.prevout !== null && binding.allBindEveryInput;
    const isScriptFinal = isProven || isCommittedByTaproot;
    return {
      reading: input,
      walletMatch,
      owner: getInputOwner(input, walletMatch, isScriptFinal),
      amount,
      totalAmount: amount.status === 'known' ? amount.sats : null,
      isScriptFinal,
      isProven,
    };
  });
}

function hasDuplicateOutpoint(inputs: PsbtApprovalInputReading[]) {
  const outpoints = new Set(inputs.map(input => toOutpointKey(input.txid, input.vout)));
  return outpoints.size !== inputs.length;
}

function isUnprovenAccountInput({ reading, walletMatch, isProven }: InputFacts) {
  if (isProven || walletMatch.kind === 'mismatch') return false;
  if (reading.prevout?.matchesOutpoint === false) return false;
  return (
    toSpend(reading.accountMatch) !== null || reading.prevout?.accountScript === 'nested-segwit'
  );
}

function getInputBlockReasons(facts: InputFacts[]) {
  const inputs = facts.map(fact => fact.reading);
  const reasons: ApprovalBlockReason[] = [];
  if (hasDuplicateOutpoint(inputs)) reasons.push('duplicate-input');
  if (facts.some(fact => fact.walletMatch.kind === 'mismatch'))
    reasons.push('wallet-utxo-mismatch');
  if (inputs.some(input => input.prevout?.matchesOutpoint === false))
    reasons.push('invalid-previous-transaction');
  if (facts.some(isUnprovenAccountInput)) reasons.push('unproven-account-input');
  if (inputs.some(input => !input.hasConsistentScripts)) reasons.push('inconsistent-input-scripts');
  if (inputs.some(input => input.accountMatch.kind === 'inconsistent'))
    reasons.push('inconsistent-taproot-data');
  return reasons;
}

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

function isHighFee(
  fee: bigint | null,
  feeRate: BitcoinApprovalFeeRate,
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
    (total, fact) =>
      total === null || fact.totalAmount === null ? null : total + fact.totalAmount,
    0n
  );
}

function getTotals({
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
  const isFullyBound = binding.bindsInputSet && binding.bindsAllOutputs;
  const fee = isFullyBound && inputTotal !== null ? inputTotal - outputTotal : null;
  const feeRate = estimateFeeRate({ reading, planned: binding.planned, fee });
  const accountOutflow = toOutflow(spend, returned);
  const isReceiving = accountOutflow.status === 'known' && accountOutflow.direction === 'receives';
  return {
    isAccountUnknown: isOwnershipUnknown || hasSharedInput,
    signedFee: fee,
    hasSharedPlan,
    isHighFee: !isReceiving && isHighFee(fee, feeRate, referenceFeeRate),
    totals: {
      accountSpend: toTotal(spend),
      accountReturn: toTotal(returned),
      accountOutflow,
      fee: toTotal(fee !== null && fee >= 0n ? fee : null),
      feeRate,
    },
  };
}

function getLockTime(reading: PsbtApprovalReading, binding: Binding): BitcoinApprovalLockTime {
  const isDisabled = reading.inputs.every(input => input.sequence === finalSequence);
  if (reading.lockTime === 0 || (isDisabled && binding.bindsSequences)) return { kind: 'none' };
  if (reading.lockTime < lockTimeThreshold)
    return { kind: 'block-height', height: reading.lockTime };
  return { kind: 'timestamp', seconds: reading.lockTime };
}

function signalsReplacement(input: PsbtApprovalInputReading) {
  return input.sequence < replaceableSequenceLimit;
}

function getReplacementSignal(
  reading: PsbtApprovalReading,
  binding: Binding
): BitcoinApprovalReplacementSignal {
  if (binding.planned.some(input => signalsReplacement(input.reading)))
    return 'signals-replacement';
  if (!binding.bindsSequences) return 'unknown';
  return reading.inputs.some(signalsReplacement) ? 'signals-replacement' : 'no-replacement-signal';
}

function getRelativeLock(
  reading: PsbtApprovalReading,
  input: PsbtApprovalInputReading,
  isSequenceBound: boolean
): BitcoinApprovalRelativeLock {
  if (!isSequenceBound) return { kind: 'unknown' };
  const isDisabled = (input.sequence & relativeLockDisableFlag) !== 0;
  const value = input.sequence & relativeLockValueMask;
  if (reading.version >>> 0 < relativeLockMinVersion || isDisabled || value === 0)
    return { kind: 'none' };
  if ((input.sequence & relativeLockTimeFlag) !== 0)
    return { kind: 'time', seconds: value * relativeLockGranularitySeconds };
  return { kind: 'blocks', blocks: value };
}

function getTransaction(
  reading: PsbtApprovalReading,
  binding: Binding,
  facts: InputFacts[]
): BitcoinApprovalTransaction {
  const isFullyBound = binding.bindsInputSet && binding.bindsAllOutputs && binding.bindsSequences;
  const areScriptsProven = facts.every(fact => fact.isScriptFinal);
  return {
    version: reading.version >>> 0,
    lockTime: getLockTime(reading, binding),
    replacementSignal: getReplacementSignal(reading, binding),
    transactionId: isFullyBound && areScriptsProven ? reading.transactionId : null,
  };
}

function isEmptyOpReturn(output: PsbtApprovalReading['outputs'][number] | undefined) {
  return output?.amount === 0n && output.scriptHex === emptyOpReturnScript;
}

function isMessageSigningTransaction(reading: PsbtApprovalReading, planned: PlannedInput[]) {
  const [onlyOutput] = reading.outputs;
  const isMessageShape = reading.outputs.length === 1 && isEmptyOpReturn(onlyOutput);
  const signsEmptyOpReturnAlone = planned.some(
    input =>
      commitsToSameIndexOutput(input.sighash) && isEmptyOpReturn(reading.outputs[input.index])
  );
  return isMessageShape || signsEmptyOpReturnAlone;
}

interface WarningArgs {
  planned: PlannedInput[];
  inputs: BitcoinApprovalInput[];
  outputs: BitcoinApprovalOutput[];
  isAccountUnknown: boolean;
  hasSharedPlan: boolean;
  isHighFee: boolean;
}

function getWarningReasons({
  planned,
  inputs,
  outputs,
  isAccountUnknown,
  hasSharedPlan,
  isHighFee,
}: WarningArgs) {
  const reasons = new Set<ApprovalWarningReason>();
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
  shown: ApprovalContextBase;
  bitcoinNetwork: BitcoinPsbtApprovalContext['bitcoinNetwork'];
  plan: SigningPlan;
  facts: InputFacts[];
  fee: bigint | null;
}

function getBlockReasons({ reading, request, shown, bitcoinNetwork, plan, facts, fee }: BlockArgs) {
  const reasons: ApprovalBlockReason[] = [...plan.blockReasons, ...getInputBlockReasons(facts)];
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(bitcoinNetwork);
  const isRequestedNetworkDifferent =
    request.network !== null && request.network !== shown.network.id;
  if (accountNetworkMode !== shown.network.mode || isRequestedNetworkDifferent)
    reasons.push('network-mismatch');
  const { nativeSegwit, taproot } = reading.accountAddresses;
  const { address, index } = shown.signingAccount;
  const isRequestedAccountDifferent = request.account !== null && request.account !== index;
  if (isRequestedAccountDifferent || (address !== nativeSegwit && address !== taproot))
    reasons.push('account-mismatch');
  if (request.descriptor !== null) reasons.push('descriptor-signing-unsupported');
  if (isMessageSigningTransaction(reading, plan.planned))
    reasons.push('message-signing-transaction');
  plan.planned.forEach(input =>
    reasons.push(
      ...getSighashBlockReasons({
        sighash: input.sighash,
        isTaproot: input.spend.kind === 'taproot',
        inputIndex: input.index,
        outputCount: reading.outputs.length,
        allowedSighash: request.allowedSighash,
      })
    )
  );
  if (plan.planned.length === 0) reasons.push('nothing-to-sign');
  const hasPlannedTaproot = plan.planned.some(input => input.spend.kind === 'taproot');
  const isTaprootDataMissing =
    hasPlannedTaproot && reading.inputs.some(input => !input.hasUtxoData);
  if (isTaprootDataMissing || plan.planned.some(input => !input.reading.hasUtxoData))
    reasons.push('input-data-missing');
  const isLedger = shown.signingAccount.signer === 'ledger';
  const hasNonStandardTaprootSpend = plan.planned.some(
    input =>
      input.spend.kind === 'taproot' &&
      (input.spend.keyPath !== 'standard' || input.spend.leaves.length > 0)
  );
  if (isLedger && hasNonStandardTaprootSpend) reasons.push('ledger-unsupported-spend');
  if (fee !== null && fee < 0n) reasons.push('outputs-exceed-inputs');
  const plannedIndexes = new Set(plan.planned.map(input => input.index));
  const hasUnsignedOtherInput = reading.inputs.some(
    (input, index) => !plannedIndexes.has(index) && input.status === 'unsigned'
  );
  if (request.broadcast && hasUnsignedOtherInput) reasons.push('broadcast-incomplete');
  return reasons;
}

function toSigningInput(input: PlannedInput, signingKeys: SigningKeys): BitcoinSigningInput {
  if (input.spend.kind === 'native-segwit')
    return {
      index: input.index,
      key: 'native-segwit',
      publicKey: signingKeys['native-segwit'],
      supplyInternalKey: false,
      sighashType: input.sighash,
      taprootKeyPath: false,
      leafHashes: [],
    };
  return {
    index: input.index,
    key: 'taproot',
    publicKey: signingKeys.taproot,
    supplyInternalKey: input.spend.keyPath !== 'none' && !input.hasInternalKey,
    sighashType: input.sighash,
    taprootKeyPath: input.spend.keyPath !== 'none',
    leafHashes: input.spend.leaves.map(leaf => leaf.leafHash),
  };
}

function toSignable(
  request: BitcoinPsbtRequest,
  planned: PlannedInput[],
  signingKeys: SigningKeys
): BitcoinPsbtSignable | null {
  const inputsToSign = planned.map(input => toSigningInput(input, signingKeys));
  if (inputsToSign.some(input => input.publicKey === '')) return null;
  return { psbtHex: request.psbtHex, inputsToSign, broadcast: request.broadcast };
}

function toApprovalInputs(reading: PsbtApprovalReading, binding: Binding, facts: InputFacts[]) {
  const plannedByIndex = new Map(binding.planned.map(input => [input.index, input]));
  return facts.map((fact, index): BitcoinApprovalInput => {
    const input = fact.reading;
    const plannedInput = plannedByIndex.get(index);
    const sighash = plannedInput ? getSighashName(plannedInput.sighash) : null;
    return {
      index,
      txid: input.txid,
      vout: input.vout,
      sequence: input.sequence,
      relativeLock: getRelativeLock(
        reading,
        input,
        plannedInput !== undefined || binding.bindsSequences
      ),
      prevout: input.prevout
        ? {
            script: toBitcoinApprovalScript(input.prevout.destination, input.prevout.scriptHex),
            amount: fact.amount,
          }
        : null,
      owner: fact.owner,
      spend: toSpend(input.accountMatch),
      signing: sighash ? { status: 'will-sign', sighash } : { status: 'not-signed' },
      status: input.status,
    };
  });
}

function toApprovalOutputs(reading: PsbtApprovalReading, binding: Binding) {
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

function toReferenceFeeRate(value: number | undefined) {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : null;
}

export function createBitcoinPsbtApproval(
  rawRequest: unknown,
  context: BitcoinPsbtApprovalContext
): BitcoinPsbtApprovalResult {
  return createApproval<BitcoinPsbtSignable, BitcoinPsbtApproval, BitcoinPsbtApprovalFailure>(
    context,
    shown => {
      const parsed = parseBitcoinPsbtRequest(rawRequest);
      if (!parsed.ok) return parsed;
      const { request } = parsed;
      const { bitcoinNetwork } = context;
      const accountKeys = parseAccountKeys(context.accountKeys);
      if (!accountKeys.ok) return accountKeys;
      const walletUtxos = parseWalletUtxos(context.walletUtxos);
      if (!walletUtxos.ok) return walletUtxos;
      const previousTransactions = parsePreviousTransactions(context.previousTransactions);
      if (!previousTransactions.ok) return previousTransactions;
      const read = readPsbtForApproval({
        psbt: request.psbt,
        network: bitcoinNetwork,
        accountKeys: accountKeys.value,
        previousTransactions: previousTransactions.value,
      });
      if (!read.ok) return read;
      const { reading } = read;
      if (reading.inputs.length === 0 || reading.outputs.length === 0)
        return { ok: false, reason: 'empty-transaction' };
      if (!hasValidAmounts(reading)) return { ok: false, reason: 'invalid-amount' };

      const plan = getSigningPlan(reading.inputs, request.signAtIndex);
      const binding = getBinding(plan.planned);
      const facts = getInputFacts(reading, binding, walletUtxos.value);
      const inputs = toApprovalInputs(reading, binding, facts);
      const outputs = toApprovalOutputs(reading, binding);
      const { totals, isAccountUnknown, hasSharedPlan, isHighFee, signedFee } = getTotals({
        reading,
        facts,
        outputs,
        binding,
        referenceFeeRate: toReferenceFeeRate(context.referenceFeeRate),
      });
      const signingKeys = toSigningKeys(context.accountKeys);
      return {
        ok: true,
        findings: {
          blockReasons: getBlockReasons({
            reading,
            request,
            shown,
            bitcoinNetwork,
            plan,
            facts,
            fee: signedFee,
          }),
          warningReasons: getWarningReasons({
            planned: plan.planned,
            inputs,
            outputs,
            isAccountUnknown,
            hasSharedPlan,
            isHighFee,
          }),
          signable: toSignable(request, plan.planned, signingKeys),
          toApproval(base) {
            return {
              ...base,
              bitcoinNetwork,
              accountAddresses: reading.accountAddresses,
              transaction: getTransaction(reading, binding, facts),
              inputs,
              outputs,
              totals,
              broadcast: request.broadcast,
            };
          },
        },
      };
    }
  );
}
