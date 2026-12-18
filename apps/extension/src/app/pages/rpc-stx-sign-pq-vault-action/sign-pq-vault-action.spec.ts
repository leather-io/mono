import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { describe, expect, test, vi } from 'vitest';

import { deriveRootKeychainFromMnemonicSync, verifyLmsSignature } from '@leather.io/crypto';
import { ChainId, WalletDefaultNetworkConfigurationIds } from '@leather.io/models';
import { type StxSignPqVaultActionRequestParams } from '@leather.io/rpc';
import {
  createPqVaultRotationMessage,
  createPqVaultWithdrawalMessage,
  derivePqVaultPublicKey,
  makePqVaultDerivationPath,
  signPqVaultSeedMessage,
} from '@leather.io/stacks';

import { type PqVaultCalls, type PqVaultState } from './pq-vault-chain';
import { getPqVaultContract } from './pq-vault-contract';
import { type PqVaultCall } from './pq-vault-leaf';
import { pqVaultRefusalMessages } from './pq-vault-refusal';
import { signPqVaultAction } from './sign-pq-vault-action';

const mnemonic =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const accountIndex = 0;
const amount = 2500000;
const recipient = 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG';

function getTestContract() {
  const contract = getPqVaultContract(
    WalletDefaultNetworkConfigurationIds.primaryTestnet,
    ChainId.Testnet
  );
  if (!contract) throw new Error('Expected the pinned vault contract');
  return contract;
}

const contract = getTestContract();
const rootKeychain = deriveRootKeychainFromMnemonicSync(mnemonic);

function seedSignatureAt(keyIndex: number) {
  const { privateKey } = rootKeychain.derive(makePqVaultDerivationPath(accountIndex, keyIndex));
  if (!privateKey) throw new Error('Expected a private key');
  return signPqVaultSeedMessage(bytesToHex(privateKey));
}

function vaultKeyAt(keyIndex: number) {
  return derivePqVaultPublicKey({
    seedSignature: seedSignatureAt(keyIndex),
    chainId: contract.chainId,
    vault: contract.principal,
    owner,
  });
}

const firstKey = vaultKeyAt(0);
const secondKey = vaultKeyAt(1);
const thirdKey = vaultKeyAt(2);

const withdrawal: StxSignPqVaultActionRequestParams = {
  action: 'withdraw-stx',
  amount,
  recipient,
};
const rotation: StxSignPqVaultActionRequestParams = { action: 'rotate-key' };

function vaultAt(leaf: number, key = firstKey, keyIndex = 0): PqVaultState {
  return { key, keyIndex, leaf };
}

function signedCall(overrides: Partial<PqVaultCall> & { leaf: number }): PqVaultCall {
  return {
    txid: `0x${overrides.leaf}`,
    functionName: 'withdraw-stx',
    status: 'failed',
    ...overrides,
  };
}

interface RunArgs {
  params?: StxSignPqVaultActionRequestParams;
  vault?: PqVaultState | null;
  calls?: PqVaultCalls;
  readVault?(): Promise<PqVaultState | null>;
  readVaultCalls?(): Promise<PqVaultCalls>;
}

function run({
  params = withdrawal,
  vault = vaultAt(0),
  calls = { hasPendingCall: false, calls: [] },
  readVault = () => Promise.resolve(vault),
  readVaultCalls = () => Promise.resolve(calls),
}: RunArgs = {}) {
  const signSeedMessages = vi.fn((keyIndexes: number[]) => keyIndexes.map(seedSignatureAt));
  const result = signPqVaultAction({
    params,
    contract,
    owner,
    readVault,
    readVaultCalls,
    signSeedMessages,
  });
  return { result, signSeedMessages };
}

function withdrawalMessage(nextKey?: Uint8Array) {
  return createPqVaultWithdrawalMessage({
    vault: contract.principal,
    chainId: contract.chainId,
    owner,
    keyIndex: 0,
    amount,
    recipient,
    nextKey,
  });
}

