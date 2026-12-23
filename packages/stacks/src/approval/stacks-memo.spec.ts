import { bytesToHex } from '@stacks/common';
import fc from 'fast-check';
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
});

describe('properties of generated memos', () => {
  const memoByte = fc.oneof(
    { arbitrary: fc.integer({ min: 0x21, max: 0x7e }), weight: 7 },
    { arbitrary: fc.constantFrom(0, 0x20), weight: 2 },
    { arbitrary: fc.integer({ min: 0, max: 0xff }), weight: 1 }
  );
  const memoBytes = fc
    .array(memoByte, { maxLength: memoByteLength, size: 'max' })
    .map(bytes => padded(Uint8Array.from(bytes)));
  const memoTexts = fc
    .record({
      words: fc.array(fc.stringMatching(/^[!-~]{1,4}$/), { minLength: 1, maxLength: 4 }),
      separators: fc.array(
        fc.constantFrom(' ', ' ', ' ', ' ', ' ', '  ', '\n', '\t', '\u{7f}', '\u{e9}'),
        { minLength: 3, maxLength: 3 }
      ),
      start: fc.constantFrom('', '', '', ' '),
      end: fc.constantFrom('', '', '', ' '),
    })
    .map(({ words, separators, start, end }) => {
      const used = separators.slice(0, words.length - 1);
      const inner = words.map((word, index) => `${word}${used[index] ?? ''}`).join('');
      return {
        text: `${start}${inner}${end}`,
        isWords: start === '' && end === '' && used.every(separator => separator === ' '),
      };
    });

  function withoutTrailingZeros(bytes: Uint8Array) {
    return bytesToHex(bytes).replace(/(00)+$/, '');
  }

  test('keeps every byte before the zero padding', () => {
    fc.assert(
      fc.property(memoBytes, bytes => {
        const memo = toStacksApprovalMemo(bytes);
        const shown = { none: '', text: '', bytes: '' };
        if (memo.kind === 'text') shown.text = bytesToHex(encode(memo.text));
        if (memo.kind === 'bytes') shown.bytes = memo.hex;
        expect(shown[memo.kind]).toEqual(withoutTrailingZeros(bytes));
        expect(memo.kind === 'none').toEqual(bytes.every(byte => byte === 0));
      })
    );
  });

  test('shows as text exactly the memos that are printable ASCII words with single spaces between them', () => {
    fc.assert(
      fc.property(memoTexts, ({ text, isWords }) => {
        const bytes = encode(text);
        expect(toStacksApprovalMemo(padded(bytes))).toEqual(
          isWords ? { kind: 'text', text } : { kind: 'bytes', hex: bytesToHex(bytes) }
        );
      }),
      { numRuns: 200 }
    );
  });
});
