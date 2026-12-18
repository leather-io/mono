import { isNumber } from '@leather.io/utils';

import type {
  PsbtApprovalAccountMatch,
  PsbtApprovalFacts,
  PsbtApprovalFeeRate,
  PsbtApprovalInputReading,
  PsbtApprovalSizedInput,
  PsbtApprovalWitnessBounds,
} from './psbt-approval-reading.types';
import { sighashDefault } from './psbt-approval-sighash';

const witnessScaleFactor = 4;
const witnessMarkerAndFlagWeight = 2;
const emptyWitnessWeight = 1;
const maxNativeSegwitWitnessWeight = 109;
const minNativeSegwitWitnessWeight = 45;
const minLegacyScriptSigBytes = 44;
const wrappedScriptSigBytes = 24;
const maxLegacyScriptSigBytes = 140;
const maxStandardWitnessScriptHashWeight = 11_704;
const taprootKeyPathWitnessWeight = 66;
const minTaprootScriptPathWitnessWeight = 1 + 2 + 34;
const minWitnessScriptHashWitnessWeight = 1 + 2;
const minScriptHashScriptSigBytes = 2;
const taprootSignatureItemWeight = 66;
const sighashSuffixWeight = 1;
const maxStandardTransactionWeight = 400_000;
const centsPerUnit = 100;
const smallCompactSizeLimit = 0xfd;
const mediumCompactSizeBytes = 3;
const maxSignatureItemBytes = 74;
const minSignatureItemBytes = 10;
const hashPreimageItemBytes = 33;
const branchSelectorItemBytes = 2;

function compactSizeBytes(length: number) {
  return length < smallCompactSizeLimit ? 1 : mediumCompactSizeBytes;
}

function itemBytes(length: number) {
  return compactSizeBytes(length) + length;
}

function witnessItemWeight(length: number) {
  return itemBytes(length);
}

interface PolicyWitnessShape {
  scriptBytes: number;
  signatures: number | null;
  isBond: boolean;
}

export function getPolicyWitnessBounds({
  scriptBytes,
  signatures,
  isBond,
}: PolicyWitnessShape): PsbtApprovalWitnessBounds {
  const scriptItemBytes = itemBytes(scriptBytes);
  if (signatures === null)
    return {
      atLeast: emptyWitnessWeight + scriptItemBytes,
      atMost: maxStandardWitnessScriptHashWeight,
    };
  const fixedBytes = emptyWitnessWeight + emptyWitnessWeight + scriptItemBytes;
  return {
    atLeast:
      fixedBytes + signatures * minSignatureItemBytes + (isBond ? branchSelectorItemBytes : 0),
    atMost:
      fixedBytes +
      signatures * maxSignatureItemBytes +
      (isBond ? maxSignatureItemBytes + hashPreimageItemBytes + emptyWitnessWeight : 0),
  };
}

function getLeafWitnessWeights(match: PsbtApprovalAccountMatch) {
  if (match.kind !== 'taproot') return [];
  return match.leaves.map(leaf =>
    leaf.control === 'sole'
      ? emptyWitnessWeight +
        taprootSignatureItemWeight +
        witnessItemWeight(leaf.scriptBytes) +
        witnessItemWeight(leaf.controlBlockBytes)
      : null
  );
}

function getPlannedWeight({ spend, sighash, reading }: PsbtApprovalSizedInput) {
  if (spend.kind === 'policy') return spend.witnessBytes.atMost;
  if (spend.kind === 'native-segwit') {
    const isNativeProven = reading.prevout?.source === 'previous-transaction';
    return (
      maxNativeSegwitWitnessWeight +
      (isNativeProven ? 0 : wrappedScriptSigBytes * witnessScaleFactor)
    );
  }
  const keyPathWeights =
    spend.keyPath === 'none'
      ? []
      : [taprootKeyPathWitnessWeight + (sighash === sighashDefault ? 0 : sighashSuffixWeight)];
  const leafWeights = getLeafWitnessWeights(reading.accountMatch);
  const knownLeafWeights = leafWeights.filter(isNumber);
  if (knownLeafWeights.length !== leafWeights.length) return null;
  return Math.max(0, ...keyPathWeights, ...knownLeafWeights);
}

