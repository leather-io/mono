import {
  AddressHashMode,
  AddressVersion,
  PostConditionMode,
  type StacksTransactionWire,
  TransactionSigner,
  addressFromPublicKeys,
  addressToString,
  compressPublicKey,
  createStacksPublicKey,
  makeUnsignedContractCall,
  makeUnsignedSTXTokenTransfer,
  privateKeyToAddress,
  privateKeyToPublic,
  uintCV,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { ChainId, type NetworkModes } from '@leather.io/models';

import {
  type RequesterTruth,
  anyInput,
  approvalOf,
  badOrigin,
  expectedRequesterBlocks,
  expectedRequesterWarnings,
  failureOrOpenState,
  openSignableOf,
  requesterTruth,
  snapshotOf,
  toRequester,
  trustedRequester,
} from '../approval-arbitraries.test-utils';
import { describeApprovalContract } from '../approval-contract.test-utils';
import { createStacksProposalApproval } from './stacks-proposal-approval';
import type {
  StacksProposalApprovalContext,
  StacksProposalBlockReason,
} from './stacks-proposal-approval.types';

const privateKeyHexLength = 64;
const policySeeds = [11, 12, 13, 14];
const otherVaultSeeds = [21, 22, 23, 24];
const accountSeed = 1000;
const outsiderSeed = 3000;
const otherNonce = 7n;
const highFeeMicroStx = 5_000_000n;
const maxMicroStx = 10n ** 13n;
const recipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';
const contractAddress = 'ST000000000000000000002AMW42H';

const blockOrder: StacksProposalBlockReason[] = [
  'invalid-requester-origin',
  'flagged-requester',
  'requester-not-connected',
  'network-mismatch',
  'chain-id-mismatch',
  'account-mismatch',
  'sender-mismatch',
  'sender-kind-mismatch',
  'recipient-network-mismatch',
  'self-transfer',
  'insufficient-balance',
  'vault-keys-mismatch',
  'signer-not-in-vault',
  'signature-outside-vault',
  'signer-already-signed',
  'enough-signatures',
];

function privateKeyOf(seed: number) {
  return `${seed.toString(16).padStart(privateKeyHexLength, '0')}01`;
}

function publicKeyOf(seed: number) {
  return compressPublicKey(privateKeyToPublic(privateKeyOf(seed)));
}

function multisigAddressOf(seeds: number[], threshold: number, mode: NetworkModes) {
  const version =
    mode === 'mainnet' ? AddressVersion.MainnetMultiSig : AddressVersion.TestnetMultiSig;
  return addressToString(
    addressFromPublicKeys(
      version,
      AddressHashMode.P2SHNonSequential,
      threshold,
      seeds.map(seed => createStacksPublicKey(publicKeyOf(seed)))
    )
  );
}

type Fault =
  | 'none'
  | 'single-sig-transaction'
  | 'sequential-transaction'
  | 'transaction-of-other-keys'
  | 'transaction-of-other-threshold'
  | 'transaction-of-other-network'
  | 'saved-address-of-other-keys'
  | 'saved-threshold-wrong'
  | 'account-not-in-policy'
  | 'wallet-chain-id-other'
  | 'signed-by-outsider'
  | 'signed-at-other-nonce'
  | 'signed-by-cosigner'
  | 'signed-by-account'
  | 'self-transfer';

type BalanceTruth = 'unknown' | 'short' | 'exact' | 'more';

interface ProposalTruth {
  fault: Fault;
  keyCount: number;
  threshold: number;
  accountAt: number;
  payload: 'token-transfer' | 'contract-call';
  amount: bigint;
  fee: bigint;
  sponsored: boolean;
  nonce: bigint;
  balance: BalanceTruth;
  shownAccount: 'policy' | 'other';
  requester: RequesterTruth;
}

const faults: Fault[] = [
  'single-sig-transaction',
  'sequential-transaction',
  'transaction-of-other-keys',
  'transaction-of-other-threshold',
  'transaction-of-other-network',
  'saved-address-of-other-keys',
  'saved-threshold-wrong',
  'account-not-in-policy',
  'wallet-chain-id-other',
  'signed-by-outsider',
  'signed-at-other-nonce',
  'signed-by-cosigner',
  'signed-by-account',
  'self-transfer',
];

const proposalTruth: fc.Arbitrary<ProposalTruth> = fc
  .integer({ min: 2, max: policySeeds.length })
  .chain(keyCount =>
    fc.record({
      fault: fc.oneof(
        { weight: 2, arbitrary: fc.constant<Fault>('none') },
        { weight: 3, arbitrary: fc.constantFrom(...faults) }
      ),
      keyCount: fc.constant(keyCount),
      threshold: fc.integer({ min: 1, max: keyCount }),
      accountAt: fc.nat({ max: keyCount - 1 }),
      payload: fc.constantFrom<ProposalTruth['payload']>('token-transfer', 'contract-call'),
      amount: fc.bigInt({ min: 1n, max: maxMicroStx }),
      fee: fc.oneof(
        fc.bigInt({ min: 0n, max: highFeeMicroStx }),
        fc.bigInt({ min: highFeeMicroStx + 1n, max: maxMicroStx })
      ),
      sponsored: fc.constantFrom(false, false, true),
      nonce: fc.bigInt({ min: 0n, max: 1000n }),
      balance: fc.constantFrom<BalanceTruth>('unknown', 'unknown', 'short', 'exact', 'more'),
      shownAccount: fc.constantFrom<ProposalTruth['shownAccount']>('policy', 'policy', 'other'),
      requester: requesterTruth,
    })
  );

function policySeedsOf(truth: ProposalTruth) {
  const seeds = policySeeds.slice(0, truth.keyCount);
  if (truth.fault === 'account-not-in-policy') return seeds;
  return seeds.map((seed, index) => (index === truth.accountAt ? accountSeed : seed));
}

function cosignerSeedOf(truth: ProposalTruth) {
  const [first = 0, second = 0] = policySeedsOf(truth);
  return first === accountSeed ? second : first;
}

function otherThresholdOf(truth: ProposalTruth) {
  return truth.threshold === 1 ? 2 : truth.threshold - 1;
}

function policyAddressOf(truth: ProposalTruth) {
  return multisigAddressOf(policySeedsOf(truth), truth.threshold, 'testnet');
}

function savedPolicyOf(truth: ProposalTruth) {
  const { fault, keyCount, threshold } = truth;
  return {
    address:
      fault === 'saved-address-of-other-keys'
        ? multisigAddressOf(otherVaultSeeds.slice(0, keyCount), threshold, 'testnet')
        : policyAddressOf(truth),
    publicKeys: policySeedsOf(truth).map(publicKeyOf),
    threshold: fault === 'saved-threshold-wrong' ? otherThresholdOf(truth) : threshold,
  };
}

function transactionNetworkOf(truth: ProposalTruth): NetworkModes {
  return truth.fault === 'transaction-of-other-network' ? 'mainnet' : 'testnet';
}

function transactionSignerOf(truth: ProposalTruth) {
  const { fault, keyCount, threshold } = truth;
  const seeds =
    fault === 'transaction-of-other-keys'
      ? otherVaultSeeds.slice(0, keyCount)
      : policySeedsOf(truth);
  return {
    seeds,
    threshold: fault === 'transaction-of-other-threshold' ? otherThresholdOf(truth) : threshold,
  };
}

function senderOf(truth: ProposalTruth) {
  if (truth.fault === 'single-sig-transaction')
    return privateKeyToAddress(privateKeyOf(accountSeed), 'testnet');
  const { seeds, threshold } = transactionSignerOf(truth);
  return multisigAddressOf(seeds, threshold, transactionNetworkOf(truth));
}

function authOptionsOf(truth: ProposalTruth) {
  if (truth.fault === 'single-sig-transaction') return { publicKey: publicKeyOf(accountSeed) };
  const { seeds, threshold } = transactionSignerOf(truth);
  return {
    publicKeys: seeds.map(publicKeyOf),
    numSignatures: threshold,
    useNonSequentialMultiSig: truth.fault !== 'sequential-transaction',
  };
}

const signingSeeds: Partial<Record<Fault, (truth: ProposalTruth) => number>> = {
  'signed-by-outsider'() {
    return outsiderSeed;
  },
  'signed-at-other-nonce': cosignerSeedOf,
  'signed-by-cosigner': cosignerSeedOf,
  'signed-by-account'() {
    return accountSeed;
  },
};

function signingSeedOf(truth: ProposalTruth) {
  return signingSeeds[truth.fault]?.(truth) ?? null;
}

function requestNonceOf(truth: ProposalTruth) {
  if (truth.fault === 'signed-at-other-nonce') return otherNonce;
  return signingSeedOf(truth) === null ? truth.nonce : 0n;
}

function recipientOf(truth: ProposalTruth) {
  return truth.fault === 'self-transfer' ? policyAddressOf(truth) : recipient;
}

async function buildTransaction(truth: ProposalTruth, nonce: bigint) {
  const shared = {
    ...authOptionsOf(truth),
    fee: truth.fee,
    nonce,
    sponsored: truth.sponsored,
    network: transactionNetworkOf(truth),
  };
  const transaction =
    truth.payload === 'token-transfer'
      ? await makeUnsignedSTXTokenTransfer({
          ...shared,
          recipient: recipientOf(truth),
          amount: truth.amount,
        })
      : await makeUnsignedContractCall({
          ...shared,
          contractAddress,
          contractName: 'counter',
          functionName: 'add',
          functionArgs: [uintCV(truth.amount)],
          postConditionMode: PostConditionMode.Deny,
        });
  const signingSeed = signingSeedOf(truth);
  if (signingSeed !== null)
    new TransactionSigner(transaction).signOrigin(privateKeyOf(signingSeed));
  return transaction;
}

function owedBy({ payload, amount, fee, sponsored }: ProposalTruth) {
  return (payload === 'token-transfer' ? amount : 0n) + (sponsored ? 0n : fee);
}

function balanceOf(truth: ProposalTruth) {
  const owed = owedBy(truth);
  const balances: Record<BalanceTruth, bigint | undefined> = {
    unknown: undefined,
    short: owed - 1n,
    exact: owed,
    more: owed + 1n,
  };
  return balances[truth.balance];
}

function contextOf(truth: ProposalTruth): StacksProposalApprovalContext {
  const activePolicy = savedPolicyOf(truth);
  const context: StacksProposalApprovalContext = {
    requester: toRequester(truth.requester),
    signingAccount: {
      address: truth.shownAccount === 'policy' ? activePolicy.address : recipient,
      index: 0,
      signer: 'software',
    },
    network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
    chainId: truth.fault === 'wallet-chain-id-other' ? ChainId.Testnet + 1 : ChainId.Testnet,
    activePolicy,
    publicKey: publicKeyOf(accountSeed),
  };
  const balance = balanceOf(truth);
  if (balance !== undefined) context.availableStxBalance = balance;
  return context;
}

const otherNetworkBlocks: StacksProposalBlockReason[] = [
  'network-mismatch',
  'chain-id-mismatch',
  'sender-mismatch',
];

function faultBlocksOf(truth: ProposalTruth): StacksProposalBlockReason[] {
  const isTransfer = truth.payload === 'token-transfer';
  const isOneOfMany = truth.threshold === 1;
  switch (truth.fault) {
    case 'single-sig-transaction':
      return ['sender-mismatch', 'sender-kind-mismatch'];
    case 'sequential-transaction':
      return ['sender-kind-mismatch'];
    case 'transaction-of-other-keys':
    case 'transaction-of-other-threshold':
    case 'saved-address-of-other-keys':
      return ['sender-mismatch', 'vault-keys-mismatch'];
    case 'transaction-of-other-network':
      return isTransfer
        ? [...otherNetworkBlocks, 'recipient-network-mismatch']
        : otherNetworkBlocks;
    case 'saved-threshold-wrong':
      return ['vault-keys-mismatch'];
    case 'account-not-in-policy':
      return ['signer-not-in-vault'];
    case 'wallet-chain-id-other':
      return ['chain-id-mismatch'];
    case 'signed-by-outsider':
    case 'signed-at-other-nonce':
      return ['signature-outside-vault'];
    case 'signed-by-cosigner':
      return isOneOfMany ? ['enough-signatures'] : [];
    case 'signed-by-account':
      return isOneOfMany
        ? ['signer-already-signed', 'enough-signatures']
        : ['signer-already-signed'];
    case 'self-transfer':
      return isTransfer ? ['self-transfer'] : [];
    default:
      return [];
  }
}

function blocksOf(truth: ProposalTruth) {
  const blocks = new Set<StacksProposalBlockReason>([
    ...expectedRequesterBlocks(truth.requester),
    ...faultBlocksOf(truth),
  ]);
  if (truth.shownAccount === 'other') blocks.add('account-mismatch');
  if (truth.balance === 'short') blocks.add('insufficient-balance');
  return blockOrder.filter(reason => blocks.has(reason));
}

function warningsOf(truth: ProposalTruth) {
  return [
    ...expectedRequesterWarnings(truth.requester),
    ...(!truth.sponsored && truth.fee > highFeeMicroStx ? ['high-fee'] : []),
  ];
}

const faultsWithUnreadKeys: Fault[] = [
  'single-sig-transaction',
  'transaction-of-other-keys',
  'transaction-of-other-threshold',
  'saved-threshold-wrong',
];

function signersOf(truth: ProposalTruth) {
  if (faultsWithUnreadKeys.includes(truth.fault)) return null;
  const signingSeed = truth.fault === 'signed-at-other-nonce' ? null : signingSeedOf(truth);
  return policySeedsOf(truth).map(seed => ({
    publicKey: publicKeyOf(seed),
    isAccount: seed === accountSeed,
    hasSigned: seed === signingSeed,
  }));
}

function approve(transaction: StacksTransactionWire, context: StacksProposalApprovalContext) {
  return approvalOf(createStacksProposalApproval(transaction.serialize(), context));
}

const proposalCase: ProposalTruth = {
  fault: 'none',
  keyCount: 3,
  threshold: 2,
  accountAt: 1,
  payload: 'contract-call',
  amount: 5n,
  fee: 300n,
  sponsored: false,
  nonce: 42n,
  balance: 'unknown',
  shownAccount: 'policy',
  requester: trustedRequester,
};

describe('a stacks proposal', () => {
  test('proposes the unsigned two-of-three contract call at nonce zero and signs nothing', async () => {
    const request = await buildTransaction(proposalCase, 42n);
    const proposed = await buildTransaction(proposalCase, 0n);
    const address = policyAddressOf(proposalCase);
    const approval = approve(request, contextOf(proposalCase));
    expect(approval).toMatchObject({
      policyAddress: address,
      threshold: 2,
      sender: address,
      nonce: 0n,
      signerMembership: 'verified',
      vaultSignatures: { status: 'known', required: 2, present: 0, signerHasSigned: false },
      payload: { kind: 'contract-call', contractName: 'counter', functionName: 'add' },
      fee: { payer: 'sender', senderFee: 300n, sponsorFee: null },
      state: {
        status: 'ready',
        signable: {
          network: 'stx:testnet',
          multisigAddress: address,
          rawPayload: proposed.serialize(),
          response: { transaction: proposed.serialize(), status: 'proposed' },
        },
      },
    });
    expect(request.serialize()).not.toEqual(proposed.serialize());
  });

  test('names the mainnet coordinator network for a mainnet policy', async () => {
    const seeds = policySeedsOf(proposalCase);
    const address = multisigAddressOf(seeds, 2, 'mainnet');
    const transaction = await makeUnsignedSTXTokenTransfer({
      publicKeys: seeds.map(publicKeyOf),
      numSignatures: 2,
      useNonSequentialMultiSig: true,
      recipient: privateKeyToAddress(privateKeyOf(outsiderSeed), 'mainnet'),
      amount: 10n,
      fee: 300n,
      nonce: 0n,
      network: 'mainnet',
    });
    const approval = approve(transaction, {
      ...contextOf(proposalCase),
      signingAccount: { address, index: 0, signer: 'software' },
      network: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' },
      chainId: ChainId.Mainnet,
      activePolicy: { address, publicKeys: seeds.map(publicKeyOf), threshold: 2 },
    });
    expect(approval.state).toMatchObject({
      status: 'ready',
      signable: { network: 'stx:mainnet', multisigAddress: address },
    });
  });

  test('blocks a wallet whose chain id is not the one of its network', async () => {
    const transaction = await buildTransaction(proposalCase, 0n);
    transaction.chainId = ChainId.Mainnet;
    const approval = approve(transaction, {
      ...contextOf(proposalCase),
      chainId: ChainId.Mainnet,
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['chain-id-mismatch'] });
  });

  test('fails when the account key is not a key', async () => {
    const transaction = await buildTransaction(proposalCase, 0n);
    expect(
      createStacksProposalApproval(transaction.serialize(), {
        ...contextOf(proposalCase),
        publicKey: 'zz',
      })
    ).toEqual({ ok: false, reason: 'invalid-account-key' });
  });

  test('fails on bytes that are not a transaction', () => {
    expect(createStacksProposalApproval('00ff', contextOf(proposalCase))).toEqual({
      ok: false,
      reason: 'undecodable-transaction',
    });
  });

  test('gives the exact state, shown transaction and proposal for any request', async () => {
    await fc.assert(
      fc.asyncProperty(proposalTruth, async truth => {
        const request = await buildTransaction(truth, requestNonceOf(truth));
        const approval = approve(request, contextOf(truth));
        const saved = savedPolicyOf(truth);
        const isTransfer = truth.payload === 'token-transfer';
        const sender = senderOf(truth);
        expect(approval.policyAddress).toEqual(saved.address);
        expect(approval.threshold).toEqual(saved.threshold);
        expect(approval.sender).toEqual(sender);
        expect(approval.nonce).toEqual(0n);
        expect(approval.payload.kind).toEqual(truth.payload);
        expect(approval.vaultSigners).toEqual(signersOf(truth));
        expect(approval.availableStxBalance).toEqual(balanceOf(truth) ?? null);
        expect(approval.fee).toEqual({
          payer: truth.sponsored ? 'sponsor' : 'sender',
          senderFee: truth.fee,
          sponsorFee: truth.sponsored ? 0n : null,
        });
        expect(approval.transfers).toEqual(
          isTransfer
            ? [
                {
                  sender,
                  recipient: recipientOf(truth),
                  amount: truth.amount,
                  memo: { kind: 'none' },
                },
              ]
            : []
        );
        const signable = openSignableOf(approval.state, blocksOf(truth), warningsOf(truth));
        if (signable === null) return;
        const rawPayload = (await buildTransaction(truth, 0n)).serialize();
        expect(signable).toEqual({
          network: 'stx:testnet',
          multisigAddress: saved.address,
          rawPayload,
          response: { transaction: rawPayload, status: 'proposed' },
        });
      }),
      { numRuns: 500 }
    );
  });

  test('keeps its answer when the context changes after the call', async () => {
    await fc.assert(
      fc.asyncProperty(proposalTruth, async truth => {
        const request = await buildTransaction(truth, requestNonceOf(truth));
        const context = contextOf(truth);
        const approval = approve(request, context);
        const before = snapshotOf(approval);
        context.availableStxBalance = 0n;
        context.chainId = ChainId.Mainnet;
        context.publicKey = publicKeyOf(outsiderSeed);
        context.activePolicy.address = recipient;
        context.activePolicy.threshold = 9;
        context.activePolicy.publicKeys.push(publicKeyOf(outsiderSeed));
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.address = recipient;
        context.network.mode = 'mainnet';
        expect(snapshotOf(approval)).toEqual(before);
      }),
      { numRuns: 60 }
    );
  });

  test('never throws and never gives a blocked approval a proposal', async () => {
    const hex = (await buildTransaction(proposalCase, 0n)).serialize();
    const mutatedHex = fc
      .record({
        at: fc.nat({ max: hex.length - 1 }),
        digit: fc.constantFrom(...'0123456789abcdef'),
        cut: fc.boolean(),
      })
      .map(({ at, digit, cut }) =>
        cut ? hex.slice(0, at) : `${hex.slice(0, at)}${digit}${hex.slice(at + 1)}`
      );
    fc.assert(
      fc.property(fc.oneof(anyInput, mutatedHex), request => {
        const result = createStacksProposalApproval(request, contextOf(proposalCase));
        expect(failureOrOpenState(result)).not.toEqual('internal-error');
      }),
      { numRuns: 1000 }
    );
  });
});

const proposalHex = (await buildTransaction(proposalCase, 0n)).serialize();

describeApprovalContract({
  name: 'stacks proposal',
  context: contextOf(proposalCase),
  approve(context) {
    return createStacksProposalApproval(proposalHex, context);
  },
  otherAccountContext: contextOf({ ...proposalCase, shownAccount: 'other' }),
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: {
    ...contextOf(proposalCase),
    network: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' },
  },
});
