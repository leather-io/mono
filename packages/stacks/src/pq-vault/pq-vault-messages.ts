import { Cl, serializeCVBytes } from '@stacks/transactions';

const vaultPublicKeyLength = 48;
const stxAsset = 'stx';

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
  if (key.length !== vaultPublicKeyLength)
    throw new Error(`Vault public key must be ${vaultPublicKeyLength} bytes`);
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
