import { bytesToHex } from '@noble/hashes/utils';

import { verifyLmsSignature } from '@leather.io/crypto';
import { type StxSignPqVaultActionRequestParams } from '@leather.io/rpc';
import {
  createPqVaultRotationMessage,
  createPqVaultWithdrawalMessage,
  derivePqVaultPublicKey,
  isValidAddressChain,
  signPqVaultRotation,
  signPqVaultWithdrawal,
} from '@leather.io/stacks';

import { type PqVaultCalls, type PqVaultState } from './pq-vault-chain';
import { type PqVaultContract } from './pq-vault-contract';
import {
  bytesEqual,
  choosePqVaultLeaf,
  pqVaultFunctionNames,
  shouldNamePqVaultNextKey,
} from './pq-vault-leaf';
import { PqVaultActionRefusal, pqVaultRefusalMessages } from './pq-vault-refusal';

type PqVaultActionResult = { key: string } | { signature: string; nextKey?: string };

interface SignPqVaultActionArgs {
  params: StxSignPqVaultActionRequestParams;
  contract: PqVaultContract;
  owner: string;
  readVault(): Promise<PqVaultState | null>;
  readVaultCalls(vaultKey: Uint8Array): Promise<PqVaultCalls>;
  signSeedMessages(keyIndexes: number[]): Promise<Uint8Array[]> | Uint8Array[];
}

async function readOrRefuse<T>(
  read: () => Promise<T>,
  message: (typeof pqVaultRefusalMessages)['vaultUnreadable' | 'callsUnreadable']
) {
  try {
    return await read();
  } catch {
    throw new PqVaultActionRefusal(message);
  }
}

interface PqVaultArgs {
  chainId: number;
  vault: string;
  owner: string;
}

interface PqVaultSigningArgs extends PqVaultArgs {
  seedSignature: Uint8Array;
  nextSeedSignature?: Uint8Array;
  registeredKey: Uint8Array;
  keyIndex: number;
  leaf: number;
}

interface SignVaultMessageArgs {
  params: Exclude<StxSignPqVaultActionRequestParams, { action: 'register' }>;
  vaultArgs: PqVaultArgs;
  signingArgs: PqVaultSigningArgs;
}

function signVaultMessage({ params, vaultArgs, signingArgs }: SignVaultMessageArgs) {
  const { keyIndex, nextSeedSignature } = signingArgs;
  if (params.action === pqVaultFunctionNames.withdrawStx) {
    const { amount, recipient } = params;
    const { signature, nextKey } = signPqVaultWithdrawal({ ...signingArgs, amount, recipient });
    const message = createPqVaultWithdrawalMessage({
      ...vaultArgs,
      keyIndex,
      amount,
      recipient,
      nextKey,
    });
    return { signature, nextKey, message };
  }
  if (!nextSeedSignature) throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
  const { signature, nextKey } = signPqVaultRotation({ ...signingArgs, nextSeedSignature });
  const message = createPqVaultRotationMessage({ ...vaultArgs, keyIndex, nextKey });
  return { signature, nextKey, message };
}

export async function signPqVaultAction({
  params,
  contract,
  owner,
  readVault,
  readVaultCalls,
  signSeedMessages,
}: SignPqVaultActionArgs): Promise<PqVaultActionResult> {
  if (
    params.action === pqVaultFunctionNames.withdrawStx &&
    !isValidAddressChain(params.recipient, contract.chainId)
  )
    throw new PqVaultActionRefusal(pqVaultRefusalMessages.recipientNotTestnet);

  const vaultArgs: PqVaultArgs = { chainId: contract.chainId, vault: contract.principal, owner };
  const vault = await readOrRefuse(readVault, pqVaultRefusalMessages.vaultUnreadable);

  async function signSeeds(keyIndexes: number[]) {
    const seedSignatures = await signSeedMessages(keyIndexes);
    if (seedSignatures.length !== keyIndexes.length)
      throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
    return seedSignatures;
  }

  if (params.action === pqVaultFunctionNames.register) {
    const [seedSignature] = await signSeeds([vault?.keyIndex ?? 0]);
    return { key: bytesToHex(derivePqVaultPublicKey({ seedSignature, ...vaultArgs })) };
  }

  if (!vault) throw new PqVaultActionRefusal(pqVaultRefusalMessages.noVault);

  const { hasPendingCall, calls } = await readOrRefuse(
    () => readVaultCalls(vault.key),
    pqVaultRefusalMessages.callsUnreadable
  );
  if (hasPendingCall) throw new PqVaultActionRefusal(pqVaultRefusalMessages.callPending);

  const { leaf, repeatedRotationNextKey } = choosePqVaultLeaf({
    vaultLeaf: vault.leaf,
    calls,
    action: params.action,
  });
  const seedSignatures = await signSeeds(
    shouldNamePqVaultNextKey(params.action, leaf)
      ? [vault.keyIndex, vault.keyIndex + 1]
      : [vault.keyIndex]
  );
  const [seedSignature] = seedSignatures;
  const nextSeedSignature: Uint8Array | undefined = seedSignatures[1];

  if (!bytesEqual(derivePqVaultPublicKey({ seedSignature, ...vaultArgs }), vault.key))
    throw new PqVaultActionRefusal(pqVaultRefusalMessages.keyMismatch);

  if (
    repeatedRotationNextKey &&
    (!nextSeedSignature ||
      !bytesEqual(
        derivePqVaultPublicKey({ seedSignature: nextSeedSignature, ...vaultArgs }),
        repeatedRotationNextKey
      ))
  )
    throw new PqVaultActionRefusal(pqVaultRefusalMessages.noLeafLeft);

  const { signature, nextKey, message } = signVaultMessage({
    params,
    vaultArgs,
    signingArgs: {
      ...vaultArgs,
      seedSignature,
      nextSeedSignature,
      registeredKey: vault.key,
      keyIndex: vault.keyIndex,
      leaf,
    },
  });

  const verification = verifyLmsSignature({ publicKey: vault.key, message, signature });
  if (verification?.leaf !== leaf)
    throw new PqVaultActionRefusal(pqVaultRefusalMessages.signatureInvalid);

  return {
    signature: bytesToHex(signature),
    ...(nextKey ? { nextKey: bytesToHex(nextKey) } : {}),
  };
}
