import { hexToBytes } from '@stacks/common';

import { getSighashName, maxPsbtApprovalBytes } from '@leather.io/bitcoin';
import { isNumber, readHexInput } from '@leather.io/utils';

import {
  readOptionalIndex,
  readOptionalString,
  readRequestField,
  toRequestObject,
} from '../approval-request';
import { type Checked, fail, maxSignIndexes, pass } from './bitcoin-psbt-context';

interface BitcoinPsbtRequest {
  psbt: Uint8Array;
  psbtHex: string;
  signAtIndex: number[] | null;
  allowedSighash: number[];
  broadcast: boolean;
  descriptor: string | null;
  network: string | null;
  account: number | null;
}

function toIndex(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function toSighashType(value: unknown) {
  return typeof value === 'number' && getSighashName(value) !== null ? value : null;
}

function parseSignAtIndex(value: unknown): Checked<number[] | null> {
  if (value === undefined) return pass(null);
  const items: unknown[] = Array.isArray(value) ? value : [value];
  if (items.length > maxSignIndexes) return fail('invalid-request');
  const indexes = items.map(toIndex).filter(isNumber);
  if (indexes.length !== items.length) return fail('invalid-request');
  return pass([...new Set(indexes)]);
}

function parseAllowedSighash(value: unknown): Checked<number[]> {
  if (value === undefined) return pass([]);
  if (!Array.isArray(value)) return fail('invalid-request');
  const items: unknown[] = value;
  const sighashTypes = items.map(toSighashType).filter(isNumber);
  if (sighashTypes.length !== items.length) return fail('invalid-request');
  return pass([...new Set(sighashTypes)]);
}

function parseBroadcast(value: unknown): Checked<boolean> {
  if (value === undefined) return pass(false);
  return typeof value === 'boolean' ? pass(value) : fail('invalid-request');
}

export function parseBitcoinPsbtRequest(input: unknown): Checked<BitcoinPsbtRequest> {
  const fields = toRequestObject(input);
  if (!fields) return fail('invalid-request');
  const rawHex = readRequestField(fields, 'hex');
  if (typeof rawHex !== 'string') return fail('invalid-request');
  const hex = readHexInput(rawHex, maxPsbtApprovalBytes);
  if (!hex.ok) return fail(hex.reason === 'too-large' ? 'psbt-too-large' : 'undecodable-psbt');
  const signAtIndex = parseSignAtIndex(readRequestField(fields, 'signAtIndex'));
  if (!signAtIndex.ok) return signAtIndex;
  const allowedSighash = parseAllowedSighash(readRequestField(fields, 'allowedSighash'));
  if (!allowedSighash.ok) return allowedSighash;
  const broadcast = parseBroadcast(readRequestField(fields, 'broadcast'));
  if (!broadcast.ok) return broadcast;
  const descriptor = readOptionalString(readRequestField(fields, 'descriptor'));
  if (descriptor === undefined) return fail('invalid-request');
  const network = readOptionalString(readRequestField(fields, 'network'));
  if (network === undefined) return fail('invalid-request');
  const account = readOptionalIndex(readRequestField(fields, 'account'));
  if (account === undefined) return fail('invalid-request');
  const psbtHex = hex.hex;
  return pass({
    psbt: hexToBytes(psbtHex),
    psbtHex,
    signAtIndex: signAtIndex.value,
    allowedSighash: allowedSighash.value,
    broadcast: broadcast.value,
    descriptor,
    network,
    account,
  });
}
