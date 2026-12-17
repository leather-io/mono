import { hexToBytes } from '@stacks/common';

import { getSighashName, maxPsbtApprovalBytes } from '@leather.io/bitcoin';
import { isNumber, readHexInput } from '@leather.io/utils';

import { type Checked, fail, pass } from './bitcoin-psbt-context';

const maxSignIndexes = 10_000;

export interface BitcoinPsbtRequest {
  psbt: Uint8Array;
  psbtHex: string;
  signAtIndex: number[] | null;
  allowedSighash: number[];
  broadcast: boolean;
  descriptor: string | null;
  network: string | null;
  account: number | null;
}

function readField(input: object, key: string): unknown {
  return Object.hasOwn(input, key) ? Reflect.get(input, key) : undefined;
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

function parseOptionalString(value: unknown): Checked<string | null> {
  if (value === undefined) return pass(null);
  return typeof value === 'string' ? pass(value) : fail('invalid-request');
}

function parseAccount(value: unknown): Checked<number | null> {
  if (value === undefined) return pass(null);
  const index = toIndex(value);
  return index === null ? fail('invalid-request') : pass(index);
}

function parseBroadcast(value: unknown): Checked<boolean> {
  if (value === undefined) return pass(false);
  return typeof value === 'boolean' ? pass(value) : fail('invalid-request');
}

export function parseBitcoinPsbtRequest(input: unknown): Checked<BitcoinPsbtRequest> {
  if (typeof input !== 'object' || input === null || Array.isArray(input))
    return fail('invalid-request');
  const rawHex = readField(input, 'hex');
  if (typeof rawHex !== 'string') return fail('invalid-request');
  const hex = readHexInput(rawHex, maxPsbtApprovalBytes);
  if (!hex.ok) return fail(hex.reason === 'too-large' ? 'psbt-too-large' : 'undecodable-psbt');
  const signAtIndex = parseSignAtIndex(readField(input, 'signAtIndex'));
  if (!signAtIndex.ok) return signAtIndex;
  const allowedSighash = parseAllowedSighash(readField(input, 'allowedSighash'));
  if (!allowedSighash.ok) return allowedSighash;
  const broadcast = parseBroadcast(readField(input, 'broadcast'));
  if (!broadcast.ok) return broadcast;
  const descriptor = parseOptionalString(readField(input, 'descriptor'));
  if (!descriptor.ok) return descriptor;
  const network = parseOptionalString(readField(input, 'network'));
  if (!network.ok) return network;
  const account = parseAccount(readField(input, 'account'));
  if (!account.ok) return account;
  const psbtHex = hex.hex;
  return pass({
    psbt: hexToBytes(psbtHex),
    psbtHex,
    signAtIndex: signAtIndex.value,
    allowedSighash: allowedSighash.value,
    broadcast: broadcast.value,
    descriptor: descriptor.value,
    network: network.value,
    account: account.value,
  });
}
