import {
  AddressHashMode,
  AddressVersion,
  TransactionSigner,
  addressFromPublicKeys,
  addressToString,
  compressPublicKey,
  createStacksPublicKey,
  makeUnsignedSTXTokenTransfer,
  privateKeyToPublic,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { recipient } from './stacks-approval-fixtures';
import type { StacksExpectedSender, StacksVaultSigner } from './stacks-transaction-reading.types';
import { readVaultSigner } from './stacks-vault';

const privateKeyHexLength = 64;
const maxVaultKeys = 5;

function toPrivateKey(seed: number) {
  return `${seed.toString(16).padStart(privateKeyHexLength, '0')}01`;
}

function toPublicKey(privateKey: string) {
  return compressPublicKey(privateKeyToPublic(privateKey));
}

type PolicyKnowledge = 'saved' | 'saved-other-keys' | 'unsaved' | 'single-sig';

interface VaultCase {
  privateKeys: string[];
  threshold: number;
  signedSlots: number[];
  accountSlot: number | null;
  outsiderPrivateKey: string;
  isSequential: boolean;
  knowledge: PolicyKnowledge;
}

const vaultCase: fc.Arbitrary<VaultCase> = fc
  .uniqueArray(fc.integer({ min: 1, max: 1_000_000 }), {
    minLength: 3,
    maxLength: maxVaultKeys + 1,
  })
  .chain(seeds => {
    const [outsiderSeed = 1, ...memberSeeds] = seeds;
    const keyCount = memberSeeds.length;
    return fc.integer({ min: 1, max: keyCount }).chain(threshold =>
      fc.record({
        privateKeys: fc.constant(memberSeeds.map(toPrivateKey)),
        threshold: fc.constant(threshold),
        signedSlots: fc
          .subarray(
            memberSeeds.map((_, slot) => slot),
            { maxLength: threshold }
          )
          .map(slots => [...slots].sort((left, right) => left - right)),
        accountSlot: fc.option(fc.integer({ min: 0, max: keyCount - 1 }), { nil: null }),
        outsiderPrivateKey: fc.constant(toPrivateKey(outsiderSeed)),
        isSequential: fc.boolean(),
        knowledge: fc.constantFrom<PolicyKnowledge>(
          'saved',
          'saved',
          'saved-other-keys',
          'unsaved',
          'single-sig'
        ),
      })
    );
  });

function vaultAddressOf(publicKeys: string[], threshold: number, isSequential: boolean) {
  return addressToString(
    addressFromPublicKeys(
      AddressVersion.TestnetMultiSig,
      isSequential ? AddressHashMode.P2SH : AddressHashMode.P2SHNonSequential,
      threshold,
      publicKeys.map(createStacksPublicKey)
    )
  );
}

function expectedSenderOf(
  { knowledge, threshold, outsiderPrivateKey }: VaultCase,
  publicKeys: string[],
  address: string,
  signerPublicKey: string
): StacksExpectedSender {
  if (knowledge === 'single-sig') return { kind: 'single-sig' };
  if (knowledge === 'unsaved') return { kind: 'vault', address, signerPublicKey };
  const savedKeys =
    knowledge === 'saved' ? publicKeys : [...publicKeys, toPublicKey(outsiderPrivateKey)];
  return {
    kind: 'vault',
    address,
    signerPublicKey,
    savedPolicy: { publicKeys: savedKeys, threshold },
  };
}

async function readCase(vault: VaultCase) {
  const publicKeys = vault.privateKeys.map(toPublicKey);
  const transaction = await makeUnsignedSTXTokenTransfer({
    recipient,
    amount: 250n,
    fee: 300n,
    nonce: 0n,
    publicKeys,
    numSignatures: vault.threshold,
    useNonSequentialMultiSig: !vault.isSequential,
    network: 'testnet',
  });
  const signer = new TransactionSigner(transaction);
  vault.privateKeys
    .filter((_, slot) => vault.signedSlots.includes(slot))
    .forEach(key => signer.signOrigin(key));
  const accountKey =
    vault.accountSlot === null
      ? toPublicKey(vault.outsiderPrivateKey)
      : (publicKeys[vault.accountSlot] ?? '');
  const sender = vaultAddressOf(publicKeys, vault.threshold, vault.isSequential);
  const reading = readVaultSigner({
    transaction,
    expectedSender: expectedSenderOf(vault, publicKeys, sender, accountKey),
    sender,
  });
  return { reading, publicKeys };
}

describe(readVaultSigner.name, () => {
  test('lists every key of a saved 2-of-3 vault with who signed and which is the account', async () => {
    const { reading, publicKeys } = await readCase({
      privateKeys: [toPrivateKey(11), toPrivateKey(12), toPrivateKey(13)],
      threshold: 2,
      signedSlots: [0],
      accountSlot: 1,
      outsiderPrivateKey: toPrivateKey(14),
      isSequential: false,
      knowledge: 'saved',
    });
    expect(reading.signers).toEqual([
      { publicKey: publicKeys[0], isAccount: false, hasSigned: true },
      { publicKey: publicKeys[1], isAccount: true, hasSigned: false },
      { publicKey: publicKeys[2], isAccount: false, hasSigned: false },
    ]);
    expect(reading.analysis.signatures).toEqual({
      status: 'known',
      required: 2,
      present: 1,
      signerHasSigned: false,
    });
  });

  test('lists the signers exactly as the vault was built, or not at all', async () => {
    await fc.assert(
      fc.asyncProperty(vaultCase, async vault => {
        const { reading, publicKeys } = await readCase(vault);
        const isEveryKeyShown =
          vault.knowledge === 'unsaved' && vault.signedSlots.length === publicKeys.length;
        if (vault.knowledge !== 'saved' && !isEveryKeyShown) {
          expect(reading.signers).toBeNull();
          return;
        }
        const expected = publicKeys.map(
          (publicKey, slot): StacksVaultSigner => ({
            publicKey,
            isAccount: slot === vault.accountSlot,
            hasSigned: vault.signedSlots.includes(slot),
          })
        );
        expect(reading.signers).toEqual(expected);
        expect(reading.analysis.signatures).toEqual({
          status: 'known',
          required: vault.threshold,
          present: vault.signedSlots.length,
          signerHasSigned:
            vault.accountSlot !== null && vault.signedSlots.includes(vault.accountSlot),
        });
      }),
      { numRuns: 150 }
    );
  });
});
