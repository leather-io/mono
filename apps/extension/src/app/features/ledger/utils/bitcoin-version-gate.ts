import { compare, validate } from 'compare-versions';

import { type BitcoinAppVersion } from './bitcoin-ledger-utils';
import { type StacksAppVersion } from './stacks-ledger-utils';

export const MINIMUM_BITCOIN_APP_VERSION = '2.6.0';

interface BitcoinVersionCheckResult {
  meetsMinimum: boolean;
  currentVersion: string;
}
export function validateBitcoinAppVersion(currentVersion: string): BitcoinVersionCheckResult {
  const meetsMinimum =
    validate(currentVersion) && compare(currentVersion, MINIMUM_BITCOIN_APP_VERSION, '>=');

  return { meetsMinimum, currentVersion };
}

interface BitcoinVersionGateNavigate {
  toBitcoinAppOutdatedWarning(versionInfo: {
    currentVersion: string;
    requiredVersion: string;
  }): void;
}

export function bitcoinVersionGate(ledgerNavigate: BitcoinVersionGateNavigate) {
  return (appVersion: StacksAppVersion | BitcoinAppVersion): Promise<boolean> => {
    if (appVersion.chain !== 'bitcoin') return Promise.resolve(true);

    const { meetsMinimum, currentVersion } = validateBitcoinAppVersion(appVersion.version);
    if (!meetsMinimum) {
      ledgerNavigate.toBitcoinAppOutdatedWarning({
        currentVersion,
        requiredVersion: MINIMUM_BITCOIN_APP_VERSION,
      });
      return Promise.resolve(false);
    }

    return Promise.resolve(true);
  };
}
