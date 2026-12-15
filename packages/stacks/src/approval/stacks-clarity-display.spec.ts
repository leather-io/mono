import {
  ClarityType,
  type ClarityValue,
  bufferCV,
  contractPrincipalCV,
  falseCV,
  intCV,
  listCV,
  noneCV,
  responseErrorCV,
  responseOkCV,
  someCV,
  standardPrincipalCV,
  stringAsciiCV,
  stringUtf8CV,
  trueCV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import {
  escapeToPrintableAscii,
  findClarityValueProblem,
  isClarityContractName,
  isClarityName,
  toStacksApprovalClarityValue,
} from './stacks-clarity-display';

const address = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';

function nest(depth: number) {
  return Array.from({ length: depth }).reduce<ClarityValue>(value => listCV([value]), uintCV(1));
}

describe(escapeToPrintableAscii.name, () => {
  test('keeps printable ASCII', () => {
    expect(escapeToPrintableAscii('pay 5 STX')).toEqual('pay 5 STX');
  });

  test('escapes quotes and backslashes', () => {
    expect(escapeToPrintableAscii('a"b\\c')).toEqual('a\\"b\\\\c');
  });

  test('escapes every character outside printable ASCII', () => {
    expect(escapeToPrintableAscii('pay \u{202e}evil\n\u{e9}')).toEqual(
      'pay \\u{202e}evil\\u{a}\\u{e9}'
    );
  });
});

describe(toStacksApprovalClarityValue.name, () => {
  test.each<[string, ClarityValue, string]>([
    ['an int', intCV(-5), '-5'],
    ['a uint', uintCV(5), 'u5'],
    ['a buffer', bufferCV(new Uint8Array([1, 255])), '0x01ff'],
    ['true', trueCV(), 'true'],
    ['false', falseCV(), 'false'],
    ['a standard principal', standardPrincipalCV(address), `'${address}`],
    ['a contract principal', contractPrincipalCV(address, 'pool'), `'${address}.pool`],
    ['an ok response', responseOkCV(uintCV(1)), '(ok u1)'],
    ['an err response', responseErrorCV(uintCV(2)), '(err u2)'],
    ['none', noneCV(), 'none'],
    ['some', someCV(uintCV(3)), '(some u3)'],
    ['a list', listCV([uintCV(1), uintCV(2)]), '(list u1 u2)'],
    ['a tuple', tupleCV({ amount: uintCV(1) }), '(tuple (amount u1))'],
    ['an ASCII string', stringAsciiCV('hi'), '"hi"'],
    ['a UTF-8 string', stringUtf8CV('hi'), 'u"hi"'],
  ])('displays %s', (_label, value, display) => {
    expect(toStacksApprovalClarityValue(value)).toEqual({
      type: value.type,
      display,
    });
  });

  test('escapes a right-to-left override in a UTF-8 string', () => {
    expect(
      toStacksApprovalClarityValue(stringUtf8CV('pay \u{202e}evil\u{202c} ok')).display
    ).toEqual('u"pay \\u{202e}evil\\u{202c} ok"');
  });

  test('escapes newlines in an ASCII string', () => {
    expect(toStacksApprovalClarityValue(stringAsciiCV('a\nb')).display).toEqual('"a\\u{a}b"');
  });

  test('displays a long value in full', () => {
    const text = 'x'.repeat(2000);
    expect(toStacksApprovalClarityValue(stringAsciiCV(text)).display).toEqual(`"${text}"`);
  });

  test('displays every element of a long list', () => {
    const elements = Array.from({ length: 500 }, (_, index) => uintCV(index));
    expect(toStacksApprovalClarityValue(listCV(elements)).display).toEqual(
      `(list ${elements.map((_, index) => `u${index}`).join(' ')})`
    );
  });

  test('displays nesting the chain accepts in full', () => {
    expect(toStacksApprovalClarityValue(nest(31)).display).toEqual(
      `${'(list '.repeat(31)}u1${')'.repeat(31)}`
    );
  });
});

describe(isClarityContractName.name, () => {
  test.each(['token', 'pox-4', 'borrow_helper-v2-1', 'a'.repeat(40)])('accepts %s', name => {
    expect(isClarityContractName(name)).toBe(true);
  });

  test.each(['', 'abc.ef', '4token', 'tok\u{202e}abc', 'tr\nan', 'a b', 'a'.repeat(41)])(
    'rejects %j',
    name => {
      expect(isClarityContractName(name)).toBe(false);
    }
  );
});

describe(isClarityName.name, () => {
  test.each(['transfer', 'get-balance?', 'set!', '+', '<=', 'is-ok'])('accepts %s', name => {
    expect(isClarityName(name)).toBe(true);
  });

  test.each(['', 'tr\u{202e}an', 'a\nb', 'sB\u{336}TC', '9lives', 'a.b'])('rejects %j', name => {
    expect(isClarityName(name)).toBe(false);
  });
});

describe(findClarityValueProblem.name, () => {
  test('accepts nesting the chain accepts', () => {
    expect(findClarityValueProblem(nest(31))).toBeNull();
  });

  test.each([33, 600])('returns invalid-clarity-value for %i levels of nesting', depth => {
    expect(findClarityValueProblem(nest(depth))).toEqual('invalid-clarity-value');
  });

  test.each<[string, ClarityValue]>([
    ['a plain value', listCV([uintCV(1), contractPrincipalCV(address, 'pool')])],
    ['ASCII whitespace the node allows', stringAsciiCV('a\tb\nc\rd\fe')],
    ['a tuple with Clarity keys', tupleCV({ 'amount-in': uintCV(1) })],
  ])('accepts %s', (_label, value) => {
    expect(findClarityValueProblem(value)).toBeNull();
  });

  test.each<[string, ClarityValue]>([
    ['a principal name that reads as code', contractPrincipalCV(address, "x u1) (to 'SP0")],
    ['a principal name over 40 bytes', someCV(contractPrincipalCV(address, 'a'.repeat(41)))],
    [
      'a tuple key that reads as code',
      { type: ClarityType.Tuple, value: { 'a u1) (b': uintCV(2) } },
    ],
    ['a nested bad principal', responseOkCV(listCV([contractPrincipalCV(address, 'a b')]))],
  ])('returns invalid-name for %s', (_label, value) => {
    expect(findClarityValueProblem(value)).toEqual('invalid-name');
  });

  test.each(['a\u{1}b', 'a\u{7f}b', 'a\u{0}b'])(
    'returns invalid-clarity-value for ASCII %j',
    text => {
      expect(findClarityValueProblem(tupleCV({ memo: stringAsciiCV(text) }))).toEqual(
        'invalid-clarity-value'
      );
    }
  );
});
