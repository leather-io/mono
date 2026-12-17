import { bytesToHex } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { sha256x2 } from '@scure/btc-signer/utils';

import type { PsbtApprovalReadingFailure } from './psbt-approval-reading.types';

export const emptyBytes = new Uint8Array(0);

export type Checked<T> = { ok: true; value: T } | { ok: false; reason: PsbtApprovalReadingFailure };

export function pass<T>(value: T): Checked<T> {
  return { ok: true, value };
}

export function fail<T>(reason: PsbtApprovalReadingFailure): Checked<T> {
  return { ok: false, reason };
}

export function toTransactionId(bytes: Uint8Array) {
  return bytesToHex(sha256x2(bytes).reverse());
}

export function tryOrNull<T>(compute: () => T): T | null {
  try {
    return compute();
  } catch {
    return null;
  }
}

export function decodeOutScript(script: Uint8Array) {
  return tryOrNull(() => btc.OutScript.decode(script));
}
