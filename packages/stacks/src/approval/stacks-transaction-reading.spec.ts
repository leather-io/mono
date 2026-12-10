import { ChainId } from '@stacks/network';
import {
  PostConditionMode,
  compressPublicKey,
  makeUnsignedContractCall,
  makeUnsignedSTXTokenTransfer,
  privateKeyToAddress,
  privateKeyToPublic,
  standardPrincipalCV,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import type { StacksTransactionReadingContext } from './stacks-transaction-approval.types';
import { readStacksTransaction } from './stacks-transaction-reading';

const privateKey = `${'0123456789abcdef'.repeat(4)}01`;
const publicKey = compressPublicKey(privateKeyToPublic(privateKey));
const sender = privateKeyToAddress(privateKey, 'testnet');
const recipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';
const mainnetAddress = 'SP3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SH15ZP2H';
const singleSig: StacksTransactionReadingContext = {
  signingAccount: { address: sender },
  expectedSender: { kind: 'single-sig' },
  network: { mode: 'testnet' },
  chainId: ChainId.Testnet,
};

async function buildTransfer(to: string) {
  const transaction = await makeUnsignedSTXTokenTransfer({
    publicKey,
    recipient: to,
    amount: 1000n,
    fee: 200n,
    nonce: 7n,
    network: 'testnet',
  });
  return transaction.serialize();
}

describe(readStacksTransaction.name, () => {
  test('reads a transfer and returns the bytes it read as the signable', async () => {
    const hex = await buildTransfer(recipient);
    const result = readStacksTransaction(`0x${hex.toUpperCase()}`, singleSig);
    expect(result.ok && result.reading).toMatchObject({
      transactionNetwork: { mode: 'testnet' },
      sender,
      isMultiSigSender: false,
      signerMembership: 'not-applicable',
      vaultSignatures: null,
      payload: { kind: 'token-transfer' },
      transfers: [{ sender, recipient, amount: 1000n, memo: { kind: 'none' } }],
      fee: { payer: 'sender', senderFee: 200n, sponsorFee: null },
      nonce: 7n,
      signable: { serializedTransaction: hex },
      refusals: [],
      cautions: [],
    });
  });

  test('refuses transfer problems seen in the bytes alone and returns no signable', async () => {
    const toSelf = readStacksTransaction(await buildTransfer(sender), singleSig);
    const toMainnet = readStacksTransaction(await buildTransfer(mainnetAddress), singleSig);
    expect(toSelf.ok && toSelf.reading.refusals).toEqual(['self-transfer']);
    expect(toSelf.ok && toSelf.reading.signable).toBeNull();
    expect(toMainnet.ok && toMainnet.reading.refusals).toEqual(['recipient-network-mismatch']);
    expect(toMainnet.ok && toMainnet.reading.signable).toBeNull();
  });

  test('keeps the signable when a contract call only raises cautions', async () => {
    const transaction = await makeUnsignedContractCall({
      publicKey,
      contractAddress: recipient,
      contractName: 'token',
      functionName: 'transfer',
      functionArgs: [standardPrincipalCV(mainnetAddress)],
      postConditionMode: PostConditionMode.Allow,
      fee: 200n,
      nonce: 7n,
      network: 'testnet',
    });
    const hex = transaction.serialize();
    const result = readStacksTransaction(hex, singleSig);
    expect(result.ok && result.reading).toMatchObject({
      refusals: [],
      cautions: [
        'unrestricted-post-condition-mode',
        'unprotected-staking',
        'argument-network-mismatch',
      ],
      signable: { serializedTransaction: hex, txid: transaction.txid() },
    });
  });

  test('refuses a single-sig sender under a vault policy and reports it as unverified', async () => {
    const result = readStacksTransaction(await buildTransfer(recipient), {
      ...singleSig,
      expectedSender: { kind: 'vault', address: sender, signerPublicKey: publicKey },
    });
    expect(result.ok && result.reading).toMatchObject({
      isMultiSigSender: false,
      signerMembership: 'unverified',
      refusals: ['sender-kind-mismatch'],
      cautions: ['vault-signer-unverified'],
      signable: null,
    });
  });

  test('refuses a sender other than the signing account', async () => {
    const result = readStacksTransaction(await buildTransfer(recipient), {
      ...singleSig,
      signingAccount: { address: recipient },
    });
    expect(result.ok && result.reading).toMatchObject({
      refusals: ['sender-mismatch'],
      signable: null,
    });
  });

  test('refuses a sender other than the expected vault', async () => {
    const result = readStacksTransaction(await buildTransfer(recipient), {
      ...singleSig,
      expectedSender: { kind: 'vault', address: recipient, signerPublicKey: publicKey },
    });
    expect(result.ok && result.reading).toMatchObject({
      refusals: ['sender-kind-mismatch', 'sender-mismatch'],
      signable: null,
    });
  });

  test('refuses a transaction for another network', async () => {
    const result = readStacksTransaction(await buildTransfer(recipient), {
      ...singleSig,
      network: { mode: 'mainnet' },
    });
    expect(result.ok && result.reading).toMatchObject({
      refusals: ['network-mismatch'],
      signable: null,
    });
  });

  test('refuses a transaction for another chain id', async () => {
    const result = readStacksTransaction(await buildTransfer(recipient), {
      ...singleSig,
      chainId: ChainId.Mainnet,
    });
    expect(result.ok && result.reading).toMatchObject({
      refusals: ['chain-id-mismatch'],
      signable: null,
    });
  });

  test('reads the context only after decoding', () => {
    const context: StacksTransactionReadingContext = {
      ...singleSig,
      get expectedSender(): StacksTransactionReadingContext['expectedSender'] {
        throw new Error('read');
      },
    };
    expect(readStacksTransaction('zz', context)).toEqual({
      ok: false,
      reason: 'undecodable-transaction',
    });
  });

  test('fails without throwing when the context cannot be read', async () => {
    const context: StacksTransactionReadingContext = {
      ...singleSig,
      get network(): StacksTransactionReadingContext['network'] {
        throw new Error('read');
      },
    };
    expect(readStacksTransaction(await buildTransfer(recipient), context)).toEqual({
      ok: false,
      reason: 'internal-error',
    });
  });

  test.each([
    [undefined, 'undecodable-transaction'],
    ['', 'undecodable-transaction'],
    ['zz', 'undecodable-transaction'],
    ['00'.repeat(2 * 1024 * 1024 + 1), 'transaction-too-large'],
  ])('fails without throwing on unreadable input', (input, reason) => {
    expect(readStacksTransaction(input, singleSig)).toEqual({ ok: false, reason });
  });

  test('fails on trailing bytes', async () => {
    const hex = await buildTransfer(recipient);
    expect(readStacksTransaction(`${hex}00`, singleSig)).toEqual({
      ok: false,
      reason: 'undecodable-transaction',
    });
  });
});
