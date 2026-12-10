import {
  AddressHashMode,
  AddressVersion,
  PubKeyEncoding,
  StacksTransactionWire,
  type TransactionAuthFieldWire,
  TransactionSigner,
  addressFromPublicKeys,
  addressToString,
  compressPublicKey,
  createMessageSignature,
  createMultiSigSpendingCondition,
  createStacksPublicKey,
  createStandardAuth,
  createTransactionAuthField,
  makeUnsignedSTXTokenTransfer,
  privateKeyToPublic,
  uncompressPublicKey,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import type { StacksExpectedSender, StacksVaultPolicy } from './stacks-transaction-approval.types';
import { analyseVaultSigner, parsePublicKeyHex } from './stacks-vault';

function publicKeyOf(privateKey: string) {
  return compressPublicKey(privateKeyToPublic(privateKey));
}

const firstPrivateKey = `${'1'.repeat(64)}01`;
const secondPrivateKey = `${'2'.repeat(64)}01`;
const thirdPrivateKey = `${'3'.repeat(64)}01`;
const outsiderPrivateKey = `${'4'.repeat(64)}01`;
const firstKey = publicKeyOf(firstPrivateKey);
const secondKey = publicKeyOf(secondPrivateKey);
const thirdKey = publicKeyOf(thirdPrivateKey);
const outsiderKey = publicKeyOf(outsiderPrivateKey);
const memberKeys = [firstKey, secondKey, thirdKey];
const threshold = 2;
const recipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';
const savedPolicy: StacksVaultPolicy = { publicKeys: memberKeys, threshold };

function vaultAddress(keys: string[], hashMode = AddressHashMode.P2SHNonSequential) {
  return addressToString(
    addressFromPublicKeys(
      AddressVersion.TestnetMultiSig,
      hashMode,
      threshold,
      keys.map(createStacksPublicKey)
    )
  );
}

const testnetVaultAddress = vaultAddress(memberKeys);
const sequentialVaultAddress = vaultAddress(memberKeys, AddressHashMode.P2SH);

function buildVaultTransfer(keys = memberKeys, useNonSequentialMultiSig = true) {
  return makeUnsignedSTXTokenTransfer({
    recipient,
    amount: 250n,
    fee: 300n,
    nonce: 0n,
    publicKeys: keys,
    numSignatures: threshold,
    useNonSequentialMultiSig,
    network: 'testnet',
  });
}

function buildSequentialTransfer() {
  return buildVaultTransfer(memberKeys, false);
}

function vault(
  signerPublicKey: string,
  policy: StacksVaultPolicy = savedPolicy,
  address = testnetVaultAddress
): StacksExpectedSender {
  return { kind: 'vault', address, signerPublicKey, savedPolicy: policy };
}

function unsavedVault(signerPublicKey: string): StacksExpectedSender {
  return { kind: 'vault', address: testnetVaultAddress, signerPublicKey };
}

function analyse(
  transaction: StacksTransactionWire,
  expectedSender: StacksExpectedSender,
  sender = testnetVaultAddress
) {
  return analyseVaultSigner({ transaction, expectedSender, sender });
}

function appendField(transaction: StacksTransactionWire, field: TransactionAuthFieldWire) {
  const condition = transaction.auth.spendingCondition;
  if (!('fields' in condition)) throw new Error('Expected a multisig transaction');
  condition.fields.push(field);
}

function junkSignature(byte: string) {
  return createTransactionAuthField(
    PubKeyEncoding.Compressed,
    createMessageSignature(`00${byte.repeat(64)}`)
  );
}

function sign(transaction: StacksTransactionWire, ...privateKeys: string[]) {
  const signer = new TransactionSigner(transaction);
  privateKeys.forEach(privateKey => signer.signOrigin(privateKey));
  return transaction;
}

function known(present: number, signerHasSigned = false) {
  return { status: 'known', required: threshold, present, signerHasSigned };
}

const unknownCount = { status: 'unknown', required: threshold };

describe(parsePublicKeyHex.name, () => {
  test('accepts a compressed key', () => {
    expect(parsePublicKeyHex(firstKey)).toEqual(firstKey);
  });

  test('accepts a 0x prefix and uppercase hex', () => {
    expect(parsePublicKeyHex(`0x${firstKey.toUpperCase()}`)).toEqual(firstKey);
  });

  test('keeps an uncompressed key uncompressed', () => {
    const uncompressed = uncompressPublicKey(firstKey);
    expect(parsePublicKeyHex(uncompressed)).toEqual(uncompressed);
  });

  test.each(['', 'zz', `02${'ff'.repeat(32)}`, `05${'11'.repeat(32)}`])('rejects %j', key => {
    expect(parsePublicKeyHex(key)).toBeNull();
  });
});

describe('membership', () => {
  test('does not apply to a single-sig request', async () => {
    const transaction = await buildVaultTransfer();
    expect(
      analyseVaultSigner({ transaction, expectedSender: { kind: 'single-sig' }, sender: '' })
    ).toEqual({
      membership: 'not-applicable',
      signatures: null,
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('verifies a co-signer when the transaction carries no keys', async () => {
    expect(analyse(await buildVaultTransfer(), vault(firstKey))).toEqual({
      membership: 'verified',
      signatures: known(0),
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('verifies a co-signer when the transaction carries the keys', async () => {
    const transaction = await buildVaultTransfer();
    memberKeys.forEach(key => transaction.appendPubkey(key));
    expect(analyse(transaction, vault(thirdKey)).membership).toEqual('verified');
  });

  test('verifies a sequential P2SH vault', async () => {
    expect(
      analyse(
        await buildSequentialTransfer(),
        vault(firstKey, savedPolicy, sequentialVaultAddress),
        sequentialVaultAddress
      ).membership
    ).toEqual('verified');
  });

  test('blocks a co-signer who is not among the saved keys', async () => {
    expect(analyse(await buildVaultTransfer(), vault(outsiderKey)).blockReasons).toEqual([
      'signer-not-in-vault',
    ]);
  });

  test('blocks when the saved keys produce another address', async () => {
    const otherPolicy = { publicKeys: [firstKey, secondKey, outsiderKey], threshold };
    expect(analyse(await buildVaultTransfer(), vault(firstKey, otherPolicy))).toEqual({
      membership: 'vault-keys-mismatch',
      signatures: unknownCount,
      blockReasons: ['vault-keys-mismatch'],
      hasRepeatedKey: false,
    });
  });

  test('blocks when the saved keys are in another order', async () => {
    const reordered = { publicKeys: [secondKey, firstKey, thirdKey], threshold };
    expect(analyse(await buildVaultTransfer(), vault(firstKey, reordered)).membership).toEqual(
      'vault-keys-mismatch'
    );
  });

  test('blocks when the transaction requires fewer signatures than the saved threshold', async () => {
    const transfer = await buildVaultTransfer();
    const condition = createMultiSigSpendingCondition(
      AddressHashMode.P2SHNonSequential,
      threshold,
      memberKeys,
      0,
      300
    );
    const transaction = new StacksTransactionWire({
      auth: createStandardAuth({ ...condition, signaturesRequired: 1 }),
      payload: transfer.payload,
      network: 'testnet',
    });
    expect(analyse(transaction, vault(firstKey)).blockReasons).toEqual(['vault-keys-mismatch']);
  });

  test('blocks when a carried key uses another encoding than the saved key', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(uncompressPublicKey(firstKey));
    transaction.appendPubkey(secondKey);
    transaction.appendPubkey(thirdKey);
    expect(analyse(transaction, vault(thirdKey)).blockReasons).toEqual(['vault-keys-mismatch']);
  });

  test('blocks when a carried key is not in the vault', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(outsiderKey);
    expect(analyse(transaction, vault(thirdKey)).blockReasons).toEqual(['vault-keys-mismatch']);
  });

  test('accepts 0x-prefixed and uppercase keys', async () => {
    const prefixedPolicy = {
      publicKeys: memberKeys.map(key => `0x${key.toUpperCase()}`),
      threshold,
    };
    expect(
      analyse(await buildVaultTransfer(), vault(`0x${firstKey}`, prefixedPolicy)).membership
    ).toEqual('verified');
  });

  test('compares an uncompressed co-signer key byte for byte', async () => {
    expect(
      analyse(await buildVaultTransfer(), vault(uncompressPublicKey(secondKey))).blockReasons
    ).toEqual(['signer-not-in-vault']);
  });

  test('reports an invalid co-signer key without calling it an outsider', async () => {
    expect(analyse(await buildVaultTransfer(), vault(`02${'ff'.repeat(32)}`))).toMatchObject({
      membership: 'invalid-key',
      blockReasons: ['invalid-vault-key'],
      hasRepeatedKey: false,
    });
  });

  test('reports an invalid saved key without calling the co-signer an outsider', async () => {
    const invalidPolicy = { publicKeys: [firstKey, 'not a key', thirdKey], threshold };
    expect(analyse(await buildVaultTransfer(), vault(firstKey, invalidPolicy))).toMatchObject({
      membership: 'invalid-key',
      blockReasons: ['invalid-vault-key'],
      hasRepeatedKey: false,
    });
  });

  test('does not verify when the sender is not the expected vault', async () => {
    const otherKeys = [firstKey, secondKey, outsiderKey];
    const result = analyse(
      await buildVaultTransfer(otherKeys),
      vault(firstKey, { publicKeys: otherKeys, threshold }),
      vaultAddress(otherKeys)
    );
    expect(result.membership).toEqual('unverified');
  });

  test('leaves the co-signer unverified without saved keys', async () => {
    expect(analyse(await buildVaultTransfer(), unsavedVault(firstKey))).toEqual({
      membership: 'unverified',
      signatures: unknownCount,
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('reports unknown without saved keys when carried keys do not produce the sender', async () => {
    const transaction = await buildVaultTransfer();
    [thirdKey, secondKey, firstKey].forEach(key => transaction.appendPubkey(key));
    expect(analyse(transaction, unsavedVault(firstKey))).toEqual({
      membership: 'unverified',
      signatures: unknownCount,
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('reports unknown without saved keys for an incomplete carried key list', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(firstKey);
    expect(analyse(transaction, unsavedVault(secondKey))).toEqual({
      membership: 'unverified',
      signatures: unknownCount,
      blockReasons: [],
      hasRepeatedKey: false,
    });
    expect(analyse(transaction, vault(secondKey)).blockReasons).toEqual([]);
  });

  test('detects without saved keys that the co-signer has already signed', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey);
    expect(analyse(transaction, unsavedVault(firstKey))).toEqual({
      membership: 'unverified',
      signatures: unknownCount,
      blockReasons: ['signer-already-signed'],
      hasRepeatedKey: false,
    });
    expect(analyse(transaction, unsavedVault(secondKey)).blockReasons).toEqual([]);
  });

  test('blocks without saved keys when carried keys leave out the co-signer', async () => {
    const transaction = await buildVaultTransfer();
    memberKeys.forEach(key => transaction.appendPubkey(key));
    expect(analyse(transaction, unsavedVault(outsiderKey)).blockReasons).toEqual([
      'signer-not-in-vault',
    ]);
  });
});

describe('repeated keys', () => {
  const repeatedKeys = [firstKey, firstKey, secondKey];
  const repeatedAddress = vaultAddress(repeatedKeys);

  test('flags a saved policy that repeats a key', async () => {
    const analysis = analyse(
      await buildVaultTransfer(repeatedKeys),
      vault(secondKey, { publicKeys: repeatedKeys, threshold }, repeatedAddress),
      repeatedAddress
    );
    expect(analysis).toMatchObject({ membership: 'verified', hasRepeatedKey: true });
  });

  test('flags a repeated key given in another encoding', async () => {
    const uncompressed = privateKeyToPublic(firstPrivateKey.slice(0, 64));
    if (typeof uncompressed !== 'string') throw new Error('Expected a hex public key');
    const keys = [firstKey, uncompressed, secondKey];
    const address = vaultAddress(keys);
    const analysis = analyse(
      await buildVaultTransfer(keys),
      vault(secondKey, { publicKeys: keys, threshold }, address),
      address
    );
    expect(analysis.hasRepeatedKey).toBe(true);
  });

  test('flags repeated keys carried by the transaction when no policy is saved', async () => {
    const transaction = await buildVaultTransfer(repeatedKeys);
    repeatedKeys.forEach(key => transaction.appendPubkey(key));
    const analysis = analyseVaultSigner({
      transaction,
      expectedSender: { kind: 'vault', address: repeatedAddress, signerPublicKey: secondKey },
      sender: repeatedAddress,
    });
    expect(analysis.hasRepeatedKey).toBe(true);
  });

  test('does not flag distinct keys', async () => {
    expect(analyse(await buildVaultTransfer(), vault(firstKey)).hasRepeatedKey).toBe(false);
  });
});

describe('signatures', () => {
  test('counts a member signature', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey);
    expect(analyse(transaction, vault(thirdKey))).toEqual({
      membership: 'verified',
      signatures: known(1),
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('accepts a partly signed transaction where a later member signed first', async () => {
    const transaction = sign(await buildVaultTransfer(), thirdPrivateKey);
    expect(analyse(transaction, vault(secondKey))).toEqual({
      membership: 'verified',
      signatures: known(1),
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('accepts carried keys in another order before the final signature', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(secondKey);
    transaction.appendPubkey(firstKey);
    expect(analyse(transaction, vault(thirdKey)).blockReasons).toEqual([]);
  });

  test('blocks a co-signer who has already signed', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey);
    expect(analyse(transaction, vault(firstKey))).toMatchObject({
      signatures: known(1, true),
      blockReasons: ['signer-already-signed'],
      hasRepeatedKey: false,
    });
  });

  test('blocks a co-signer who has already signed after a later member', async () => {
    const transaction = sign(await buildVaultTransfer(), thirdPrivateKey, firstPrivateKey);
    expect(analyse(transaction, vault(thirdKey)).blockReasons).toEqual([
      'signer-already-signed',
      'enough-signatures',
    ]);
  });

  test('blocks when the transaction already has enough signatures', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey, secondPrivateKey);
    transaction.appendPubkey(thirdKey);
    expect(analyse(transaction, vault(thirdKey))).toMatchObject({
      signatures: known(2),
      blockReasons: ['enough-signatures'],
      hasRepeatedKey: false,
    });
  });

  test('lets a co-signer with a second slot sign again', async () => {
    const duplicateKeys = [firstKey, firstKey, secondKey];
    const policy = { publicKeys: duplicateKeys, threshold };
    const address = vaultAddress(duplicateKeys);
    const transaction = sign(await buildVaultTransfer(duplicateKeys), firstPrivateKey);
    expect(analyse(transaction, vault(firstKey, policy, address), address)).toEqual({
      membership: 'verified',
      signatures: known(1),
      blockReasons: [],
      hasRepeatedKey: true,
    });
  });

  test('blocks a signature from outside the vault', async () => {
    const transaction = sign(await buildVaultTransfer(), outsiderPrivateKey, outsiderPrivateKey);
    expect(analyse(transaction, vault(secondKey))).toMatchObject({
      signatures: known(0),
      blockReasons: ['signature-outside-vault'],
      hasRepeatedKey: false,
    });
  });

  test('does not count or block a signature that recovers to no key', async () => {
    const transaction = await buildVaultTransfer();
    appendField(
      transaction,
      createTransactionAuthField(PubKeyEncoding.Compressed, createMessageSignature('ff'.repeat(65)))
    );
    expect(analyse(transaction, vault(thirdKey))).toMatchObject({
      signatures: known(0),
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('does not count a member signature over another nonce', async () => {
    const stale = sign(await buildVaultTransfer(), firstPrivateKey);
    const transaction = await buildVaultTransfer();
    transaction.setNonce(99);
    const [staleField] =
      'fields' in stale.auth.spendingCondition ? stale.auth.spendingCondition.fields : [];
    if (staleField) appendField(transaction, staleField);
    expect(analyse(transaction, vault(firstKey))).toMatchObject({
      signatures: known(0),
      blockReasons: ['signature-outside-vault'],
      hasRepeatedKey: false,
    });
  });

  test('reports an unknown count for unverifiable signatures without saved keys', async () => {
    const strangers = sign(await buildVaultTransfer(), outsiderPrivateKey, outsiderPrivateKey);
    const junk = await buildVaultTransfer();
    appendField(junk, junkSignature('11'));
    appendField(
      junk,
      createTransactionAuthField(PubKeyEncoding.Compressed, createMessageSignature('ff'.repeat(65)))
    );
    [strangers, junk].forEach(transaction => {
      expect(analyse(transaction, unsavedVault(secondKey))).toEqual({
        membership: 'unverified',
        signatures: unknownCount,
        blockReasons: [],
        hasRepeatedKey: false,
      });
    });
  });

  test('counts signatures without saved keys once every field is known', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey, secondPrivateKey);
    transaction.appendPubkey(thirdKey);
    expect(analyse(transaction, unsavedVault(thirdKey))).toMatchObject({
      signatures: known(2),
      blockReasons: ['enough-signatures'],
      hasRepeatedKey: false,
    });
  });
});

describe('sequential signing order', () => {
  function analyseSequential(transaction: StacksTransactionWire, signerKey: string) {
    return analyse(
      transaction,
      vault(signerKey, savedPolicy, sequentialVaultAddress),
      sequentialVaultAddress
    );
  }

  test('lets the first member sign an empty transaction', async () => {
    expect(analyseSequential(await buildSequentialTransfer(), firstKey).blockReasons).toEqual([]);
  });

  test('lets the next member sign after the first', async () => {
    const transaction = sign(await buildSequentialTransfer(), firstPrivateKey);
    expect(analyseSequential(transaction, secondKey)).toMatchObject({
      signatures: known(1),
      blockReasons: [],
      hasRepeatedKey: false,
    });
  });

  test('lets a member sign before earlier slots are filled', async () => {
    expect(analyseSequential(await buildSequentialTransfer(), secondKey).blockReasons).toEqual([]);
  });

  test('lets a member sign after carried keys for later slots', async () => {
    const transaction = await buildSequentialTransfer();
    transaction.appendPubkey(secondKey);
    transaction.appendPubkey(thirdKey);
    expect(analyseSequential(transaction, firstKey).blockReasons).toEqual([]);
  });

  test('lets the third member sign after the first', async () => {
    const transaction = sign(await buildSequentialTransfer(), firstPrivateKey);
    expect(analyseSequential(transaction, thirdKey).blockReasons).toEqual([]);
  });

  test('blocks a member whose slot comes before a signed slot', async () => {
    const transaction = sign(await buildSequentialTransfer(), secondPrivateKey);
    expect(analyseSequential(transaction, firstKey)).toMatchObject({
      signatures: known(1),
      blockReasons: ['signer-out-of-order'],
      hasRepeatedKey: false,
    });
    expect(analyseSequential(transaction, thirdKey).blockReasons).toEqual([]);
  });

  test('blocks a member who has already signed', async () => {
    const transaction = sign(await buildSequentialTransfer(), firstPrivateKey);
    expect(analyseSequential(transaction, firstKey).blockReasons).toEqual([
      'signer-already-signed',
    ]);
  });
});