function getPlannedMinimumWeight({ spend }: PsbtApprovalSizedInput) {
  if (spend.kind === 'policy') return spend.witnessBytes.atLeast;
  if (spend.kind === 'native-segwit') return minNativeSegwitWitnessWeight;
  return spend.keyPath === 'standard'
    ? taprootKeyPathWitnessWeight
    : minTaprootScriptPathWitnessWeight;
}

function getAddressType(input: PsbtApprovalInputReading) {
  const destination = input.prevout?.destination;
  return destination?.kind === 'address' ? destination.type : null;
}

function getOtherWeight(input: PsbtApprovalInputReading) {
  switch (getAddressType(input)) {
    case 'p2wpkh':
      return maxNativeSegwitWitnessWeight;
    case 'p2pkh':
      return itemBytes(maxLegacyScriptSigBytes) * witnessScaleFactor + emptyWitnessWeight;
    case 'p2wsh':
      return maxStandardWitnessScriptHashWeight;
    default:
      return null;
  }
}

function getOtherMinimumWeight(input: PsbtApprovalInputReading) {
  switch (getAddressType(input)) {
    case 'p2wpkh':
      return minNativeSegwitWitnessWeight;
    case 'p2pkh':
      return minLegacyScriptSigBytes * witnessScaleFactor;
    case 'p2tr':
      return minTaprootScriptPathWitnessWeight;
    case 'p2wsh':
      return minWitnessScriptHashWitnessWeight;
    case 'p2sh':
      return minScriptHashScriptSigBytes * witnessScaleFactor;
    default:
      return 0;
  }
}

function toSatsPerVbyte(fee: bigint, weight: number) {
  const virtualBytes = Math.ceil(weight / witnessScaleFactor);
  return Math.floor((Number(fee) * centsPerUnit) / virtualBytes) / centsPerUnit;
}

function toCeilingSatsPerVbyte(fee: bigint, weight: number) {
  const virtualBytes = Math.max(1, Math.floor(weight / witnessScaleFactor));
  return Math.ceil((Number(fee) * centsPerUnit) / virtualBytes) / centsPerUnit;
}

interface EstimateFeeRateArgs {
  reading: PsbtApprovalFacts;
  planned: PsbtApprovalSizedInput[];
  fee: bigint | null;
}

export function estimateFeeRate({
  reading,
  planned,
  fee,
}: EstimateFeeRateArgs): PsbtApprovalFeeRate {
  if (fee === null || fee < 0n) return { status: 'unknown' };
  const plannedByIndex = new Map(planned.map(input => [input.index, input]));
  const inputWeights = reading.inputs.map((input, index) => {
    const plannedInput = plannedByIndex.get(index);
    return plannedInput ? getPlannedWeight(plannedInput) : getOtherWeight(input);
  });
  const minimumInputWeights = reading.inputs.map((input, index) => {
    const plannedInput = plannedByIndex.get(index);
    return plannedInput ? getPlannedMinimumWeight(plannedInput) : getOtherMinimumWeight(input);
  });
  const baseWeight = reading.unsignedSize * witnessScaleFactor;
  const knownWeight =
    baseWeight +
    witnessMarkerAndFlagWeight +
    inputWeights.reduce<number>((total, weight) => total + (weight ?? 0), 0);
  const isBounded = inputWeights.every(weight => weight !== null);
  const largestWeight = isBounded
    ? knownWeight
    : Math.max(knownWeight, maxStandardTransactionWeight);
  const smallestWeight =
    baseWeight + minimumInputWeights.reduce((total, weight) => total + weight, 0);
  return {
    status: 'bounded',
    atLeastSatsPerVbyte: toSatsPerVbyte(fee, largestWeight),
    atMostSatsPerVbyte: toCeilingSatsPerVbyte(fee, smallestWeight),
  };
}
