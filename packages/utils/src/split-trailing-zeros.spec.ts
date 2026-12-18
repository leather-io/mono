import { describe, expect, test } from 'vitest';

import { splitTrailingZeros } from './split-trailing-zeros';

describe(splitTrailingZeros.name, () => {
  test('splits trailing zeros after significant decimals', () => {
    expect(splitTrailingZeros('1,000.003000')).toEqual({
      significant: '1,000.003',
      trailing: '000',
    });
  });

  test('moves the decimal point into the trailing part when all decimals are zero', () => {
    expect(splitTrailingZeros('250.000000')).toEqual({ significant: '250', trailing: '.000000' });
  });

  test('leaves a whole number alone', () => {
    expect(splitTrailingZeros('1000')).toEqual({ significant: '1000', trailing: '' });
  });

  test('leaves an amount without trailing zeros alone', () => {
    expect(splitTrailingZeros('0.00735')).toEqual({ significant: '0.00735', trailing: '' });
  });

  test('never leaves the significant part empty', () => {
    expect(splitTrailingZeros('.000')).toEqual({ significant: '.000', trailing: '' });
  });
});
