import { isNumber } from '@leather.io/utils';

import type {
  PsbtApprovalAccountMatch,
  PsbtApprovalFeeRate,
  PsbtApprovalInputReading,
  PsbtApprovalReading,
  PsbtApprovalSizedInput,
  PsbtApprovalWitnessBounds,
} from './psbt-approval-reading.types';
import { sighashDefault } from './psbt-approval-sighash';

const witnessScaleFactor = 4;
const witnessMarkerAndFlagBytes = 2;
const emptyWitnessBytes = 1;
const maxNativeSegwitWitnessBytes = 109;
const minNativeSegwitWitnessBytes = 45;
const minLegacyScriptSigBytes = 44;
const wrappedScriptSigWeight = 24 * 4;
const maxLegacyScriptSigBytes = 140;
const maxStandardWitnessScriptHashBytes = 11_704;
const taprootKeyPathWitnessBytes = 66;
const minTaprootScriptPathWitnessBytes = 1 + 2 + 34;
const minWitnessScriptHashWitnessBytes = 1 + 2;
const minScriptHashScriptSigBytes = 2;
const taprootSignatureItemBytes = 66;
const sighashSuffixBytes = 1;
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
      atLeast: emptyWitnessBytes + scriptItemBytes,
      atMost: maxStandardWitnessScriptHashBytes,
    };
  const fixedBytes = emptyWitnessBytes + emptyWitnessBytes + scriptItemBytes;
  return {
    atLeast:
      fixedBytes + signatures * minSignatureItemBytes + (isBond ? branchSelectorItemBytes : 0),
    atMost:
      fixedBytes +
      signatures * maxSignatureItemBytes +
      (isBond ? maxSignatureItemBytes + hashPreimageItemBytes + emptyWitnessBytes : 0),
  };
}

function getLeafWitnessBytes(match: PsbtApprovalAccountMatch) {
  if (match.kind !== 'taproot') return [];
  return match.leaves.map(leaf =>
    leaf.control === 'sole'
      ? emptyWitnessBytes +
        taprootSignatureItemBytes +
        itemBytes(leaf.scriptBytes) +
        itemBytes(leaf.controlBlockBytes)
      : null
  );
}

function getPlannedWeight({ spend, sighash, reading }: PsbtApprovalSizedInput) {
  if (spend.kind === 'policy') return spend.witnessBytes.atMost;
  if (spend.kind === 'native-segwit') {
    const isNativeProven = reading.prevout?.source === 'previous-transaction';
    return maxNativeSegwitWitnessBytes + (isNativeProven ? 0 : wrappedScriptSigWeight);
  }
  const keyPathBytes =
    spend.keyPath === 'none'
      ? []
      : [taprootKeyPathWitnessBytes + (sighash === sighashDefault ? 0 : sighashSuffixBytes)];
  const leafBytes = getLeafWitnessBytes(reading.accountMatch);
  const knownLeafBytes = leafBytes.filter(isNumber);
  if (knownLeafBytes.length !== leafBytes.length) return null;
  return Math.max(0, ...keyPathBytes, ...knownLeafBytes);
}

function getPlannedMinimumWeight({ spend }: PsbtApprovalSizedInput) {
  if (spend.kind === 'policy') return spend.witnessBytes.atLeast;
  if (spend.kind === 'native-segwit') return minNativeSegwitWitnessBytes;
  return spend.keyPath === 'standard'
    ? taprootKeyPathWitnessBytes
    : minTaprootScriptPathWitnessBytes;
}

function getAddressType(input: PsbtApprovalInputReading) {
  const destination = input.prevout?.destination;
  return destination?.kind === 'address' ? destination.type : null;
}

function getOtherWeight(input: PsbtApprovalInputReading) {
  switch (getAddressType(input)) {
    case 'p2wpkh':
      return maxNativeSegwitWitnessBytes;
    case 'p2pkh':
      return itemBytes(maxLegacyScriptSigBytes) * witnessScaleFactor + emptyWitnessBytes;
    case 'p2wsh':
      return maxStandardWitnessScriptHashBytes;
    default:
      return null;
  }
}

function getOtherMinimumWeight(input: PsbtApprovalInputReading) {
  switch (getAddressType(input)) {
    case 'p2wpkh':
      return minNativeSegwitWitnessBytes;
    case 'p2pkh':
      return minLegacyScriptSigBytes * witnessScaleFactor;
    case 'p2tr':
      return minTaprootScriptPathWitnessBytes;
    case 'p2wsh':
      return minWitnessScriptHashWitnessBytes;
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
  reading: PsbtApprovalReading;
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
    witnessMarkerAndFlagBytes +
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
