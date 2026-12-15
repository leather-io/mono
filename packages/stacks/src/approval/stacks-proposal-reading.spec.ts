import {
  AddressHashMode,
  AddressVersion,
  type StacksTransactionWire,
  addressFromPublicKeys,
  addressToString,
  compressPublicKey,
  createStacksPublicKey,
  deserializeTransaction,
  makeUnsignedSTXTokenTransfer,
  privateKeyToPublic,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { ChainId } from '@leather.io/models';

import { type StacksProposalReadingContext, readStacksProposal } from './stacks-proposal-reading';

const privateKeys = ['1', '2', '3'].map(digit => `${digit.repeat(64)}01`);
const publicKeys = privateKeys.map(key => compressPublicKey(privateKeyToPublic(key)));
const [accountPublicKey = ''] = publicKeys;
const threshold = 2;
const recipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';

function addressOf(hashMode: AddressHashMode) {
  return addressToString(
    addressFromPublicKeys(
      AddressVersion.TestnetMultiSig,
      hashMode,
      threshold,
      publicKeys.map(createStacksPublicKey)
    )
  );
}

const address = addressOf(AddressHashMode.P2SHNonSequential);

const context: StacksProposalReadingContext = {
  policy: { address, publicKeys, threshold },
  accountPublicKey,
  network: { mode: 'testnet' },
  chainId: ChainId.Testnet,
};

function buildTransfer(nonce: bigint) {
  return makeUnsignedSTXTokenTransfer({
    publicKeys,
    numSignatures: threshold,
    useNonSequentialMultiSig: true,
    recipient,
    amount: 250n,
    fee: 300n,
    nonce,
    network: 'testnet',
  });
}

function withHashMode(transaction: StacksTransactionWire, hashMode: AddressHashMode) {
  const copy = deserializeTransaction(transaction.serialize());
  const condition = copy.auth.spendingCondition;
  if (
    'fields' in condition &&
    hashMode !== AddressHashMode.P2PKH &&
    hashMode !== AddressHashMode.P2WPKH
  )
    condition.hashMode = hashMode;
  return copy;
}

function readingOf(transaction: StacksTransactionWire, readingContext = context) {
  const result = readStacksProposal(transaction.serialize(), readingContext);
  if (!result.ok) throw new Error(`Expected a reading, got ${result.reason}`);
  return result.reading;
}

describe(readStacksProposal.name, () => {
  test('reads the transaction at nonce zero whatever nonce it came with', async () => {
    const atZero = await buildTransfer(0n);
    await fc.assert(
      fc.asyncProperty(fc.bigInt({ min: 0n, max: 2n ** 64n - 1n }), async nonce => {
        const reading = readingOf(await buildTransfer(nonce));
        expect(reading.nonce).toEqual(0n);
        expect(reading.refusals).toEqual([]);
        expect(reading.proposalNetwork).toEqual('stx:testnet');
        expect(reading.signable).toEqual({
          serializedTransaction: atZero.serialize(),
          txid: atZero.txid(),
        });
      }),
      { numRuns: 50 }
    );
  });

  test.each([
    ['sequential p2sh', AddressHashMode.P2SH, ['sender-kind-mismatch']],
    ['sequential p2wsh', AddressHashMode.P2WSH, ['vault-keys-mismatch', 'sender-kind-mismatch']],
    [
      'non-sequential p2wsh',
      AddressHashMode.P2WSHNonSequential,
      ['vault-keys-mismatch', 'sender-kind-mismatch'],
    ],
  ])('refuses a %s sender', async (_name, hashMode, refusals) => {
    const reading = readingOf(withHashMode(await buildTransfer(0n), hashMode));
    expect(reading.refusals).toEqual(refusals);
    expect(reading.signable).toBeNull();
  });

  test('refuses saved keys that do not give the saved address', async () => {
    const reading = readingOf(await buildTransfer(0n), {
      ...context,
      policy: { address, publicKeys: [...publicKeys].reverse(), threshold },
    });
    expect(reading.refusals).toEqual(['vault-keys-mismatch']);
    expect(reading.signable).toBeNull();
  });

  test('refuses an account key that is not a saved key', async () => {
    const outsider = compressPublicKey(privateKeyToPublic(`${'4'.repeat(64)}01`));
    const reading = readingOf(await buildTransfer(0n), { ...context, accountPublicKey: outsider });
    expect(reading.refusals).toEqual(['signer-not-in-vault']);
  });

  test('names both problems when the keys are wrong and the account is not one of them', async () => {
    const outsider = compressPublicKey(privateKeyToPublic(`${'4'.repeat(64)}01`));
    const reading = readingOf(await buildTransfer(0n), {
      ...context,
      policy: { address, publicKeys: [...publicKeys].reverse(), threshold },
      accountPublicKey: outsider,
    });
    expect(reading.refusals).toEqual(['vault-keys-mismatch', 'signer-not-in-vault']);
  });

  test('gives a typed result for anything', () => {
    fc.assert(
      fc.property(fc.anything({ withBigInt: true }), input => {
        const result = readStacksProposal(input, context);
        expect(result.ok || result.reason !== 'internal-error').toEqual(true);
      }),
      { numRuns: 300 }
    );
  });
});
