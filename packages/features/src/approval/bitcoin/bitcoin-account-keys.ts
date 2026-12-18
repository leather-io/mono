import { hexToBytes } from '@stacks/common';

import type { PsbtApprovalAccountKeys } from '@leather.io/bitcoin';
import { isEvenLengthHex } from '@leather.io/utils';

import type { BitcoinAccountKeys } from './bitcoin-psbt-approval.types';

function parseAccountKey(key: string | undefined) {
  if (key === undefined) return null;
  return isEvenLengthHex(key) ? hexToBytes(key.toLowerCase()) : undefined;
}

export function parseBitcoinAccountKeys(
  accountKeys: BitcoinAccountKeys
): PsbtApprovalAccountKeys | null {
  const nativeSegwit = parseAccountKey(accountKeys.nativeSegwit);
  const taproot = parseAccountKey(accountKeys.taproot);
  if (nativeSegwit === undefined || taproot === undefined) return null;
  return { nativeSegwit, taproot };
}

export function copyBitcoinAccountKeys({
  nativeSegwit,
  taproot,
}: BitcoinAccountKeys): BitcoinAccountKeys {
  return { nativeSegwit, taproot };
}