function rotationMessage(nextKey?: Uint8Array) {
  if (!nextKey) throw new Error('Expected a next key');
  return createPqVaultRotationMessage({
    vault: contract.principal,
    chainId: contract.chainId,
    owner,
    keyIndex: 0,
    nextKey,
  });
}

async function signedLeaf(
  promise: Promise<Awaited<ReturnType<typeof signPqVaultAction>>>,
  message: (nextKey?: Uint8Array) => Uint8Array = withdrawalMessage
) {
  const result = await promise;
  if (!('signature' in result)) throw new Error('Expected a signature');
  const nextKey = result.nextKey ? hexToBytes(result.nextKey) : undefined;
  const verification = verifyLmsSignature({
    publicKey: firstKey,
    message: message(nextKey),
    signature: hexToBytes(result.signature),
  });
  return { leaf: verification?.leaf, nextKey: result.nextKey };
}

describe(signPqVaultAction.name, () => {
  describe('register', () => {
    test('returns the key the package derives for an account without a vault', async () => {
      const { result, signSeedMessages } = run({ params: { action: 'register' }, vault: null });

      await expect(result).resolves.toEqual({ key: bytesToHex(firstKey) });
      expect(signSeedMessages).toHaveBeenCalledWith([0]);
    });

    test('returns the key of the current key index for an account with a vault', async () => {
      const { result, signSeedMessages } = run({
        params: { action: 'register' },
        vault: vaultAt(4, secondKey, 1),
      });

      await expect(result).resolves.toEqual({ key: bytesToHex(secondKey) });
      expect(signSeedMessages).toHaveBeenCalledWith([1]);
    });

    test('refuses when get-vault cannot be read', async () => {
      const { result, signSeedMessages } = run({
        params: { action: 'register' },
        readVault: () => Promise.reject(new Error('offline')),
      });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.vaultUnreadable);
      expect(signSeedMessages).not.toHaveBeenCalled();
    });
  });

  describe('leaf choice', () => {
    test("uses the vault's leaf when the owner has broadcast nothing for the key", async () => {
      const { result, signSeedMessages } = run({ vault: vaultAt(3) });

      await expect(signedLeaf(result)).resolves.toEqual({ leaf: 3, nextKey: undefined });
      expect(signSeedMessages).toHaveBeenCalledWith([0]);
    });

    test('uses the leaf after a failed call with a higher leaf', async () => {
      const { result } = run({
        vault: vaultAt(3),
        calls: { hasPendingCall: false, calls: [signedCall({ leaf: 7, status: 'failed' })] },
      });

      await expect(signedLeaf(result)).resolves.toMatchObject({ leaf: 8 });
    });

    test('uses the leaf after a dropped mempool entry with a higher leaf', async () => {
      const { result } = run({
        vault: vaultAt(3),
        calls: {
          hasPendingCall: false,
          calls: [
            signedCall({ leaf: 4, status: 'success' }),
            signedCall({ leaf: 9, status: 'dropped' }),
          ],
        },
      });

      await expect(signedLeaf(result)).resolves.toMatchObject({ leaf: 10 });
    });

    test('keeps the vault leaf when it is above every broadcast leaf', async () => {
      const { result } = run({
        vault: vaultAt(12),
        calls: { hasPendingCall: false, calls: [signedCall({ leaf: 5 })] },
      });

      await expect(signedLeaf(result)).resolves.toMatchObject({ leaf: 12 });
    });

    test('refuses a withdrawal at leaf 31', async () => {
      const { result, signSeedMessages } = run({ vault: vaultAt(31) });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.rotateFirst);
      expect(signSeedMessages).not.toHaveBeenCalled();
    });

    test('refuses a withdrawal that would land on leaf 31 after a broadcast leaf 30', async () => {
      const { result } = run({
        vault: vaultAt(29),
        calls: { hasPendingCall: false, calls: [signedCall({ leaf: 30 })] },
      });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.rotateFirst);
    });

    test('signs a rotation at leaf 31', async () => {
      const { result, signSeedMessages } = run({ params: rotation, vault: vaultAt(31) });

      await expect(signedLeaf(result, rotationMessage)).resolves.toEqual({
        leaf: 31,
        nextKey: bytesToHex(secondKey),
      });
      expect(signSeedMessages).toHaveBeenCalledWith([0, 1]);
    });

    test('signs the same rotation again at leaf 31 after a dropped one', async () => {
      const { result } = run({
        params: rotation,
        vault: vaultAt(30),
        calls: {
          hasPendingCall: false,
          calls: [
            signedCall({
              leaf: 31,
              functionName: 'rotate-key',
              status: 'dropped',
              nextKey: secondKey,
            }),
          ],
        },
      });

      await expect(signedLeaf(result, rotationMessage)).resolves.toEqual({
        leaf: 31,
        nextKey: bytesToHex(secondKey),
      });
    });

    test('refuses a rotation at leaf 31 again when the broadcast one named another key', async () => {
      const { result } = run({
        params: rotation,
        vault: vaultAt(30),
        calls: {
          hasPendingCall: false,
          calls: [
            signedCall({
              leaf: 31,
              functionName: 'rotate-key',
              status: 'failed',
              nextKey: thirdKey,
            }),
          ],
        },
      });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.noLeafLeft);
    });

    test('refuses leaf 32', async () => {
      const { result, signSeedMessages } = run({
        params: rotation,
        vault: vaultAt(31),
        calls: { hasPendingCall: false, calls: [signedCall({ leaf: 31 })] },
      });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.noLeafLeft);
      expect(signSeedMessages).not.toHaveBeenCalled();
    });
  });

  describe('next key', () => {
    test('names no next key with 11 leaves left', async () => {
      const { result, signSeedMessages } = run({ vault: vaultAt(21) });

      await expect(signedLeaf(result)).resolves.toEqual({ leaf: 21, nextKey: undefined });
      expect(signSeedMessages).toHaveBeenCalledWith([0]);
    });

    test('names the next key with 10 leaves left', async () => {
      const { result, signSeedMessages } = run({ vault: vaultAt(22) });

      await expect(signedLeaf(result)).resolves.toEqual({
        leaf: 22,
        nextKey: bytesToHex(secondKey),
      });
      expect(signSeedMessages).toHaveBeenCalledWith([0, 1]);
    });

    test('names the next key with 1 leaf left', async () => {
      const { result } = run({ params: rotation, vault: vaultAt(31) });

      await expect(signedLeaf(result, rotationMessage)).resolves.toMatchObject({
        nextKey: bytesToHex(secondKey),
      });
    });
  });

  describe('refusals', () => {
    test('refuses while a vault call from the owner is pending', async () => {
      const { result, signSeedMessages } = run({
        vault: vaultAt(3),
        calls: { hasPendingCall: true, calls: [] },
      });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.callPending);
      expect(signSeedMessages).not.toHaveBeenCalled();
    });

    test('refuses when the history or the mempool cannot be read', async () => {
      const { result, signSeedMessages } = run({
        readVaultCalls: () => Promise.reject(new Error('offline')),
      });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.callsUnreadable);
      expect(signSeedMessages).not.toHaveBeenCalled();
    });

    test('refuses when get-vault cannot be read', async () => {
      const { result } = run({ readVault: () => Promise.reject(new Error('offline')) });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.vaultUnreadable);
    });

    test('refuses a withdrawal from an account without a vault', async () => {
      const { result } = run({ vault: null });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.noVault);
    });

    test('refuses when the vault was opened with a different key', async () => {
      const { result } = run({ vault: vaultAt(3, thirdKey, 0) });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.keyMismatch);
    });

    test('refuses a mainnet recipient before reading or signing anything', async () => {
      const readVault = vi.fn(() => Promise.resolve(vaultAt(3)));
      const { result, signSeedMessages } = run({
        params: { ...withdrawal, recipient: 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7' },
        readVault,
      });

      await expect(result).rejects.toThrow(pqVaultRefusalMessages.recipientNotTestnet);
      expect(readVault).not.toHaveBeenCalled();
      expect(signSeedMessages).not.toHaveBeenCalled();
    });
  });
});
