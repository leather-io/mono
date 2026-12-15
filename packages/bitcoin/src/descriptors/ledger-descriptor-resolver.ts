import { type KeyInfo } from '@bitcoinerlab/descriptors-core';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex } from '@noble/hashes/utils';
import { createBase58check } from '@scure/base';
import { Psbt } from 'bitcoinjs-lib';

import { deriveKeychainFromXpub } from '@leather.io/crypto';

import {
  type AccountDescriptorKey,
  type CompiledWshDescriptor,
  compileWshDescriptor,
  stripDescriptorChecksum,
} from './wsh-descriptor';

const base58check = createBase58check(sha256);

type GlobalXpub = NonNullable<Psbt['data']['globalMap']['globalXpub']>[number];
type RawPublicKey = KeyInfo & { pubkey: Uint8Array };

export interface ResolveLedgerSignableDescriptorArgs {
  descriptor: string;
  psbt: Uint8Array;
  inputIndexes: number[];
  accountKey: AccountDescriptorKey['key'];
  compiled?: CompiledWshDescriptor;
  maxKeyDerivations?: number;
}

function assertRawPublicKey(key: KeyInfo): asserts key is RawPublicKey {
  if (!key.pubkey) throw new Error('Descriptor key has no public key');
}

function getForeignRawPublicKeys(keys: KeyInfo[], accountKey: RawPublicKey): RawPublicKey[] {
  const accountPublicKey = bytesToHex(accountKey.pubkey);
  return keys
    .filter(key => !key.bip32 && !!key.pubkey && bytesToHex(key.pubkey) !== accountPublicKey)
    .map(key => {
      assertRawPublicKey(key);
      return key;
    });
}

function resolveKeyExpression(
  globalXpub: GlobalXpub,
  path: string,
  publicKey: string
): string | null {
  const keyPath = path.slice(globalXpub.path.length);
  try {
    const xpub = base58check.encode(globalXpub.extendedPubkey);
    const derivedKeychain = deriveKeychainFromXpub(xpub).derive(`m${keyPath}`);
    if (!derivedKeychain.publicKey || bytesToHex(derivedKeychain.publicKey) !== publicKey)
      return null;
    return xpub + keyPath;
  } catch {
    return null;
  }
}

function compilesToSameScripts(descriptor: string, compiled: CompiledWshDescriptor): boolean {
  try {
    const resolved = compileWshDescriptor(descriptor);
    return (
      bytesToHex(resolved.scriptPubKey) === bytesToHex(compiled.scriptPubKey) &&
      bytesToHex(resolved.witnessScript) === bytesToHex(compiled.witnessScript)
    );
  } catch {
    return false;
  }
}

interface KeyDerivationBudget {
  left: number;
}

function findKeyExpression(
  globalXpubs: GlobalXpub[],
  paths: string[],
  publicKey: string,
  budget: KeyDerivationBudget
): string | null {
  for (const path of paths) {
    for (const globalXpub of globalXpubs) {
      if (!path.startsWith(`${globalXpub.path}/`)) continue;
      if (budget.left <= 0) return null;
      budget.left -= 1;
      const keyExpression = resolveKeyExpression(globalXpub, path, publicKey);
      if (keyExpression) return keyExpression;
    }
  }
  return null;
}

export function resolveLedgerSignableDescriptor({
  descriptor,
  psbt: rawPsbt,
  inputIndexes,
  accountKey,
  compiled = compileWshDescriptor(descriptor),
  maxKeyDerivations = Number.POSITIVE_INFINITY,
}: ResolveLedgerSignableDescriptorArgs): string | null {
  const foreignKeys = getForeignRawPublicKeys(compiled.keys, accountKey);
  if (!foreignKeys.length) return descriptor;

  const psbt = Psbt.fromBuffer(rawPsbt);
  const globalXpubs = psbt.data.globalMap.globalXpub ?? [];
  const derivations = inputIndexes.flatMap(index => psbt.data.inputs[index]?.bip32Derivation ?? []);
  const budget: KeyDerivationBudget = { left: maxKeyDerivations };

  const resolvedDescriptor = foreignKeys.reduce<string | null>((current, rawKey) => {
    if (current === null) return null;
    const publicKey = bytesToHex(rawKey.pubkey);
    const paths = [
      ...new Set(
        derivations
          .filter(derivation => bytesToHex(derivation.pubkey) === publicKey)
          .map(derivation => derivation.path)
      ),
    ];
    const keyExpression = findKeyExpression(globalXpubs, paths, publicKey, budget);
    return keyExpression ? current.replaceAll(rawKey.keyExpression, keyExpression) : null;
  }, stripDescriptorChecksum(descriptor));

  if (!resolvedDescriptor || !compilesToSameScripts(resolvedDescriptor, compiled)) return null;
  return resolvedDescriptor;
}
