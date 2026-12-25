import { shake256 } from '@noble/hashes/sha3';
import { hexToBytes } from '@noble/hashes/utils';
import { type PrivateKey } from '@stacks/common';
import { Cl, serializeCVBytes } from '@stacks/transactions';

import { createLmsPublicKey, createLmsSigner } from '@leather.io/crypto';

import { signMessage } from '../message-signing';
import { bytesEqual } from './pq-vault-bytes';
import { pqVaultTreeHeight } from './pq-vault-tree';

const seedLength = 24;
const identifierLength = 16;
const seedSignatureLength = 64;

export const pqVaultSeedMessage = 'pqSTX';

export function makePqVaultDerivationPath(accountIndex: number, keyIndex: number) {
  return `m/5757'/20561'/0'/${accountIndex}'/${keyIndex}'`;
}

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
  return createLmsPublicKey({ ...derivePqVaultKeyMaterial(args), height: pqVaultTreeHeight });
}

export interface PreparePqVaultSigningArgs
  extends Omit<DerivePqVaultKeyMaterialArgs, 'seedSignature'> {
  seedSignature: Uint8Array;
  nextSeedSignature?: Uint8Array;
  registeredKey: Uint8Array;
}

export function preparePqVaultSigning({
  seedSignature,
  nextSeedSignature,
  registeredKey,
  ...vault
}: PreparePqVaultSigningArgs) {
  const signer = createLmsSigner({
    ...derivePqVaultKeyMaterial({ seedSignature, ...vault }),
    height: pqVaultTreeHeight,
  });
  const { publicKey } = signer;
  if (!bytesEqual(publicKey, registeredKey))
    throw new Error('Derived vault key does not match the registered key');
  if (!nextSeedSignature) return { signer, publicKey };
  const nextPublicKey = derivePqVaultPublicKey({ seedSignature: nextSeedSignature, ...vault });
  if (bytesEqual(nextPublicKey, publicKey))
    throw new Error('Next vault key must differ from the registered key');
  return { signer, publicKey, nextPublicKey };
}
