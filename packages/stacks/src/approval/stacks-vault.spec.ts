import {
  PubKeyEncoding,
  type StacksTransactionWire,
  type TransactionAuthFieldWire,
  createMessageSignature,
  createTransactionAuthField,
  deserializeTransaction,
  privateKeyToPublic,
  uncompressPublicKey,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import {
  buildVaultTransfer,
  firstKey,
  firstPrivateKey,
  outsiderKey,
  secondKey,
  sign,
  testnetVaultAddress,
  thirdKey,
  threshold,
  vault,
  vaultAddress,
} from './stacks-approval-fixtures';
import {
  type GeneratedReading,
  buildTransaction,
  readingArbitrary,
} from './stacks-approval-generators.test-utils';
import type { StacksExpectedSender } from './stacks-transaction-reading.types';
import { analyseVaultSigner, parsePublicKeyHex } from './stacks-vault';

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

function known(present: number, signerHasSigned = false) {
  return { status: 'known', required: threshold, present, signerHasSigned };
}

describe(parsePublicKeyHex.name, () => {
  test('accepts a compressed key', () => {
    expect(parsePublicKeyHex(firstKey)).toEqual(firstKey);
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

  test('compares an uncompressed co-signer key byte for byte', async () => {
    expect(
      analyse(await buildVaultTransfer(), vault(uncompressPublicKey(secondKey))).findings
    ).toEqual(['signer-not-in-vault']);
  });
});

describe('repeated keys', () => {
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
});

describe('signatures', () => {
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
});

describe('properties of generated vault transactions', () => {
  const numRuns = 40;
  const coverageSeed = 20261216;
  const coverageRuns = 100;
  const focusedRuns = 10;
  const cases = readingArbitrary('vault');
  const findings = [
    'invalid-vault-key',
    'vault-keys-mismatch',
    'signer-not-in-vault',
    'signature-outside-vault',
    'signer-already-signed',
    'signer-out-of-order',
    'enough-signatures',
  ];

  function checkCases(arbitrary: fc.Arbitrary<GeneratedReading>, runs: number) {
    return fc.assert(
      fc.asyncProperty(arbitrary, async ({ transaction, generated }) => {
        const { hex } = await buildTransaction(transaction);
        const analysis = analyseVaultSigner({
          transaction: deserializeTransaction(hex),
          expectedSender: generated.context.expectedSender,
          sender: transaction.sender,
        });
        expect(analysis).toEqual(generated.analysis);
      }),
      { numRuns: runs }
    );
  }

  test('generates every kind of case the properties rely on', () => {
    const memberships = ['verified', 'not-in-vault', 'vault-keys-mismatch', 'invalid-key'];
    const kinds: [string, (entry: GeneratedReading) => boolean][] = [
      ['a sequential vault', ({ transaction }) => transaction.vault?.isSequential === true],
      ['a non-sequential vault', ({ transaction }) => transaction.vault?.isSequential === false],
      ['carried keys', ({ transaction }) => transaction.vault?.carriesKeys === true],
      ['a repeated key', ({ generated }) => generated.analysis.hasRepeatedKey],
      [
        'a saved vault at another address',
        ({ generated }) => generated.policy === 'saved' && !generated.matchesSender,
      ],
      [
        'a complete field list without a saved policy',
        ({ generated }) =>
          generated.policy === 'unsaved' && generated.analysis.signatures?.status === 'known',
      ],
      [
        'an incomplete field list without a saved policy',
        ({ generated }) =>
          generated.policy === 'unsaved' && generated.analysis.signatures?.status === 'unknown',
      ],
    ];
    const samples = fc.sample(cases, { numRuns: coverageRuns, seed: coverageSeed });
    const missing = [
      ...findings.filter(
        finding =>
          !samples.some(({ generated }) =>
            generated.analysis.findings.some(found => found === finding)
          )
      ),
      ...memberships.filter(
        membership => !samples.some(({ generated }) => generated.analysis.membership === membership)
      ),
      ...kinds.flatMap(([name, isKind]) => (samples.some(isKind) ? [] : [name])),
    ];
    expect(missing).toEqual([]);
  });

  test('gives exactly the membership, signature count, findings and repeated-key flag the vault, its signatures and the saved policy were built to give', () => {
    return checkCases(cases, numRuns);
  });

  test.each(findings)('finds %s in a vault built to give it', finding => {
    return checkCases(
      cases.filter(({ generated }) => generated.analysis.findings.some(found => found === finding)),
      focusedRuns
    );
  });
});
