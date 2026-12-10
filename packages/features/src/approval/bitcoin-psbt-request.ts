import { hexToBytes } from '@stacks/common';

import { isNumber } from '@leather.io/utils';

import type { BitcoinPsbtApprovalFailure } from './bitcoin-psbt-approval.types';

const maxPsbtBytes = 4 * 1024 * 1024;
const maxSignIndexes = 10_000;
const hexPrefix = '0x';
const hexDigits = /^[0-9a-fA-F]*$/;
const knownSighashTypes = new Set([0x00, 0x01, 0x02, 0x03, 0x81, 0x82, 0x83]);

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

function readField(input: object, key: string): unknown {
  return Object.hasOwn(input, key) ? Reflect.get(input, key) : undefined;
}

function toIndex(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function toSighashType(value: unknown) {
  return typeof value === 'number' && knownSighashTypes.has(value) ? value : null;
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

function parseOptionalString(value: unknown): string | null | undefined {
  if (value === undefined) return null;
  return typeof value === 'string' ? value : undefined;
}

function parseAccount(value: unknown): number | null | undefined {
  if (value === undefined) return null;
  return toIndex(value) ?? undefined;
}

function parseBroadcast(value: unknown): boolean | undefined {
  if (value === undefined) return false;
  return typeof value === 'boolean' ? value : undefined;
}

export function parseBitcoinPsbtRequest(input: unknown): ParsedBitcoinPsbtRequest {
  if (typeof input !== 'object' || input === null || Array.isArray(input))
    return { ok: false, reason: 'invalid-request' };
  const rawHex = readField(input, 'hex');
  if (typeof rawHex !== 'string') return { ok: false, reason: 'invalid-request' };
  const hex = rawHex.startsWith(hexPrefix) ? rawHex.slice(hexPrefix.length) : rawHex;
  if (hex.length > maxPsbtBytes * 2) return { ok: false, reason: 'psbt-too-large' };
  if (hex.length === 0 || hex.length % 2 !== 0 || !hexDigits.test(hex))
    return { ok: false, reason: 'undecodable-psbt' };
  const signAtIndex = parseSignAtIndex(readField(input, 'signAtIndex'));
  const allowedSighash = parseAllowedSighash(readField(input, 'allowedSighash'));
  const broadcast = parseBroadcast(readField(input, 'broadcast'));
  const descriptor = parseOptionalString(readField(input, 'descriptor'));
  const network = parseOptionalString(readField(input, 'network'));
  const account = parseAccount(readField(input, 'account'));
  if (
    account === undefined ||
    signAtIndex === undefined ||
    allowedSighash === undefined ||
    broadcast === undefined ||
    descriptor === undefined ||
    network === undefined
  )
    return { ok: false, reason: 'invalid-request' };
  const psbtHex = hex.toLowerCase();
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
