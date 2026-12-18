import {
  AddressHashMode,
  compressPublicKey,
  createSingleSigSpendingCondition,
  makeUnsignedContractCall,
  makeUnsignedSTXTokenTransfer,
  privateKeyToAddress,
  privateKeyToPublic,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { ChainId } from '@leather.io/models';
import type { StacksExpectedSender } from '@leather.io/stacks';
import { isString } from '@leather.io/utils';

import { describeApprovalContract } from '../approval-contract.test-utils';
import type { ApprovalNetwork, ApprovalRequester, ApprovalSigningAccount } from '../approval.types';
import {
  type GeneratedApprovalCase,
  approvalCaseArbitrary,
} from './stacks-approval-generators.test-utils';
import { createStacksTransactionApproval } from './stacks-transaction-approval';
import type {
  StacksTransactionApprovalContext,
  StacksTransactionApprovalResult,
} from './stacks-transaction-approval.types';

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

function approve(hex: string, context: StacksTransactionApprovalContext) {
  const result = createStacksTransactionApproval(hex, context);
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
});

describeApprovalContract({
  name: 'stacks transaction',
  context: mainnetContext(zestSupplier),
  approve(context) {
    return createStacksTransactionApproval(zestSupplyHex, context);
  },
  otherAccountContext: mainnetContext(vaultTransferRecipient),
  otherAccountReason: 'sender-mismatch',
  otherNetworkContext: { ...mainnetContext(zestSupplier), network: testnet },
});

describe('context', () => {
  test('copies the context instead of holding it', async () => {
    const savedPolicy = { publicKeys: [testPublicKey], threshold: 1 };
    const context: StacksTransactionApprovalContext = {
      ...testnetContext,
      expectedSender: {
        kind: 'vault',
        address: testnetSender,
        signerPublicKey: testPublicKey,
        savedPolicy,
      },
    };
    const transfer = await buildTestnetTransfer();
    const approval = approve(transfer.serialize(), context);
    expect(approval.expectedSender).toEqual(context.expectedSender);
    expect(approval.expectedSender).not.toBe(context.expectedSender);
    const shown = approval.expectedSender;
    expect(shown.kind === 'vault' && shown.savedPolicy).not.toBe(savedPolicy);
    expect(approve(transfer.serialize(), testnetContext).expectedSender).toEqual(singleSig);
  });
});

