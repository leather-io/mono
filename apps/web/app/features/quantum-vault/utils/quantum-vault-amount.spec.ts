import {
  checkStxAmount,
  formatStxAmount,
  getMaxDepositMicroStx,
  isMainnetAddress,
  isTestnetPrincipal,
} from './quantum-vault-amount';

const balanceMicroStx = 12_500_000n;

describe(checkStxAmount.name, () => {
  test.each([
    ['', 'Enter an amount.'],
    ['1,5', 'Enter the amount as a plain number, such as 0.5.'],
    ['1e3', 'Enter the amount as a plain number, such as 0.5.'],
    ['0.0000001', 'STX has 6 decimals.'],
    ['0', 'Enter an amount above zero.'],
    ['13', 'You have 12.5 available STX.'],
  ])('rejects %j', (input, message) => {
    expect(checkStxAmount({ input, balanceMicroStx, kind: 'available' })).toEqual({
      status: 'invalid',
      message,
    });
  });

  test('accepts an amount up to the balance in micro-STX', () => {
    expect(checkStxAmount({ input: '0.5', balanceMicroStx, kind: 'vaulted' })).toEqual({
      status: 'valid',
      microStx: 500_000n,
    });
    expect(checkStxAmount({ input: '12.5', balanceMicroStx, kind: 'vaulted' })).toEqual({
      status: 'valid',
      microStx: balanceMicroStx,
    });
  });

  test('cannot check an amount against a balance that failed to load', () => {
    expect(checkStxAmount({ input: '1', balanceMicroStx: null, kind: 'vaulted' })).toEqual({
      status: 'invalid',
      message: 'Your vaulted STX could not be read, so the amount cannot be checked.',
    });
  });
});

describe(getMaxDepositMicroStx.name, () => {
  test('leaves 0.5 STX for fees and never goes below zero', () => {
    expect(getMaxDepositMicroStx(balanceMicroStx)).toBe(12_000_000n);
    expect(getMaxDepositMicroStx(100_000n)).toBe(0n);
  });
});

describe(formatStxAmount.name, () => {
  test('formats micro-STX as STX without trailing zeros', () => {
    expect(formatStxAmount(1_234_500_000n)).toBe('1,234.5');
    expect(formatStxAmount(1n)).toBe('0.000001');
  });
});

describe(isTestnetPrincipal.name, () => {
  test('accepts testnet standard and contract principals', () => {
    expect(isTestnetPrincipal('ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5')).toBe(true);
    expect(isTestnetPrincipal('ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80.pqstx')).toBe(true);
  });

  test('rejects mainnet and malformed addresses', () => {
    expect(isTestnetPrincipal('SP32YZPY7SEF52D2R4AD103SCDP4E7ATVBF1CTEST')).toBe(false);
    expect(isTestnetPrincipal('ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD')).toBe(false);
    expect(isTestnetPrincipal('')).toBe(false);
  });
});

describe(isMainnetAddress.name, () => {
  test('recognises SP and SM addresses', () => {
    expect(isMainnetAddress('SP32YZPY7SEF52D2R4AD103SCDP4E7ATVBF1CTEST')).toBe(true);
    expect(isMainnetAddress('ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5')).toBe(false);
  });
});
