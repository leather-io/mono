import {
  AddressHashMode,
  PubKeyEncoding,
  StacksTransactionWire,
  type TransactionAuthFieldWire,
  createMessageSignature,
  createMultiSigSpendingCondition,
  createStandardAuth,
  createTransactionAuthField,
  privateKeyToPublic,
  uncompressPublicKey,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import {
  buildSequentialTransfer,
  buildVaultTransfer,
  firstKey,
  firstPrivateKey,
  memberKeys,
  outsiderKey,
  outsiderPrivateKey,
  savedPolicy,
  secondKey,
  secondPrivateKey,
  sequentialVaultAddress,
  sign,
  testnetVaultAddress,
  thirdKey,
  thirdPrivateKey,
  threshold,
  unsavedVault,
  vault,
  vaultAddress,
} from './stacks-approval-fixtures';
import type { StacksExpectedSender } from './stacks-transaction-reading.types';
import { parsePublicKeyHex, readVaultSigner } from './stacks-vault';

function analyse(
  transaction: StacksTransactionWire,
  expectedSender: StacksExpectedSender,
  sender = testnetVaultAddress
) {
  return readVaultSigner({ transaction, expectedSender, sender }).analysis;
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
      readVaultSigner({ transaction, expectedSender: { kind: 'single-sig' }, sender: '' }).analysis
    ).toEqual({
      membership: 'not-applicable',
      signatures: null,
      findings: [],
      hasRepeatedKey: false,
    });
  });

  test('verifies a co-signer when the transaction carries no keys', async () => {
    expect(analyse(await buildVaultTransfer(), vault(firstKey))).toEqual({
      membership: 'verified',
      signatures: known(0),
      findings: [],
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
    expect(analyse(await buildVaultTransfer(), vault(outsiderKey)).findings).toEqual([
      'signer-not-in-vault',
    ]);
  });

  test('blocks when the saved keys produce another address', async () => {
    const otherPolicy = { publicKeys: [firstKey, secondKey, outsiderKey], threshold };
    expect(analyse(await buildVaultTransfer(), vault(firstKey, otherPolicy))).toEqual({
      membership: 'vault-keys-mismatch',
      signatures: unknownCount,
      findings: ['vault-keys-mismatch'],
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
    expect(analyse(transaction, vault(firstKey)).findings).toEqual(['vault-keys-mismatch']);
  });

  test('blocks when a carried key uses another encoding than the saved key', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(uncompressPublicKey(firstKey));
    transaction.appendPubkey(secondKey);
    transaction.appendPubkey(thirdKey);
    expect(analyse(transaction, vault(thirdKey)).findings).toEqual(['vault-keys-mismatch']);
  });

  test('blocks when a carried key is not in the vault', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(outsiderKey);
    expect(analyse(transaction, vault(thirdKey)).findings).toEqual(['vault-keys-mismatch']);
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
      analyse(await buildVaultTransfer(), vault(uncompressPublicKey(secondKey))).findings
    ).toEqual(['signer-not-in-vault']);
  });

  test('reports an invalid co-signer key without calling it an outsider', async () => {
    expect(analyse(await buildVaultTransfer(), vault(`02${'ff'.repeat(32)}`))).toMatchObject({
      membership: 'invalid-key',
      findings: ['invalid-vault-key'],
      hasRepeatedKey: false,
    });
  });

  test('reports an invalid saved key without calling the co-signer an outsider', async () => {
    const invalidPolicy = { publicKeys: [firstKey, 'not a key', thirdKey], threshold };
    expect(analyse(await buildVaultTransfer(), vault(firstKey, invalidPolicy))).toMatchObject({
      membership: 'invalid-key',
      findings: ['invalid-vault-key'],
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
      findings: [],
      hasRepeatedKey: false,
    });
  });

  test('reports unknown without saved keys when carried keys do not produce the sender', async () => {
    const transaction = await buildVaultTransfer();
    [thirdKey, secondKey, firstKey].forEach(key => transaction.appendPubkey(key));
    expect(analyse(transaction, unsavedVault(firstKey))).toEqual({
      membership: 'unverified',
      signatures: unknownCount,
      findings: [],
      hasRepeatedKey: false,
    });
  });

  test('reports unknown without saved keys for an incomplete carried key list', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(firstKey);
    expect(analyse(transaction, unsavedVault(secondKey))).toEqual({
      membership: 'unverified',
      signatures: unknownCount,
      findings: [],
      hasRepeatedKey: false,
    });
    expect(analyse(transaction, vault(secondKey)).findings).toEqual([]);
  });

  test('detects without saved keys that the co-signer has already signed', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey);
    expect(analyse(transaction, unsavedVault(firstKey))).toEqual({
      membership: 'unverified',
      signatures: unknownCount,
      findings: ['signer-already-signed'],
      hasRepeatedKey: false,
    });
    expect(analyse(transaction, unsavedVault(secondKey)).findings).toEqual([]);
  });

  test('blocks without saved keys when carried keys leave out the co-signer', async () => {
    const transaction = await buildVaultTransfer();
    memberKeys.forEach(key => transaction.appendPubkey(key));
    expect(analyse(transaction, unsavedVault(outsiderKey)).findings).toEqual([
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
    const { analysis } = readVaultSigner({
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
      findings: [],
      hasRepeatedKey: false,
    });
  });

  test('accepts a partly signed transaction where a later member signed first', async () => {
    const transaction = sign(await buildVaultTransfer(), thirdPrivateKey);
    expect(analyse(transaction, vault(secondKey))).toEqual({
      membership: 'verified',
      signatures: known(1),
      findings: [],
      hasRepeatedKey: false,
    });
  });

  test('accepts carried keys in another order before the final signature', async () => {
    const transaction = await buildVaultTransfer();
    transaction.appendPubkey(secondKey);
    transaction.appendPubkey(firstKey);
    expect(analyse(transaction, vault(thirdKey)).findings).toEqual([]);
  });

  test('blocks a co-signer who has already signed', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey);
    expect(analyse(transaction, vault(firstKey))).toMatchObject({
      signatures: known(1, true),
      findings: ['signer-already-signed'],
      hasRepeatedKey: false,
    });
  });

  test('blocks a co-signer who has already signed after a later member', async () => {
    const transaction = sign(await buildVaultTransfer(), thirdPrivateKey, firstPrivateKey);
    expect(analyse(transaction, vault(thirdKey)).findings).toEqual([
      'signer-already-signed',
      'enough-signatures',
    ]);
  });

  test('blocks when the transaction already has enough signatures', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey, secondPrivateKey);
    transaction.appendPubkey(thirdKey);
    expect(analyse(transaction, vault(thirdKey))).toMatchObject({
      signatures: known(2),
      findings: ['enough-signatures'],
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
      findings: [],
      hasRepeatedKey: true,
    });
  });

  test('blocks a signature from outside the vault', async () => {
    const transaction = sign(await buildVaultTransfer(), outsiderPrivateKey, outsiderPrivateKey);
    expect(analyse(transaction, vault(secondKey))).toMatchObject({
      signatures: known(0),
      findings: ['signature-outside-vault'],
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
      findings: [],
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
      findings: ['signature-outside-vault'],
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
        findings: [],
        hasRepeatedKey: false,
      });
    });
  });

  test('counts signatures without saved keys once every field is known', async () => {
    const transaction = sign(await buildVaultTransfer(), firstPrivateKey, secondPrivateKey);
    transaction.appendPubkey(thirdKey);
    expect(analyse(transaction, unsavedVault(thirdKey))).toMatchObject({
      signatures: known(2),
      findings: ['enough-signatures'],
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
    expect(analyseSequential(await buildSequentialTransfer(), firstKey).findings).toEqual([]);
  });

  test('lets the next member sign after the first', async () => {
    const transaction = sign(await buildSequentialTransfer(), firstPrivateKey);
    expect(analyseSequential(transaction, secondKey)).toMatchObject({
      signatures: known(1),
      findings: [],
      hasRepeatedKey: false,
    });
  });

  test('lets a member sign before earlier slots are filled', async () => {
    expect(analyseSequential(await buildSequentialTransfer(), secondKey).findings).toEqual([]);
  });

  test('lets a member sign after carried keys for later slots', async () => {
    const transaction = await buildSequentialTransfer();
    transaction.appendPubkey(secondKey);
    transaction.appendPubkey(thirdKey);
    expect(analyseSequential(transaction, firstKey).findings).toEqual([]);
  });

  test('lets the third member sign after the first', async () => {
    const transaction = sign(await buildSequentialTransfer(), firstPrivateKey);
    expect(analyseSequential(transaction, thirdKey).findings).toEqual([]);
  });

  test('blocks a member whose slot comes before a signed slot', async () => {
    const transaction = sign(await buildSequentialTransfer(), secondPrivateKey);
    expect(analyseSequential(transaction, firstKey)).toMatchObject({
      signatures: known(1),
      findings: ['signer-out-of-order'],
      hasRepeatedKey: false,
    });
    expect(analyseSequential(transaction, thirdKey).findings).toEqual([]);
  });

  test('blocks a member who has already signed', async () => {
    const transaction = sign(await buildSequentialTransfer(), firstPrivateKey);
    expect(analyseSequential(transaction, firstKey).findings).toEqual(['signer-already-signed']);
  });
});
