import {
  type StacksTransactionWire,
  compressPublicKey,
  makeUnsignedSTXTokenTransfer,
  privateKeyToAddress,
  privateKeyToPublic,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import { ChainId } from '@leather.io/models';
import type { StacksExpectedSender } from '@leather.io/stacks';
import { isString } from '@leather.io/utils';

import type { ApprovalNetwork, ApprovalRequester, ApprovalSigningAccount } from './approval.types';
import { createStacksTransactionApproval } from './stacks-transaction-approval';
import type { StacksTransactionApprovalContext } from './stacks-transaction-approval.types';

const vaultTransferHex =
  '00000000010405da26d718da973debfa6990066aac69a6db6b106000000000000000000000000000000320000000000002030200000000000516f4b1aa40ed3e9c9990f099736006887e66cae1cc00000000002dc6c000000000000000000000000000000000000000000000000000000000000000000000';
const vaultAddress = 'SM3D2DNRRVABKVTZTD680CTNCD6KDPTRGC06G4JKK';
const vaultTransferRecipient = 'SP3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SH15ZP2H';

const zestSupplyHex =
  '00000000010400a46ff88886c2ef9762d970b4d2c63678835bd39d000000000000002a0000000000000bb8000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000030100000001000216a46ff88886c2ef9762d970b4d2c63678835bd39d010000000059682f00021605b65e5089ed1b09b299fe0d910a82e37570781f12626f72726f772d68656c7065722d76322d3106737570706c79000000010100000000000000000000000059682f00';
const zestSupplier = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';

const testPrivateKey = `${'0123456789abcdef'.repeat(4)}01`;
const testPublicKey = compressPublicKey(privateKeyToPublic(testPrivateKey));
const testnetSender = privateKeyToAddress(testPrivateKey, 'testnet');
const testnetRecipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';

const connectedRequester: ApprovalRequester = {
  source: 'external',
  origin: 'https://app.example.com',
  connection: 'connected',
};

const mainnet: ApprovalNetwork = { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' };
const testnet: ApprovalNetwork = { id: 'testnet', name: 'Testnet', mode: 'testnet' };
const singleSig: StacksExpectedSender = { kind: 'single-sig' };

function account(address: string): ApprovalSigningAccount {
  return { address, index: 0, signer: 'software' };
}

function vault(address: string, signerPublicKey: string): StacksExpectedSender {
  return { kind: 'vault', address, signerPublicKey };
}

function mainnetContext(
  signingAddress: string,
  expectedSender: StacksExpectedSender = singleSig
): StacksTransactionApprovalContext {
  return {
    requester: connectedRequester,
    signingAccount: account(signingAddress),
    expectedSender,
    network: mainnet,
    chainId: ChainId.Mainnet,
  };
}

const testnetContext: StacksTransactionApprovalContext = {
  requester: connectedRequester,
  signingAccount: account(testnetSender),
  expectedSender: singleSig,
  network: testnet,
  chainId: ChainId.Testnet,
};

function serialized(transaction: StacksTransactionWire | string) {
  return isString(transaction) ? transaction : transaction.serialize();
}

function approve(
  transaction: StacksTransactionWire | string,
  context: StacksTransactionApprovalContext
) {
  const result = createStacksTransactionApproval(serialized(transaction), context);
  if (!result.ok) throw new Error(`Expected an approval, got ${result.reason}`);
  return result.approval;
}

function buildTestnetTransfer() {
  return makeUnsignedSTXTokenTransfer({
    recipient: testnetRecipient,
    amount: 250n,
    memo: 'rent',
    fee: 300n,
    nonce: 7n,
    publicKey: testPublicKey,
    network: 'testnet',
  });
}

describe('reading the transaction', () => {
  test('describes a real vault STX transfer', () => {
    const approval = approve(
      vaultTransferHex,
      mainnetContext(vaultAddress, vault(vaultAddress, testPublicKey))
    );
    expect(approval).toMatchObject({
      sender: vaultAddress,
      transactionNetwork: { mode: 'mainnet', chainId: ChainId.Mainnet },
      signerMembership: 'unverified',
      vaultSignatures: { status: 'unknown', required: 2 },
      payload: { kind: 'token-transfer' },
      transfers: [
        {
          sender: vaultAddress,
          recipient: vaultTransferRecipient,
          amount: 3000000n,
          memo: { kind: 'none' },
        },
      ],
      postConditionMode: 'strict',
      postConditions: [],
      fee: { payer: 'sender', senderFee: 800n, sponsorFee: null },
      nonce: 0n,
      anchorMode: 'any',
      state: { status: 'warned', reasons: ['vault-signer-unverified'] },
    });
  });

  test('describes a real contract call with its post conditions', () => {
    const approval = approve(zestSupplyHex, mainnetContext(zestSupplier));
    expect(approval.payload).toEqual({
      kind: 'contract-call',
      contractAddress: 'SP2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3ZW1QF4N',
      contractName: 'borrow-helper-v2-1',
      functionName: 'supply',
      functionArgs: [{ type: 'uint', display: 'u1500000000' }],
      payout: null,
      poxAddresses: [],
    });
    expect(approval.transfers).toEqual([]);
    expect(approval.postConditions).toEqual([
      {
        kind: 'stx',
        party: 'sender',
        principal: { kind: 'standard', address: zestSupplier },
        condition: 'equal',
        bound: 'exact',
        amount: 1500000000n,
      },
    ]);
    expect(approval.fee).toEqual({ payer: 'sender', senderFee: 3000n, sponsorFee: null });
    expect(approval.nonce).toEqual(42n);
  });

  test('carries the canonical transaction and its id for signing', async () => {
    const transaction = await buildTestnetTransfer();
    const approval = approve(`0x${transaction.serialize().toUpperCase()}`, testnetContext);
    expect(approval.state).toEqual({
      status: 'ready',
      notes: [],
      signable: { serializedTransaction: transaction.serialize(), txid: transaction.txid() },
    });
  });

  test('gives no signing material when blocked', () => {
    const { sender, state } = approve(zestSupplyHex, mainnetContext(vaultTransferRecipient));
    expect(sender).toEqual(zestSupplier);
    expect(state).toEqual({ status: 'blocked', reasons: ['sender-mismatch'] });
    expect('signable' in state).toBe(false);
  });
});

describe('requester', () => {
  test('does not block an in-app request', async () => {
    const approval = approve(await buildTestnetTransfer(), {
      ...testnetContext,
      requester: { source: 'internal' },
    });
    expect(approval.requester).toEqual({ source: 'internal' });
    expect(approval.state.status).toEqual('ready');
  });

  test('carries the display result of the origins', async () => {
    const approval = approve(await buildTestnetTransfer(), {
      ...testnetContext,
      requester: { ...connectedRequester, frameOrigin: 'http://embed.example.com:8080' },
    });
    expect(approval.requester).toEqual({
      source: 'external',
      origin: { ok: true, origin: 'app.example.com' },
      frameOrigin: { ok: true, origin: 'http://embed.example.com:8080' },
      connection: 'connected',
    });
    expect(approval.state).toMatchObject({ status: 'warned', reasons: ['embedded-requester'] });
  });

  test.each<[string, ApprovalRequester]>([
    ['an origin', { source: 'external', origin: 'file:///etc', connection: 'connected' }],
    ['a frame origin', { ...connectedRequester, frameOrigin: 'javascript:alert(1)' }],
  ])('blocks when %s is not a web origin', async (_label, requester) => {
    const approval = approve(await buildTestnetTransfer(), { ...testnetContext, requester });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['invalid-requester-origin'] });
  });

  test('blocks when the requester is not connected', async () => {
    const approval = approve(await buildTestnetTransfer(), {
      ...testnetContext,
      requester: { ...connectedRequester, connection: 'not-connected' },
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['requester-not-connected'] });
  });

  test('keeps every block reason with causes before their consequences', () => {
    const approval = approve(zestSupplyHex, {
      ...testnetContext,
      requester: { ...connectedRequester, connection: 'not-connected' },
    });
    expect(approval.state).toEqual({
      status: 'blocked',
      reasons: [
        'requester-not-connected',
        'network-mismatch',
        'chain-id-mismatch',
        'sender-mismatch',
      ],
    });
  });
});

describe('never throwing', () => {
  test('returns an undecodable-transaction result for null', () => {
    expect(createStacksTransactionApproval(null, testnetContext)).toEqual({
      ok: false,
      reason: 'undecodable-transaction',
    });
  });
});

describe('chain validity', () => {
  test('warns about a fee above the high-fee threshold', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: testnetRecipient,
      amount: 1n,
      fee: 1_000_000_000_000n,
      nonce: 1n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(approve(transaction, testnetContext).state).toMatchObject({
      status: 'warned',
      reasons: ['high-fee'],
    });
  });

  test('does not warn about a fee at the high-fee threshold', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: testnetRecipient,
      amount: 1n,
      fee: 5_000_000n,
      nonce: 1n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(approve(transaction, testnetContext).state.status).toEqual('ready');
  });

  test('blocks a requester origin with user info', async () => {
    const approval = approve(await buildTestnetTransfer(), {
      ...testnetContext,
      requester: { ...connectedRequester, origin: 'https://user@evil.com' },
    });
    expect(approval.requester).toMatchObject({ origin: { ok: false, reason: 'not-an-origin' } });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['invalid-requester-origin'] });
  });
});
