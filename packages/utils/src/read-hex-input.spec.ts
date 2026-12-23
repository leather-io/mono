import { describe, expect, test } from 'vitest';

import { isEvenLengthHex, readHexInput } from './read-hex-input';

describe(readHexInput.name, () => {
  test('returns lower case hex without the prefix', () => {
    expect(readHexInput('0xAbCd', 2)).toEqual({ ok: true, hex: 'abcd' });
    expect(readHexInput('abcd', 2)).toEqual({ ok: true, hex: 'abcd' });
  });

  test.each([[null], [undefined], [5], [['ab']], [''], ['0x'], ['abc'], ['zz'], ['0x0xab']])(
    'rejects %j as not hex',
    input => {
      expect(readHexInput(input, 8)).toEqual({ ok: false, reason: 'not-hex' });
    }
  );

  test('rejects more bytes than the limit, before it looks at the digits', () => {
    expect(readHexInput('abcdef', 2)).toEqual({ ok: false, reason: 'too-large' });
    expect(readHexInput('0xzzzzzz', 2)).toEqual({ ok: false, reason: 'too-large' });
    expect(readHexInput('0xabcd', 2).ok).toEqual(true);
  });
});

describe(isEvenLengthHex.name, () => {
  test.each([['ab'], ['ABcd']])('accepts %j', text => {
    expect(isEvenLengthHex(text)).toEqual(true);
  });

  test.each([[''], ['a'], ['abc'], ['zz'], ['0xab']])('rejects %j', text => {
    expect(isEvenLengthHex(text)).toEqual(false);
  });
});
