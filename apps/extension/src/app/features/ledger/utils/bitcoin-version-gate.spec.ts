import { LedgerError } from '@zondax/ledger-stacks';

import { type BitcoinAppVersion } from './bitcoin-ledger-utils';
import {
  MINIMUM_BITCOIN_APP_VERSION,
  bitcoinVersionGate,
  validateBitcoinAppVersion,
} from './bitcoin-version-gate';
import { type StacksAppVersion } from './stacks-ledger-utils';

function makeBitcoinAppVersion(version: string, name = 'Bitcoin'): BitcoinAppVersion {
  return { name, version, chain: 'bitcoin' };
}

const stacksAppVersion: StacksAppVersion = {
  name: 'Stacks',
  chain: 'stacks',
  returnCode: LedgerError.NoErrors,
  errorMessage: 'No errors',
  testMode: false,
  deviceLocked: false,
  targetId: '',
  major: 0,
  minor: 1,
  patch: 0,
};

describe(validateBitcoinAppVersion.name, () => {
  test('rejects versions below the minimum', () => {
    expect(validateBitcoinAppVersion('2.5.9')).toEqual({
      meetsMinimum: false,
      currentVersion: '2.5.9',
    });
    expect(validateBitcoinAppVersion('2.4.1').meetsMinimum).toBe(false);
    expect(validateBitcoinAppVersion('1.6.3').meetsMinimum).toBe(false);
  });

  test('accepts the minimum version', () => {
    expect(validateBitcoinAppVersion('2.6.0')).toEqual({
      meetsMinimum: true,
      currentVersion: MINIMUM_BITCOIN_APP_VERSION,
    });
  });

  test('accepts versions above the minimum', () => {
    expect(validateBitcoinAppVersion('2.6.1').meetsMinimum).toBe(true);
    expect(validateBitcoinAppVersion('2.10.0').meetsMinimum).toBe(true);
    expect(validateBitcoinAppVersion('3.0.0').meetsMinimum).toBe(true);
  });

  test('rejects versions that cannot be parsed', () => {
    expect(validateBitcoinAppVersion('').meetsMinimum).toBe(false);
    expect(validateBitcoinAppVersion('unknown').meetsMinimum).toBe(false);
  });
});

describe(bitcoinVersionGate.name, () => {
  test('passes stacks app versions through without navigating', async () => {
    const toBitcoinAppOutdatedWarning = vi.fn();

    const passes = await bitcoinVersionGate({ toBitcoinAppOutdatedWarning })(stacksAppVersion);

    expect(passes).toBe(true);
    expect(toBitcoinAppOutdatedWarning).not.toHaveBeenCalled();
  });

  test('fails and navigates to the outdated app warning for versions below the minimum', async () => {
    const toBitcoinAppOutdatedWarning = vi.fn();

    const passes = await bitcoinVersionGate({ toBitcoinAppOutdatedWarning })(
      makeBitcoinAppVersion('2.5.9')
    );

    expect(passes).toBe(false);
    expect(toBitcoinAppOutdatedWarning).toHaveBeenCalledOnce();
    expect(toBitcoinAppOutdatedWarning).toHaveBeenCalledWith({
      currentVersion: '2.5.9',
      requiredVersion: MINIMUM_BITCOIN_APP_VERSION,
    });
  });

  test('passes bitcoin app versions at or above the minimum without navigating', async () => {
    const toBitcoinAppOutdatedWarning = vi.fn();
    const gate = bitcoinVersionGate({ toBitcoinAppOutdatedWarning });

    expect(await gate(makeBitcoinAppVersion('2.6.0'))).toBe(true);
    expect(await gate(makeBitcoinAppVersion('3.0.0'))).toBe(true);
    expect(toBitcoinAppOutdatedWarning).not.toHaveBeenCalled();
  });

  test('applies the same minimum to the Bitcoin Test app', async () => {
    const toBitcoinAppOutdatedWarning = vi.fn();
    const gate = bitcoinVersionGate({ toBitcoinAppOutdatedWarning });

    expect(await gate(makeBitcoinAppVersion('2.5.9', 'Bitcoin Test'))).toBe(false);
    expect(await gate(makeBitcoinAppVersion('2.6.0', 'Bitcoin Test'))).toBe(true);
    expect(toBitcoinAppOutdatedWarning).toHaveBeenCalledOnce();
  });
});
