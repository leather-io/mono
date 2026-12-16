import { shake256 } from '@noble/hashes/sha3';
import { hexToBytes } from '@noble/hashes/utils';
import { type PrivateKey } from '@stacks/common';
import { Cl, serializeCVBytes } from '@stacks/transactions';

import { signMessage } from '../message-signing';
import { createLmsPublicKey } from './lms';
import { bytesEqual } from './pq-vault-bytes';

const seedLength = 24;
const identifierLength = 16;
const seedSignatureLength = 64;

export const pqVaultSeedMessage = 'pqSTX';

export function makePqVaultDerivationPath(accountIndex: number, keyIndex: number) {
  return `m/5757'/20561'/0'/${accountIndex}'/${keyIndex}'`;
}

/**
 * Returns r || s of the seed signature, which with the public vault, chain and owner is all an
 * attacker needs to sign vault withdrawals. Keep it inside the wallet, and never return the key at
 * this path or the signature itself through any RPC method.
 */
export function signPqVaultSeedMessage(privateKey: PrivateKey) {
  const { signature } = signMessage(pqVaultSeedMessage, privateKey);
  return hexToBytes(signature).slice(0, seedSignatureLength);
}

interface DerivePqVaultKeyMaterialArgs {
  seedSignature: Uint8Array;
  chainId: number | bigint;
  vault: string;
  owner: string;
}

export function derivePqVaultKeyMaterial({
  seedSignature,
  chainId,
  vault,
  owner,
}: DerivePqVaultKeyMaterialArgs) {
  if (seedSignature.length !== seedSignatureLength)
    throw new Error(`Vault seed signature must be ${seedSignatureLength} bytes`);
  const input = serializeCVBytes(
    Cl.tuple({
      signature: Cl.buffer(seedSignature),
      chain: Cl.uint(chainId),
      vault: Cl.principal(vault),
      owner: Cl.principal(owner),
    })
  );
  const output = shake256(input, { dkLen: seedLength + identifierLength });
  return {
    seed: output.slice(0, seedLength),
    identifier: output.slice(seedLength),
  };
}

export function derivePqVaultPublicKey(args: DerivePqVaultKeyMaterialArgs) {
  return createLmsPublicKey(derivePqVaultKeyMaterial(args));
}

interface PreparePqVaultSigningArgs extends Omit<DerivePqVaultKeyMaterialArgs, 'seedSignature'> {
  /** Seed signature from the key at the vault's current `key-index`. */
  seedSignature: Uint8Array;
  /** Seed signature from the key at `key-index + 1`, when the action names a next key. */
  nextSeedSignature?: Uint8Array;
  /** The key the vault stores for `owner`, from `get-vault`. */
  registeredKey: Uint8Array;
}

/**
 * Derives the signing tree for the vault's current key and, optionally, the next key. Throws
 * unless the current tree builds `registeredKey`, and unless the next key differs from it, so a
 * wrong account, owner, network or key index fails here instead of reaching the vault.
 */
export function preparePqVaultSigning({
  seedSignature,
  nextSeedSignature,
  registeredKey,
  ...vault
}: PreparePqVaultSigningArgs) {
  const keyMaterial = derivePqVaultKeyMaterial({ seedSignature, ...vault });
  const publicKey = createLmsPublicKey(keyMaterial);
  if (!bytesEqual(publicKey, registeredKey))
    throw new Error('Derived vault key does not match the registered key');
  if (!nextSeedSignature) return { keyMaterial, publicKey };
  const nextPublicKey = derivePqVaultPublicKey({ seedSignature: nextSeedSignature, ...vault });
  if (bytesEqual(nextPublicKey, publicKey))
    throw new Error('Next vault key must differ from the registered key');
  return { keyMaterial, publicKey, nextPublicKey };
}
