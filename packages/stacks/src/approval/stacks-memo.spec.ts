import { bytesToHex } from '@stacks/common';
import { describe, expect, test } from 'vitest';

import { toStacksApprovalMemo } from './stacks-memo';

const memoByteLength = 34;

function padded(bytes: Uint8Array) {
  const memo = new Uint8Array(memoByteLength);
  memo.set(bytes);
  return memo;
}

function encode(text: string) {
  return new TextEncoder().encode(text);
}

describe(toStacksApprovalMemo.name, () => {
  test('keeps a plain ASCII tag unchanged', () => {
    expect(toStacksApprovalMemo(padded(encode('104829')))).toEqual({
      kind: 'text',
      text: '104829',
    });
  });

  test('keeps single inner spaces', () => {
    expect(toStacksApprovalMemo(padded(encode('rent for may')))).toEqual({
      kind: 'text',
      text: 'rent for may',
    });
  });

  test('reads an all-zero memo as none', () => {
    expect(toStacksApprovalMemo(new Uint8Array(memoByteLength))).toEqual({ kind: 'none' });
  });

  test('reads a tag with an inner zero byte as bytes', () => {
    expect(toStacksApprovalMemo(padded(new Uint8Array([0x31, 0x32, 0x00, 0x33, 0x34])))).toEqual({
      kind: 'bytes',
      hex: '3132003334',
    });
  });

  test('reads invalid UTF-8 as bytes', () => {
    expect(toStacksApprovalMemo(padded(new Uint8Array([0xff, 0xfe, 0x61])))).toEqual({
      kind: 'bytes',
      hex: 'fffe61',
    });
  });

  test.each([
    ['a zero-width space', '12\u{200b}34'],
    ['a leading byte-order mark', '\u{feff}1234'],
    ['a right-to-left override', 'ab\u{202e}cd'],
    ['a Hangul filler', '12345\u{3164}'],
    ['a braille blank', '12345\u{2800}'],
    ['a combining strike-through', '12345\u{336}'],
    ['a variation selector', '12345\u{fe0f}'],
    ['a non-breaking space', '123\u{a0}45'],
    ['ideographic spaces', '\u{3000}\u{3000}'],
    ['fullwidth digits', '\u{ff11}\u{ff12}\u{ff13}'],
    ['accented letters', 'caf\u{e9}'],
    ['CJK text', '\u{6771}\u{4eac}'],
    ['a leading space', ' 12345'],
    ['a trailing space', '12345 '],
    ['a double inner space', '123  45'],
    ['a newline', '123\n45'],
  ])('reads a memo with %s as bytes', (_label, text) => {
    const bytes = encode(text);
    expect(toStacksApprovalMemo(padded(bytes))).toEqual({ kind: 'bytes', hex: bytesToHex(bytes) });
  });
});
