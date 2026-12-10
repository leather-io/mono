import type { ApprovalBlockReason, ApprovalWarningReason } from './approval.types';
import type { BitcoinApprovalSighash } from './bitcoin-psbt-approval.types';

const sighashDefault = 0x00;
const sighashAll = 0x01;
const sighashNone = 0x02;
const sighashSingle = 0x03;
const sighashAnyoneCanPay = 0x80;
const outputModeMask = 0x03;

const sighashNames: Partial<Record<number, BitcoinApprovalSighash>> = {
  0x00: 'default',
  0x01: 'all',
  0x02: 'none',
  0x03: 'single',
  0x81: 'all-anyone-can-pay',
  0x82: 'none-anyone-can-pay',
  0x83: 'single-anyone-can-pay',
};

const defaultSigningSighashTypes = [sighashDefault, sighashAll];

export function getEffectiveSighash(sighashType: number | null, isTaproot: boolean) {
  if (sighashType !== null && sighashType !== sighashDefault) return sighashType;
  return isTaproot ? sighashDefault : sighashAll;
}

export function getSighashName(sighash: number) {
  return sighashNames[sighash] ?? null;
}

export function isAnyoneCanPay(sighash: number) {
  return (sighash & sighashAnyoneCanPay) !== 0;
}

function getOutputMode(sighash: number) {
  return sighash === sighashDefault ? sighashAll : sighash & outputModeMask;
}

export function commitsToAllOutputs(sighash: number) {
  return getOutputMode(sighash) === sighashAll;
}

export function commitsToSameIndexOutput(sighash: number) {
  return getOutputMode(sighash) === sighashSingle;
}

interface CheckSighashArgs {
  sighash: number;
  isTaproot: boolean;
  inputIndex: number;
  outputCount: number;
  allowedSighash: number[];
}

export function getSighashBlockReasons({
  sighash,
  isTaproot,
  inputIndex,
  outputCount,
  allowedSighash,
}: CheckSighashArgs) {
  const reasons: ApprovalBlockReason[] = [];
  const isKnown = getSighashName(sighash) !== null && (isTaproot || sighash !== sighashDefault);
  if (!isKnown) {
    reasons.push('invalid-sighash');
    return reasons;
  }
  if (getOutputMode(sighash) === sighashNone) reasons.push('sighash-none');
  if (commitsToSameIndexOutput(sighash) && inputIndex >= outputCount)
    reasons.push('invalid-sighash');
  const isPermitted = [...defaultSigningSighashTypes, ...allowedSighash].includes(sighash);
  if (!isPermitted) reasons.push('disallowed-sighash');
  return reasons;
}

export function getSighashWarningReasons(sighash: number) {
  const reasons: ApprovalWarningReason[] = [];
  if (commitsToSameIndexOutput(sighash)) reasons.push('sighash-single');
  if (isAnyoneCanPay(sighash)) reasons.push('sighash-anyone-can-pay');
  return reasons;
}
