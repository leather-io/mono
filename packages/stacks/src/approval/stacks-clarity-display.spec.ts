import {
  type ClarityValue,
  bufferCV,
  contractPrincipalCV,
  intCV,
  listCV,
  serializeCV,
  stringAsciiCV,
  stringUtf8CV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import {
  accountAddresses,
  amountArbitrary,
  badClarityNameArbitrary,
  badClarityValueArbitrary,
  badContractNameArbitrary,
  clarityNameArbitrary,
  clarityValueArbitrary,
  contractNameArbitrary,
  nestingArbitrary,
  parseClarityDisplay,
} from './stacks-approval-generators.test-utils';
import {
  escapeToPrintableAscii,
  findClarityValueProblem,
  isClarityContractName,
  isClarityName,
  toStacksApprovalClarityValue,
} from './stacks-clarity-display';

const address = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';

describe(escapeToPrintableAscii.name, () => {
  test('escapes every character outside printable ASCII', () => {
    expect(escapeToPrintableAscii('pay \u{202e}evil\n\u{e9}')).toEqual(
      'pay \\u{202e}evil\\u{a}\\u{e9}'
    );
  });
});

describe(toStacksApprovalClarityValue.name, () => {
  test.each<[string, ClarityValue, string]>([
    ['an int', intCV(-5), '-5'],
    ['a buffer', bufferCV(new Uint8Array([1, 255])), '0x01ff'],
    ['a contract principal', contractPrincipalCV(address, 'pool'), `'${address}.pool`],
    ['a tuple', tupleCV({ amount: uintCV(1) }), '(tuple (amount u1))'],
    ['a UTF-8 string', stringUtf8CV('pay \u{202e}evil'), 'u"pay \\u{202e}evil"'],
  ])('displays %s', (_label, value, display) => {
    expect(toStacksApprovalClarityValue(value)).toEqual({
      type: value.type,
      display,
    });
  });
});

describe('properties of generated Clarity values', () => {
  const maxAcceptedNesting = 32;
  const maxRefusedNesting = 92;
  const printableAscii = /^[\x20-\x7e]*$/;
  const addresses = [...accountAddresses.testnet, ...accountAddresses.mainnet];
  const anyValue = clarityValueArbitrary(addresses);
  const whitespaceText = fc
    .string({ unit: fc.constantFrom('a', ' ', '\t', '\n', '\r', '\f'), maxLength: 8 })
    .map(stringAsciiCV);
  const anyLeaf = fc.oneof(clarityValueArbitrary(addresses, 0), whitespaceText);
  const longValue = fc.oneof(
    fc.integer({ min: 1200, max: 2000 }).map(length => stringAsciiCV('x'.repeat(length))),
    fc.array(amountArbitrary.map(uintCV), { minLength: 150, maxLength: 300 }).map(listCV)
  );
  const acceptedNesting = fc.oneof(
    nestingArbitrary(0, maxAcceptedNesting),
    nestingArbitrary(maxAcceptedNesting, maxAcceptedNesting)
  );
  const refusedNesting = fc.oneof(
    nestingArbitrary(maxAcceptedNesting + 1, maxRefusedNesting),
    nestingArbitrary(maxAcceptedNesting + 1, maxAcceptedNesting + 1)
  );

  test('displays a value in printable ASCII that parses back to the same value', () => {
    const values = fc.oneof(
      { arbitrary: anyValue, weight: 9 },
      { arbitrary: longValue, weight: 1 }
    );
    fc.assert(
      fc.property(values, value => {
        const { type, display } = toStacksApprovalClarityValue(value);
        expect(type).toEqual(value.type);
        expect(display).toMatch(printableAscii);
        expect(serializeCV(parseClarityDisplay(display))).toEqual(serializeCV(value));
      }),
      { numRuns: 50 }
    );
  });

  test('accepts and displays in full any value nested as deep as the chain accepts', () => {
    fc.assert(
      fc.property(anyLeaf, acceptedNesting, (leaf, nest) => {
        const value = nest(leaf);
        const { display } = toStacksApprovalClarityValue(value);
        expect(findClarityValueProblem(value)).toBeNull();
        expect(serializeCV(parseClarityDisplay(display))).toEqual(serializeCV(value));
      }),
      { numRuns: 30 }
    );
  });

  test('refuses any value nested deeper than the chain accepts and still displays it', () => {
    fc.assert(
      fc.property(refusedNesting, nest => {
        const value = nest(uintCV(1));
        expect(findClarityValueProblem(value)).toEqual('invalid-clarity-value');
        expect(toStacksApprovalClarityValue(value).display).toMatch(printableAscii);
      }),
      { numRuns: 20 }
    );
  });

  test('accepts generated names and refuses them with a character outside the grammar or over the length limit', () => {
    fc.assert(
      fc.property(
        contractNameArbitrary,
        clarityNameArbitrary,
        badContractNameArbitrary,
        badClarityNameArbitrary,
        (contractName, name, badContractName, badName) => {
          expect(isClarityContractName(contractName)).toBe(true);
          expect(isClarityName(name)).toBe(true);
          expect(isClarityContractName(badContractName)).toBe(false);
          expect(isClarityName(badName)).toBe(false);
        }
      ),
      { numRuns: 50 }
    );
  });

  test('names the problem of a bad string, principal name or tuple key at any depth', () => {
    fc.assert(
      fc.property(badClarityValueArbitrary, ({ value, problem }) => {
        expect(findClarityValueProblem(value)).toEqual(problem);
      }),
      { numRuns: 50 }
    );
  });
});
