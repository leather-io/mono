import * as btc from '@scure/btc-signer';
import fc from 'fast-check';
import { createHash } from 'node:crypto';
import { keys } from 'remeda';
import { expect } from 'vitest';

import type { BitcoinNetworkModes, NetworkModes } from '@leather.io/models';

import type {
  ApprovalBase,
  ApprovalBlockReason,
  ApprovalConnection,
  ApprovalRequester,
  ApprovalResult,
  ApprovalState,
  ApprovalWarningReason,
} from './approval.types';

export const pageOrigin = 'https://app.example.com';
const otherOrigin = 'https://frame.example.org';
export const badOrigin = 'data:text/html,hi';

type OriginTruth = 'valid' | 'invalid';
type FrameTruth = 'none' | 'same' | 'other' | 'invalid';

export interface RequesterTruth {
  origin: OriginTruth;
  frame: FrameTruth;
  connection: ApprovalConnection;
  flagged: boolean | undefined;
}

export const trustedRequester: RequesterTruth = {
  origin: 'valid',
  frame: 'none',
  connection: 'connected',
  flagged: undefined,
};

export const requesterTruth: fc.Arbitrary<RequesterTruth> = fc.oneof(
  { weight: 3, arbitrary: fc.constant(trustedRequester) },
  {
    weight: 2,
    arbitrary: fc.record({
      origin: fc.constantFrom<OriginTruth>('valid', 'valid', 'invalid'),
      frame: fc.constantFrom<FrameTruth>('none', 'same', 'other', 'invalid'),
      connection: fc.constantFrom<ApprovalConnection>('connected', 'connected', 'not-connected'),
      flagged: fc.constantFrom(undefined, false, true),
    }),
  }
);

const frameOrigins: Record<FrameTruth, string | undefined> = {
  none: undefined,
  same: pageOrigin,
  other: otherOrigin,
  invalid: badOrigin,
};

export function toRequester(truth: RequesterTruth): ApprovalRequester {
  const requester: ApprovalRequester = {
    source: 'external',
    origin: truth.origin === 'valid' ? pageOrigin : badOrigin,
    connection: truth.connection,
  };
  const frameOrigin = frameOrigins[truth.frame];
  if (frameOrigin !== undefined) requester.frameOrigin = frameOrigin;
  if (truth.flagged !== undefined) requester.flagged = truth.flagged;
  return requester;
}

type RequesterBlock = Extract<
  ApprovalBlockReason,
  'invalid-requester-origin' | 'flagged-requester' | 'requester-not-connected'
>;

interface RequesterRules {
  needsConnection: boolean;
}

export function expectedRequesterBlocks(
  truth: RequesterTruth,
  { needsConnection }: RequesterRules = { needsConnection: true }
) {
  const reasons: RequesterBlock[] = [];
  if (truth.origin === 'invalid' || truth.frame === 'invalid')
    reasons.push('invalid-requester-origin');
  if (truth.flagged === true) reasons.push('flagged-requester');
  if (needsConnection && truth.connection === 'not-connected')
    reasons.push('requester-not-connected');
  return reasons;
}

export function expectedRequesterWarnings(truth: RequesterTruth) {
  const reasons: Extract<ApprovalWarningReason, 'embedded-requester'>[] = [];
  if (truth.origin === 'valid' && truth.frame === 'other') reasons.push('embedded-requester');
  return reasons;
}

export interface TextSegment {
  raw: string;
  plain: string;
  escaped: string;
  hidden: boolean;
}

const hiddenSegments: TextSegment[] = [
  ['​', '\\u{200b}'],
  ['‮', '\\u{202e}'],
  ['\t', '\\u{9}'],
  ['\r', '\\u{d}'],
  ['\u0000', '\\u{0}'],
  ['\u001b', '\\u{1b}'],
  [' ', '\\u{a0}'],
  [' ', '\\u{2003}'],
  ['　', '\\u{3000}'],
  ['ㅤ', '\\u{3164}'],
  ['⠀', '\\u{2800}'],
  ['﻿', '\\u{feff}'],
  [' ', '\\u{2028}'],
  ['­', '\\u{ad}'],
  ['\ud800', '\\u{d800}'],
  ['\u{e0001}', '\\u{e0001}'],
].map(([raw = '', escaped = '']) => ({ raw, plain: raw, escaped, hidden: true }));

const visibleCharacters = [...'abcXYZ019 .,:;!?-_/()\'"\n', '€', 'é', '中', '😀'];

const visibleSegment: fc.Arbitrary<TextSegment> = fc
  .array(fc.constantFrom(...visibleCharacters), { minLength: 1, maxLength: 12 })
  .map(characters => {
    const raw = characters.join('');
    return { raw, plain: raw, escaped: raw, hidden: false };
  });

