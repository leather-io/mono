import {
  AddressHashMode,
  AddressVersion,
  addressFromPublicKeys,
  addressToString,
  createStacksPublicKey,
} from '@stacks/transactions';

import type { NetworkModes } from '@leather.io/models';

import { parsePublicKeyHex } from './stacks-vault';

export const minStacksPolicyKeys = 2;
export const maxStacksPolicyKeys = 15;

const compressedKeyHexLength = 66;

export type StacksPolicyProblem = 'invalid-key' | 'repeated-key' | 'threshold-out-of-range';

export interface StacksPolicySigner {
  publicKey: string;
  isAccount: boolean;
}

export interface StacksPolicyReading {
  address: string | null;
  signers: StacksPolicySigner[];
  isAccountSigner: boolean;
  problems: StacksPolicyProblem[];
}

export interface ReadStacksPolicyForApprovalArgs {
  publicKeys: string[];
  threshold: number;
  mode: NetworkModes;
  accountPublicKey: string;
}

function toCompressedKey(publicKey: string) {
  const key = parsePublicKeyHex(publicKey);
  const isCompressed = key?.length === compressedKeyHexLength && key === publicKey.toLowerCase();
  return isCompressed ? key : null;
}

function deriveAddress(keys: string[], threshold: number, mode: NetworkModes) {
  const version =
    mode === 'mainnet' ? AddressVersion.MainnetMultiSig : AddressVersion.TestnetMultiSig;
  try {
    return addressToString(
      addressFromPublicKeys(
        version,
        AddressHashMode.P2SHNonSequential,
        threshold,
        keys.map(createStacksPublicKey)
      )
    );
  } catch {
    return null;
  }
}

export function readStacksPolicyForApproval({
  publicKeys,
  threshold,
  mode,
  accountPublicKey,
}: ReadStacksPolicyForApprovalArgs): StacksPolicyReading {
  const keys = publicKeys.map(toCompressedKey).filter(key => key !== null);
  const accountKey = parsePublicKeyHex(accountPublicKey);
  const problems: StacksPolicyProblem[] = [];
  const hasInvalidKey = keys.length !== publicKeys.length;
  const isThresholdInRange =
    Number.isSafeInteger(threshold) && threshold >= 1 && threshold <= publicKeys.length;
  if (hasInvalidKey) problems.push('invalid-key');
  if (new Set(keys).size !== keys.length) problems.push('repeated-key');
  if (!isThresholdInRange) problems.push('threshold-out-of-range');
  const isReadable = !hasInvalidKey && isThresholdInRange;
  return {
    address: isReadable ? deriveAddress(keys, threshold, mode) : null,
    signers: hasInvalidKey
      ? []
      : publicKeys.map((publicKey, index) => ({
          publicKey,
          isAccount: keys[index] === accountKey,
        })),
    isAccountSigner: accountKey !== null && keys.includes(accountKey),
    problems,
  };
}
