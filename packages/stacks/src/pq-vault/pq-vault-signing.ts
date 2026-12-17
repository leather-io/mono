import { signLmsMessage } from '@leather.io/crypto';

import { type PreparePqVaultSigningArgs, preparePqVaultSigning } from './pq-vault-derivation';
import { createPqVaultRotationMessage, createPqVaultWithdrawalMessage } from './pq-vault-messages';
import { pqVaultLastLeaf, pqVaultTreeHeight } from './pq-vault-tree';

interface SignPqVaultActionBaseArgs extends PreparePqVaultSigningArgs {
  keyIndex: number | bigint;
  leaf: number;
}

interface SignPqVaultWithdrawalArgs extends SignPqVaultActionBaseArgs {
  amount: number | bigint;
  recipient: string;
}

interface SignPqVaultRotationArgs extends SignPqVaultActionBaseArgs {
  nextSeedSignature: Uint8Array;
}

export function signPqVaultWithdrawal({
  keyIndex,
  leaf,
  amount,
  recipient,
  ...signingArgs
}: SignPqVaultWithdrawalArgs) {
  if (leaf === pqVaultLastLeaf)
    throw new Error(`Vault leaf ${pqVaultLastLeaf} is reserved for a key rotation`);
  const { keyMaterial, publicKey, nextPublicKey } = preparePqVaultSigning(signingArgs);
  const message = createPqVaultWithdrawalMessage({
    vault: signingArgs.vault,
    chainId: signingArgs.chainId,
    owner: signingArgs.owner,
    keyIndex,
    amount,
    recipient,
    nextKey: nextPublicKey,
  });
  const signature = signLmsMessage({
    ...keyMaterial,
    height: pqVaultTreeHeight,
    leaf,
    message,
    publicKey,
  });
  return { signature, nextKey: nextPublicKey };
}

export function signPqVaultRotation({ keyIndex, leaf, ...signingArgs }: SignPqVaultRotationArgs) {
  const { keyMaterial, publicKey, nextPublicKey } = preparePqVaultSigning(signingArgs);
  if (!nextPublicKey) throw new Error('Vault rotation needs the next key');
  const message = createPqVaultRotationMessage({
    vault: signingArgs.vault,
    chainId: signingArgs.chainId,
    owner: signingArgs.owner,
    keyIndex,
    nextKey: nextPublicKey,
  });
  const signature = signLmsMessage({
    ...keyMaterial,
    height: pqVaultTreeHeight,
    leaf,
    message,
    publicKey,
  });
  return { signature, nextKey: nextPublicKey };
}
