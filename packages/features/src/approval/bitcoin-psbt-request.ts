import { hexToBytes } from '@stacks/common';

import { getSighashName, maxPsbtApprovalBytes } from '@leather.io/bitcoin';
import { isNumber, readHexInput } from '@leather.io/utils';

import {
  readOptionalIndex,
  readOptionalString,
  readRequestField,
  toRequestObject,
} from './approval-request';
import type { BitcoinPsbtApprovalFailure } from './bitcoin-psbt-approval.types';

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

type ParsedBitcoinPsbtRequest =
  | { ok: true; request: BitcoinPsbtRequest }
  | { ok: false; reason: BitcoinPsbtApprovalFailure };

function toIndex(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function toSighashType(value: unknown) {
  return typeof value === 'number' && getSighashName(value) !== null ? value : null;
}

function parseSignAtIndex(value: unknown): number[] | null | undefined {
  if (value === undefined) return null;
  const items: unknown[] = Array.isArray(value) ? value : [value];
  if (items.length > maxSignIndexes) return undefined;
  const indexes = items.map(toIndex).filter(isNumber);
  if (indexes.length !== items.length) return undefined;
  return [...new Set(indexes)];
}

function parseAllowedSighash(value: unknown): number[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return undefined;
  const items: unknown[] = value;
  const sighashTypes = items.map(toSighashType).filter(isNumber);
  return sighashTypes.length === items.length ? [...new Set(sighashTypes)] : undefined;
}

function parseBroadcast(value: unknown): boolean | undefined {
  if (value === undefined) return false;
  return typeof value === 'boolean' ? value : undefined;
}

export function parseBitcoinPsbtRequest(input: unknown): ParsedBitcoinPsbtRequest {
  const fields = toRequestObject(input);
  if (!fields) return { ok: false, reason: 'invalid-request' };
  const rawHex = readRequestField(fields, 'hex');
  if (typeof rawHex !== 'string') return { ok: false, reason: 'invalid-request' };
  const hex = readHexInput(rawHex, maxPsbtApprovalBytes);
  if (!hex.ok)
    return {
      ok: false,
      reason: hex.reason === 'too-large' ? 'psbt-too-large' : 'undecodable-psbt',
    };
  const signAtIndex = parseSignAtIndex(readRequestField(fields, 'signAtIndex'));
  const allowedSighash = parseAllowedSighash(readRequestField(fields, 'allowedSighash'));
  const broadcast = parseBroadcast(readRequestField(fields, 'broadcast'));
  const descriptor = readOptionalString(readRequestField(fields, 'descriptor'));
  const network = readOptionalString(readRequestField(fields, 'network'));
  const account = readOptionalIndex(readRequestField(fields, 'account'));
  if (
    account === undefined ||
    signAtIndex === undefined ||
    allowedSighash === undefined ||
    broadcast === undefined ||
    descriptor === undefined ||
    network === undefined
  )
    return { ok: false, reason: 'invalid-request' };
  const psbtHex = hex.hex;
  return {
    ok: true,
    request: {
      psbt: hexToBytes(psbtHex),
      psbtHex,
      signAtIndex,
      allowedSighash,
      broadcast,
      descriptor,
      network,
      account,
    },
  };
}