const backslashSegment: TextSegment = { raw: '\\', plain: '\\', escaped: '\\\\', hidden: false };

export const textSegments: fc.Arbitrary<TextSegment[]> = fc.array(
  fc.oneof(
    { weight: 8, arbitrary: visibleSegment },
    { weight: 1, arbitrary: fc.constant(backslashSegment) },
    { weight: 1, arbitrary: fc.constantFrom(...hiddenSegments) }
  ),
  { minLength: 1, maxLength: 12 }
);

export function rawTextOf(segments: TextSegment[]) {
  return segments.map(segment => segment.raw).join('');
}

export function expectedTextOf(segments: TextSegment[]) {
  const escaped = segments.some(segment => segment.hidden);
  const text = segments.map(segment => (escaped ? segment.escaped : segment.plain)).join('');
  return { text, escaped, truncated: false };
}

export function sha256Hex(...parts: Uint8Array[]) {
  const hash = createHash('sha256');
  parts.forEach(part => hash.update(part));
  return hash.digest('hex');
}

export function utf8Bytes(text: string) {
  return new TextEncoder().encode(text);
}

function toJsonValue(_key: string, value: unknown) {
  return typeof value === 'bigint' ? `${value}n` : value;
}

export function snapshotOf(value: unknown) {
  return JSON.stringify(value, toJsonValue);
}

export const anyInput: fc.Arbitrary<unknown> = fc.anything({ withBigInt: true, maxDepth: 3 });

export function withMutatedField(request: object) {
  const fields: Record<string, unknown> = { ...request };
  return fc
    .record({ key: fc.constantFrom(...keys(fields), 'extra'), value: anyInput, drop: fc.boolean() })
    .map(({ key, value, drop }) => {
      const mutated: Record<string, unknown> = { ...request };
      if (drop) Reflect.deleteProperty(mutated, key);
      else mutated[key] = value;
      return mutated;
    });
}

export function failureOrOpenState(result: ApprovalResult<ApprovalBase<unknown>, string>) {
  if (!result.ok) return result.reason;
  const { state } = result.approval;
  expect('signable' in state).toEqual(state.status !== 'blocked');
  return 'approved';
}

export function approvalOf<TApproval>(result: ApprovalResult<TApproval, string>) {
  if (!result.ok) throw new Error(`Expected an approval, got ${result.reason}`);
  return result.approval;
}

export function openSignableOf<TSignable>(
  state: ApprovalState<TSignable>,
  blocks: string[],
  warnings: string[]
) {
  if (state.status === 'blocked') {
    expect(state).toEqual({ status: 'blocked', reasons: blocks });
    return null;
  }
  expect(blocks).toEqual([]);
  expect(state.status).toEqual(warnings.length > 0 ? 'warned' : 'ready');
  expect(state.status === 'warned' ? state.reasons : []).toEqual(warnings);
  return state.signable;
}

export const btcNetworks: Record<BitcoinNetworkModes, typeof btc.NETWORK> = {
  mainnet: btc.NETWORK,
  testnet: btc.TEST_NETWORK,
  regtest: { ...btc.TEST_NETWORK, bech32: 'bcrt' },
  signet: btc.TEST_NETWORK,
};

export function bitcoinAddressOf(
  type: 'wpkh' | 'tr',
  privateKey: Uint8Array,
  network: BitcoinNetworkModes
) {
  const address = btc.getAddress(type, privateKey, btcNetworks[network]);
  if (!address) throw new Error('Expected an address');
  return address;
}

export function walletModeOf(
  network: BitcoinNetworkModes,
  walletMode: 'matching' | 'other'
): NetworkModes {
  const mode = network === 'mainnet' ? 'mainnet' : 'testnet';
  if (walletMode === 'matching') return mode;
  return mode === 'mainnet' ? 'testnet' : 'mainnet';
}

export const signInFirstLine = 'Sign in to Leather';

export type SignInTruth = 'none' | 'this-origin' | 'other-origin';

export function signInMessageOf(truth: RequesterTruth, signIn: SignInTruth, body: string) {
  if (signIn === 'none') return body;
  const origin = truth.origin === 'valid' ? pageOrigin : badOrigin;
  const domain = signIn === 'this-origin' ? origin : 'https://evil.example';
  return `${signInFirstLine}\nDomain: ${domain}\n${body}`;
}

export function isSignInRefused(truth: RequesterTruth, signIn: SignInTruth) {
  if (signIn === 'none') return false;
  const isFrameOfAnotherOrigin =
    truth.frame === 'other' || truth.frame === (truth.origin === 'valid' ? 'invalid' : 'same');
  return signIn === 'other-origin' || isFrameOfAnotherOrigin;
}
