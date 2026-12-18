import {
  AddressHashMode,
  AddressVersion,
  type StacksTransactionWire,
  TransactionSigner,
  addressFromPublicKeys,
  addressToString,
  compressPublicKey,
  createStacksPublicKey,
  makeUnsignedSTXTokenTransfer,
  privateKeyToAddress,
  privateKeyToPublic,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { ChainId } from '@leather.io/models';

import {
  type RequesterTruth,
  approvalOf,
  badOrigin,
  expectedRequesterBlocks,
  expectedRequesterWarnings,
  requesterTruth,
  snapshotOf,
  toRequester,
  trustedRequester,
} from '../approval-arbitraries.test-utils';
import type { ApprovalRequesterView } from '../approval.types';
import { createStacksTransactionApproval } from './stacks-transaction-approval';
import type {
  StacksApprovalBlockReason,
  StacksApprovalWarningReason,
  StacksTransactionApprovalContext,
} from './stacks-transaction-approval.types';

const privateKey = `${'0123456789abcdef'.repeat(4)}01`;
const publicKey = compressPublicKey(privateKeyToPublic(privateKey));
const sender = privateKeyToAddress(privateKey, 'testnet');
const recipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';
const highFeeMicroStx = 5_000_000n;
const maxMicroStx = 10n ** 13n;

type BalanceTruth = { kind: 'unknown' } | { kind: 'known'; microStx: bigint };

interface TransferTruth {
  amount: bigint;
  fee: bigint;
  sponsored: boolean;
  balance: BalanceTruth;
  requester: RequesterTruth;
}

function owedBy({ amount, fee, sponsored }: Pick<TransferTruth, 'amount' | 'fee' | 'sponsored'>) {
  return sponsored ? amount : amount + fee;
}

const transferTruth: fc.Arbitrary<TransferTruth> = fc
  .record({
    amount: fc.bigInt({ min: 1n, max: maxMicroStx }),
    fee: fc.oneof(
      fc.bigInt({ min: 0n, max: highFeeMicroStx }),
      fc.bigInt({ min: highFeeMicroStx + 1n, max: maxMicroStx })
    ),
    sponsored: fc.boolean(),
    requester: requesterTruth,
  })
  .chain(transfer => {
    const owed = owedBy(transfer);
    const balance: fc.Arbitrary<BalanceTruth> = fc.oneof(
      fc.constant<BalanceTruth>({ kind: 'unknown' }),
      fc
        .constantFrom(owed - 1n, owed, owed + 1n)
        .map((microStx): BalanceTruth => ({ kind: 'known', microStx })),
      fc
        .bigInt({ min: 0n, max: owed * 2n })
        .map((microStx): BalanceTruth => ({ kind: 'known', microStx }))
    );
    return balance.map(chosen => ({ ...transfer, balance: chosen }));
  });

function buildTransfer({ amount, fee, sponsored }: TransferTruth) {
  return makeUnsignedSTXTokenTransfer({
    recipient,
    amount,
    fee,
    nonce: 3n,
    publicKey,
    sponsored,
    network: 'testnet',
  });
}

function contextOf(truth: TransferTruth): StacksTransactionApprovalContext {
  const context: StacksTransactionApprovalContext = {
    requester: toRequester(truth.requester),
    signingAccount: { address: sender, index: 0, signer: 'software' },
    expectedSender: { kind: 'single-sig' },
    network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
    chainId: ChainId.Testnet,
  };
  if (truth.balance.kind === 'known') context.availableStxBalance = truth.balance.microStx;
  return context;
}

function expectedState(truth: TransferTruth, transaction: StacksTransactionWire) {
  const blocks: StacksApprovalBlockReason[] = expectedRequesterBlocks(truth.requester);
  const isShort = truth.balance.kind === 'known' && owedBy(truth) > truth.balance.microStx;
  if (isShort) blocks.push('insufficient-balance');
  if (blocks.length > 0) return { status: 'blocked', reasons: blocks };
  const warnings: StacksApprovalWarningReason[] = expectedRequesterWarnings(truth.requester);
  if (!truth.sponsored && truth.fee > highFeeMicroStx) warnings.push('high-fee');
  const signable = { serializedTransaction: transaction.serialize(), txid: transaction.txid() };
  if (warnings.length > 0) return { status: 'warned', reasons: warnings, notes: [], signable };
  return { status: 'ready', notes: [], signable };
}

function approve(transaction: StacksTransactionWire, context: StacksTransactionApprovalContext) {
  return approvalOf(createStacksTransactionApproval(transaction.serialize(), context));
}

function isFlaggedView(requester: ApprovalRequesterView) {
  return requester.source === 'external' && requester.flagged === true;
}

const fundedTransfer: TransferTruth = {
  amount: 1000n,
  fee: 200n,
  sponsored: false,
  balance: { kind: 'known', microStx: 1200n },
  requester: trustedRequester,
};

describe('flagged requester', () => {
  test('never flags the wallet itself', async () => {
    const context: StacksTransactionApprovalContext = {
      ...contextOf(fundedTransfer),
      requester: { source: 'internal' },
    };
    const approval = approve(await buildTransfer(fundedTransfer), context);
    expect(approval.requester).toEqual({ source: 'internal' });
    expect(approval.state.status).toEqual('ready');
  });
});

describe('vault signer list', () => {
  test('shows each key of a saved vault with who signed and which is the account', async () => {
    const privateKeys = ['1', '2', '3'].map(digit => `${digit.repeat(64)}01`);
    const publicKeys = privateKeys.map(key => compressPublicKey(privateKeyToPublic(key)));
    const [firstPrivateKey = ''] = privateKeys;
    const [firstKey = '', secondKey = '', thirdKey = ''] = publicKeys;
    const vaultAddress = addressToString(
      addressFromPublicKeys(
        AddressVersion.TestnetMultiSig,
        AddressHashMode.P2SHNonSequential,
        2,
        publicKeys.map(createStacksPublicKey)
      )
    );
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient,
      amount: 250n,
      fee: 300n,
      nonce: 0n,
      publicKeys,
      numSignatures: 2,
      useNonSequentialMultiSig: true,
      network: 'testnet',
    });
    new TransactionSigner(transaction).signOrigin(firstPrivateKey);
    const approval = approve(transaction, {
      ...contextOf(fundedTransfer),
      signingAccount: { address: vaultAddress, index: 0, signer: 'software' },
      expectedSender: {
        kind: 'vault',
        address: vaultAddress,
        signerPublicKey: secondKey,
        savedPolicy: { publicKeys, threshold: 2 },
      },
    });
    expect(approval.vaultSigners).toEqual([
      { publicKey: firstKey, isAccount: false, hasSigned: true },
      { publicKey: secondKey, isAccount: true, hasSigned: false },
      { publicKey: thirdKey, isAccount: false, hasSigned: false },
    ]);
    expect(approval.vaultSignatures).toEqual({
      status: 'known',
      required: 2,
      present: 1,
      signerHasSigned: false,
    });
    expect(approval.state.status).toEqual('ready');
  });
});

describe('requester and balance together', () => {
  test('gives the exact state for any requester, amount, fee and balance', async () => {
    await fc.assert(
      fc.asyncProperty(transferTruth, async truth => {
        const transaction = await buildTransfer(truth);
        const approval = approve(transaction, contextOf(truth));
        expect(approval.state).toEqual(expectedState(truth, transaction));
        expect(isFlaggedView(approval.requester)).toEqual(truth.requester.flagged === true);
        expect(approval.availableStxBalance).toEqual(
          truth.balance.kind === 'known' ? truth.balance.microStx : null
        );
        expect(approval.vaultSigners).toBeNull();
      }),
      { numRuns: 300 }
    );
  });

  test('keeps its answer when the context changes after the call', async () => {
    await fc.assert(
      fc.asyncProperty(transferTruth, async truth => {
        const transaction = await buildTransfer(truth);
        const context = contextOf(truth);
        const approval = approve(transaction, context);
        const before = snapshotOf(approval);
        context.availableStxBalance = 0n;
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.address = recipient;
        context.network.mode = 'mainnet';
        expect(snapshotOf(approval)).toEqual(before);
      }),
      { numRuns: 50 }
    );
  });
});
