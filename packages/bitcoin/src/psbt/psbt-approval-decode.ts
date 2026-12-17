import { bytesToHex } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { sha256x2 } from '@scure/btc-signer/utils';

export const emptyBytes = new Uint8Array(0);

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
