import { shake256 } from '@noble/hashes/sha3';
import { hexToBytes } from '@noble/hashes/utils';
import { type PrivateKey } from '@stacks/common';
import { Cl, serializeCVBytes } from '@stacks/transactions';

import { signMessage } from '../message-signing';
import { createLmsPublicKey } from './lms';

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
  return createLmsPublicKey(derivePqVaultKeyMaterial(args));
}
