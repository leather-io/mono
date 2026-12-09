import { bytesToHex } from '@stacks/common';

import type { StacksApprovalMemo } from './stacks-transaction-approval.types';

const printableAsciiWords = /^[\x21-\x7e]+( [\x21-\x7e]+)*$/;

function trimTrailingZeroBytes(bytes: Uint8Array) {
  const length = bytes.reduce((end, byte, index) => (byte === 0 ? end : index + 1), 0);
  return bytes.slice(0, length);
}

export function toStacksApprovalMemo(memoBytes: Uint8Array): StacksApprovalMemo {
  const trimmed = trimTrailingZeroBytes(memoBytes);
  if (trimmed.length === 0) return { kind: 'none' };
  const text = String.fromCharCode(...trimmed);
  if (!printableAsciiWords.test(text)) return { kind: 'bytes', hex: bytesToHex(trimmed) };
  return { kind: 'text', text };
}
