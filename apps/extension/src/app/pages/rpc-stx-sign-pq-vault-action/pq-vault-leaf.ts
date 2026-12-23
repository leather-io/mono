import { pqVaultLastLeaf } from '@leather.io/stacks';

import { PqVaultActionRefusal, pqVaultRefusalMessages } from './pq-vault-refusal';

export const pqVaultFunctionNames = {
  register: 'register',
  withdrawStx: 'withdraw-stx',
  rotateKey: 'rotate-key',
} as const;

export type PqVaultCallStatus = 'success' | 'failed' | 'pending' | 'dropped';

export interface PqVaultCall {
  txid: string;
  functionName: string;
  status: PqVaultCallStatus;
  leaf?: number;
  key?: Uint8Array;
  nextKey?: Uint8Array;
}

type PqVaultSigningAction = 'withdraw-stx' | 'rotate-key';

const maxLeavesLeftWithoutNextKey = 10;

interface ChoosePqVaultLeafArgs {
  vaultLeaf: number;
  calls: PqVaultCall[];
  action: PqVaultSigningAction;
}

interface PqVaultLeafChoice {
  leaf: number;
  repeatedRotationNextKey?: Uint8Array;
}

export function bytesEqual(a: Uint8Array, b: Uint8Array) {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

function findRepeatableRotationNextKey(callsAtLastLeaf: PqVaultCall[]) {
  const [first] = callsAtLastLeaf;
  if (!first?.nextKey) return undefined;
  const firstNextKey = first.nextKey;
  const isSameRotation = callsAtLastLeaf.every(
    call =>
      call.functionName === pqVaultFunctionNames.rotateKey &&
      call.nextKey !== undefined &&
      bytesEqual(call.nextKey, firstNextKey)
  );
  return isSameRotation ? firstNextKey : undefined;
}

export function choosePqVaultLeaf({
  vaultLeaf,
  calls,
  action,
}: ChoosePqVaultLeafArgs): PqVaultLeafChoice {
  const broadcastLeaves = calls.flatMap(call => (call.leaf === undefined ? [] : [call.leaf]));
  const highestBroadcastLeaf = Math.max(-1, ...broadcastLeaves);

  if (
    action === pqVaultFunctionNames.rotateKey &&
    highestBroadcastLeaf === pqVaultLastLeaf &&
    vaultLeaf <= pqVaultLastLeaf
  ) {
    const repeatedRotationNextKey = findRepeatableRotationNextKey(
      calls.filter(call => call.leaf === pqVaultLastLeaf)
    );
    if (repeatedRotationNextKey) return { leaf: pqVaultLastLeaf, repeatedRotationNextKey };
  }

  const leaf = Math.max(vaultLeaf, highestBroadcastLeaf + 1);
  if (leaf > pqVaultLastLeaf) throw new PqVaultActionRefusal(pqVaultRefusalMessages.noLeafLeft);
  if (leaf === pqVaultLastLeaf && action === pqVaultFunctionNames.withdrawStx)
    throw new PqVaultActionRefusal(pqVaultRefusalMessages.rotateFirst);
  return { leaf };
}

function pqVaultLeavesLeft(leaf: number) {
  return pqVaultLastLeaf + 1 - leaf;
}

export function shouldNamePqVaultNextKey(action: PqVaultSigningAction, leaf: number) {
  return (
    action === pqVaultFunctionNames.rotateKey ||
    pqVaultLeavesLeft(leaf) <= maxLeavesLeftWithoutNextKey
  );
}
