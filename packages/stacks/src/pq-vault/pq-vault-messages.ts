import { Cl, serializeCVBytes } from '@stacks/transactions';

import { isLmsPublicKey } from '@leather.io/crypto';

import { pqVaultTreeHeight } from './pq-vault-tree';

const stxAsset = 'stx';
const mainnetChainId = 1;
const mainnetPrefixes = ['SP', 'SM'];
const testnetPrefixes = ['ST', 'SN'];

interface PqVaultMessageBaseArgs {
  vault: string;
  chainId: number | bigint;
  owner: string;
  keyIndex: number | bigint;
}

interface CreatePqVaultWithdrawalMessageArgs extends PqVaultMessageBaseArgs {
  amount: number | bigint;
  recipient: string;
  nextKey?: Uint8Array;
}

interface CreatePqVaultRotationMessageArgs extends PqVaultMessageBaseArgs {
  nextKey: Uint8Array;
}

function assertVaultPublicKey(key: Uint8Array) {
  if (!isLmsPublicKey(key, pqVaultTreeHeight))
    throw new Error(
      `Vault public key must be a 48-byte SHA-256/192 W4 LMS public key of height ${pqVaultTreeHeight}`
    );
}

function assertPrincipalOnChain(principal: string, chainId: number | bigint) {
  const prefixes = BigInt(chainId) === BigInt(mainnetChainId) ? mainnetPrefixes : testnetPrefixes;
  if (!prefixes.includes(principal.slice(0, 2)))
    throw new Error(`Recipient ${principal} is not an address on chain ${chainId}`);
}

export function createPqVaultWithdrawalMessage({
  vault,
  chainId,
  owner,
  keyIndex,
  amount,
  recipient,
  nextKey,
}: CreatePqVaultWithdrawalMessageArgs) {
  if (nextKey) assertVaultPublicKey(nextKey);
  assertPrincipalOnChain(recipient, chainId);
  return serializeCVBytes(
    Cl.tuple({
      vault: Cl.principal(vault),
      chain: Cl.uint(chainId),
      owner: Cl.principal(owner),
      'key-index': Cl.uint(keyIndex),
      asset: Cl.stringAscii(stxAsset),
      token: Cl.none(),
      amount: Cl.uint(amount),
      recipient: Cl.principal(recipient),
      'next-key': nextKey ? Cl.some(Cl.buffer(nextKey)) : Cl.none(),
    })
  );
}

export function createPqVaultRotationMessage({
  vault,
  chainId,
  owner,
  keyIndex,
  nextKey,
}: CreatePqVaultRotationMessageArgs) {
  assertVaultPublicKey(nextKey);
  return serializeCVBytes(
    Cl.tuple({
      vault: Cl.principal(vault),
      chain: Cl.uint(chainId),
      owner: Cl.principal(owner),
      'key-index': Cl.uint(keyIndex),
      'next-key': Cl.buffer(nextKey),
    })
  );
}