describe('properties of generated approvals', () => {
  interface ApprovalCase extends GeneratedApprovalCase {
    hex: string;
    txid: string;
    callContext: StacksTransactionApprovalContext;
    result: StacksTransactionApprovalResult;
    resultAtCall: StacksTransactionApprovalResult;
    mutation: string;
    feeOrNonceMutation: string;
  }

  const nonceOffsetBytes = 27;
  const feeOffsetBytes = 35;
  const amountBytes = 8;
  const coverageSeed = 20261225;
  const coverageRuns = 100;
  const caseArbitrary = fc.record({
    generated: approvalCaseArbitrary,
    isPrefixedUpperCase: fc.boolean(),
    position: fc.nat(),
    byte: fc.stringMatching(/^[0-9a-f]{2}$/),
    cutBytes: fc.nat({ max: 3 }),
    addedBytes: fc.stringMatching(/^([0-9a-f]{2}){0,3}$/),
  });

  async function build(generated: GeneratedApprovalCase) {
    const common = {
      publicKey: generated.senderPublicKey,
      fee: generated.fee,
      nonce: generated.nonce,
      network: generated.mode,
      sponsored: generated.sponsorFee !== null,
    };
    const transaction =
      generated.payload === 'transfer'
        ? await makeUnsignedSTXTokenTransfer({ ...common, ...generated })
        : await makeUnsignedContractCall({
            ...common,
            contractAddress: generated.recipient,
            contractName: 'token',
            functionName: 'claim',
            functionArgs: [],
            postConditionMode: generated.payload === 'call' ? 'deny' : 'allow',
          });
    if (generated.sponsorFee !== null)
      transaction.setSponsor(
        createSingleSigSpendingCondition(
          AddressHashMode.P2PKH,
          generated.sponsorPublicKey,
          0,
          generated.sponsorFee
        )
      );
    return transaction;
  }

  function checkCases(numRuns: number, check: (entry: ApprovalCase) => void) {
    return fc.assert(
      fc.asyncProperty(caseArbitrary, async ({ generated, isPrefixedUpperCase, ...change }) => {
        const transaction = await build(generated);
        const hex = transaction.serialize();
        const index = (change.position % (hex.length / 2)) * 2;
        const changed = `${hex.slice(0, index)}${change.byte}${hex.slice(index + 2)}`;
        const fieldIndex = (nonceOffsetBytes + (change.position % (amountBytes * 2))) * 2;
        const callContext = structuredClone(generated.context);
        const result = createStacksTransactionApproval(
          isPrefixedUpperCase ? `0x${hex.toUpperCase()}` : hex,
          callContext
        );
        check({
          ...generated,
          hex,
          txid: transaction.txid(),
          callContext,
          result,
          resultAtCall: structuredClone(result),
          mutation: `${changed.slice(0, changed.length - change.cutBytes * 2)}${change.addedBytes}`,
          feeOrNonceMutation: `${hex.slice(0, fieldIndex)}${change.byte}${hex.slice(fieldIndex + 2)}`,
        });
      }),
      { numRuns }
    );
  }

  function approvalOf({ result }: ApprovalCase) {
    if (!result.ok) throw new Error(`Expected an approval, got ${result.reason}`);
    return result.approval;
  }

  function expectedState({ blockReasons, warningReasons, hex, txid }: ApprovalCase) {
    const signable = { serializedTransaction: hex, txid };
    if (blockReasons.length > 0) return { status: 'blocked', reasons: blockReasons };
    if (warningReasons.length > 0)
      return { status: 'warned', reasons: warningReasons, notes: [], signable };
    return { status: 'ready', notes: [], signable };
  }

  test('generates every kind of case the properties rely on', () => {
    const reasons = [
      'invalid-requester-origin',
      'requester-not-connected',
      'network-mismatch',
      'chain-id-mismatch',
      'sender-mismatch',
      'embedded-requester',
      'unrestricted-post-condition-mode',
      'high-fee',
    ];
    const kinds: [string, (entry: GeneratedApprovalCase) => boolean][] = [
      [
        'nothing to block or warn about',
        ({ blockReasons, warningReasons }) => blockReasons.length + warningReasons.length === 0,
      ],
      ['an in-app request', ({ context }) => context.requester.source === 'internal'],
      ['a transfer', ({ payload }) => payload === 'transfer'],
      ['a contract call', ({ payload }) => payload === 'call'],
      [
        'a sponsored transaction with a high fee',
        entry => entry.sponsorFee !== null && entry.fee > 5_000_000n,
      ],
      ['a fee at the high-fee threshold', ({ fee }) => fee === 5_000_000n],
    ];
    const samples = fc.sample(approvalCaseArbitrary, { numRuns: coverageRuns, seed: coverageSeed });
    const missing = [
      ...reasons.filter(
        reason =>
          !samples.some(({ blockReasons, warningReasons }) =>
            [...blockReasons, ...warningReasons].some(found => found === reason)
          )
      ),
      ...kinds.flatMap(([name, isKind]) => (samples.some(isKind) ? [] : [name])),
    ];
    expect(missing).toEqual([]);
  });

  test('blocks, warns or is ready with exactly the reasons the case was built with, in order, and carries the transaction it read as the signable unless it blocks', () => {
    return checkCases(60, entry => {
      expect(approvalOf(entry).state).toEqual(expectedState(entry));
    });
  });

  test('shows what the transaction holds and the requester, account and network it was given', () => {
    return checkCases(20, entry => {
      const approval = approvalOf(entry);
      expect(approval).toMatchObject({
        requester: entry.requesterView,
        sender: entry.sender,
        nonce: entry.nonce,
        fee: {
          payer: entry.sponsorFee === null ? 'sender' : 'sponsor',
          senderFee: entry.fee,
          sponsorFee: entry.sponsorFee,
        },
        payload: { kind: entry.payload === 'transfer' ? 'token-transfer' : 'contract-call' },
        postConditionMode: entry.payload === 'unrestricted-call' ? 'unrestricted' : 'strict',
        signingAccount: entry.context.signingAccount,
        expectedSender: entry.context.expectedSender,
        network: entry.context.network,
      });
      expect(approval.requester).toEqual(entry.requesterView);
      expect(approval.network).toEqual(entry.context.network);
      expect(approval.transfers).toMatchObject(
        entry.payload === 'transfer'
          ? [{ sender: entry.sender, recipient: entry.recipient, amount: entry.amount }]
          : []
      );
      expect(approval.transfers).toHaveLength(entry.payload === 'transfer' ? 1 : 0);
    });
  });

  test('keeps what it derived when the context changes after the call', () => {
    return checkCases(10, ({ callContext, result, resultAtCall }) => {
      callContext.signingAccount.address = 'changed';
      callContext.network.mode = callContext.network.mode === 'mainnet' ? 'testnet' : 'mainnet';
      callContext.chainId += 1;
      if (callContext.requester.source === 'external') {
        callContext.requester.origin = 'changed';
        callContext.requester.connection = 'not-connected';
      }
      expect(result).toEqual(resultAtCall);
    });
  });

  test('returns a typed result for mutated transactions and never an internal error', () => {
    return checkCases(25, ({ mutation, context }) => {
      const result = createStacksTransactionApproval(mutation, context);
      if (!result.ok) {
        expect(result.reason).not.toEqual('internal-error');
        return;
      }
      const { state } = result.approval;
      if (state.status !== 'blocked')
        expect(state.signable.serializedTransaction).toEqual(mutation);
    });
  });

  test('signs exactly the transaction it read when only its fee or nonce was changed', () => {
    function readAmount(hex: string, offsetBytes: number) {
      return BigInt(`0x${hex.slice(offsetBytes * 2, (offsetBytes + amountBytes) * 2)}`);
    }
    return checkCases(25, ({ feeOrNonceMutation, context, blockReasons }) => {
      fc.pre(blockReasons.length === 0);
      const result = createStacksTransactionApproval(feeOrNonceMutation, context);
      if (!result.ok) throw new Error(`Expected an approval, got ${result.reason}`);
      const { state, nonce, fee } = result.approval;
      if (state.status === 'blocked')
        throw new Error(`Expected a signable, got ${state.reasons.join()}`);
      expect(state.signable.serializedTransaction).toEqual(feeOrNonceMutation);
      expect(nonce).toEqual(readAmount(feeOrNonceMutation, nonceOffsetBytes));
      expect(fee.senderFee).toEqual(readAmount(feeOrNonceMutation, feeOffsetBytes));
    });
  });

  test('fails as undecodable on any input that is not a string', () => {
    fc.assert(
      fc.property(fc.anything(), input => {
        fc.pre(!isString(input));
        expect(createStacksTransactionApproval(input, mainnetContext(zestSupplier))).toEqual({
          ok: false,
          reason: 'undecodable-transaction',
        });
      })
    );
  });
});
