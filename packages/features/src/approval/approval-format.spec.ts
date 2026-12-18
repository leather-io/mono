import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { displayOrigin, splitTrailingZeros } from './approval-format';
import { originArbitrary } from './approval-generators.test-utils';

describe(displayOrigin.name, () => {
  test('drops a default port and lowercases the host', () => {
    expect(displayOrigin('https://LEATHER.io:443')).toEqual({
      ok: true,
      origin: 'leather.io',
      webOrigin: 'https://leather.io',
    });
  });
});

describe('properties of generated origins', () => {
  const httpScheme = 'http://';

  test('shows a web origin as its lowercase host and port, with the scheme only for http, and refuses anything else', () => {
    fc.assert(
      fc.property(originArbitrary, ({ origin, display }) => {
        expect(displayOrigin(origin)).toEqual(display);
      }),
      { numRuns: 150 }
    );
  });

  test('never shows an origin without its scheme unless it was given as https', () => {
    fc.assert(
      fc.property(originArbitrary, ({ origin }) => {
        const result = displayOrigin(origin);
        if (!result.ok || result.origin.startsWith(httpScheme)) return;
        expect(origin.toLowerCase().startsWith('https://')).toBe(true);
      })
    );
  });

  test('shows a displayed origin as itself again', () => {
    fc.assert(
      fc.property(originArbitrary, ({ origin }) => {
        const result = displayOrigin(origin);
        if (!result.ok) return;
        const shown = result.origin.startsWith(httpScheme)
          ? result.origin
          : `https://${result.origin}`;
        expect(displayOrigin(shown)).toEqual(result);
      })
    );
  });

  test('keeps a full origin with its scheme that displays as the same origin again', () => {
    fc.assert(
      fc.property(originArbitrary, ({ origin }) => {
        const result = displayOrigin(origin);
        if (!result.ok) return;
        expect(result.webOrigin).toMatch(/^https?:\/\//);
        expect(displayOrigin(result.webOrigin)).toEqual(result);
      })
    );
  });
});

describe(splitTrailingZeros.name, () => {
  test('splits trailing zeros after significant decimals', () => {
    expect(splitTrailingZeros('1,000.003000')).toEqual({
      significant: '1,000.003',
      trailing: '000',
    });
  });
});

describe('properties of generated amounts', () => {
  const units = fc.stringMatching(/^[0-9,]{0,6}[0-9]$/);
  const decimals = fc.stringMatching(/^([0-9]{0,5}[1-9])?$/);
  const zeros = fc.nat({ max: 6 }).map(count => '0'.repeat(count));
  const splitAmounts = fc.tuple(units, decimals, zeros).map(([whole, fraction, trailing]) => {
    const amount = `${whole}.${fraction}${trailing}`;
    if (trailing === '') return { amount, significant: amount, trailing };
    if (fraction === '') return { amount, significant: whole, trailing: `.${trailing}` };
    return { amount, significant: `${whole}.${fraction}`, trailing };
  });
  const unsplitAmounts = fc
    .oneof(
      fc.stringMatching(/^[0-9,]{0,8}$/),
      fc.tuple(fc.constantFrom('', ',', 'x', '1.'), zeros).map(parts => parts.join('.')),
      fc
        .tuple(units, decimals, zeros)
        .map(([whole, fraction, end]) => `${whole}.${fraction},${end}`)
    )
    .map(amount => ({ amount, significant: amount, trailing: '' }));

  test('splits off exactly the zeros that end the decimals, with the point when no decimal is left, and nothing else', () => {
    fc.assert(
      fc.property(fc.oneof(splitAmounts, unsplitAmounts), ({ amount, ...expected }) => {
        expect(splitTrailingZeros(amount)).toEqual(expected);
      }),
      { numRuns: 150 }
    );
  });
});
