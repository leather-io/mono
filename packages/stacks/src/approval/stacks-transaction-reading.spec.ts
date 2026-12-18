import { bytesToHex, hexToBytes } from '@stacks/common';
import { ChainId } from '@stacks/network';
import {
  AddressHashMode,
  AddressVersion,
  type ClarityValue,
  PayloadType,
  type PayloadWire,
  type PostCondition,
  type PostConditionModeName,
  StacksTransactionWire,
  StacksWireType,
  addressFromPublicKeys,
  addressToString,
  createSingleSigSpendingCondition,
  createSmartContractPayload,
  createStacksPublicKey,
  createStandardAuth,
  makeUnsignedContractCall,
  makeUnsignedSTXTokenTransfer,
  serializeCV,
  standardPrincipalCV,
} from '@stacks/transactions';
import fc from 'fast-check';
import { omit } from 'remeda';
import { describe, expect, test } from 'vitest';

import { isString } from '@leather.io/utils';

import {
  mainnetAddress,
  otherAddress,
  publicKey,
  recipient,
  singleSig,
} from './stacks-approval-fixtures';
import {
  type GeneratedReading,
  buildTransaction,
  parseClarityDisplay,
  readingArbitrary,
} from './stacks-approval-generators.test-utils';
import { readStacksTransaction } from './stacks-transaction-reading';
import type {
  StacksExpectedSender,
  StacksTransactionReadingContext,
  StacksTransactionReadingResult,
} from './stacks-transaction-reading.types';

const mainnetVaultTransferHex =
  '00000000010405da26d718da973debfa6990066aac69a6db6b106000000000000000000000000000000320000000000002030200000000000516f4b1aa40ed3e9c9990f099736006887e66cae1cc00000000002dc6c000000000000000000000000000000000000000000000000000000000000000000000';
const mainnetVaultAddress = 'SM3D2DNRRVABKVTZTD680CTNCD6KDPTRGC06G4JKK';

const zestSupplyHex =
  '00000000010400a46ff88886c2ef9762d970b4d2c63678835bd39d000000000000002a0000000000000bb8000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000030100000001000216a46ff88886c2ef9762d970b4d2c63678835bd39d010000000059682f00021605b65e5089ed1b09b299fe0d910a82e37570781f12626f72726f772d68656c7065722d76322d3106737570706c79000000010100000000000000000000000059682f00';
const zestSupplier = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';

function mainnetContext(
  address: string,
  expectedSender: StacksExpectedSender = { kind: 'single-sig' }
): StacksTransactionReadingContext {
  return {
    signingAccount: { address },
    expectedSender,
    network: { mode: 'mainnet' },
    chainId: ChainId.Mainnet,
  };
}

function serialized(transaction: StacksTransactionWire | string) {
  return isString(transaction) ? transaction : transaction.serialize();
}

function read(
  transaction: StacksTransactionWire | string,
  context: StacksTransactionReadingContext = singleSig
) {
  const result = readStacksTransaction(serialized(transaction), context);
  if (!result.ok) throw new Error(`Expected a reading, got ${result.reason}`);
  return result.reading;
}

function failure(
  transaction: StacksTransactionWire | string,
  context: StacksTransactionReadingContext = singleSig
) {
  const result = readStacksTransaction(serialized(transaction), context);
  return result.ok ? null : result.reason;
}

function asciiHex(text: string) {
  return bytesToHex(new TextEncoder().encode(text));
}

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

function buildMemoTransfer(sponsored = false) {
  return makeUnsignedSTXTokenTransfer({
    recipient,
    amount: 250n,
    memo: 'rent',
    fee: 300n,
    nonce: 7n,
    publicKey,
    network: 'testnet',
    sponsored,
  });
}

interface BuildContractCallArgs {
  contractAddress?: string;
  contractName?: string;
  functionName?: string;
  functionArgs?: ClarityValue[];
  postConditions?: PostCondition[];
  postConditionMode?: PostConditionModeName;
}

function buildContractCall({
  contractAddress = otherAddress,
  contractName = 'token',
  functionName = 'transfer',
  functionArgs = [],
  postConditions = [],
  postConditionMode = 'deny',
}: BuildContractCallArgs = {}) {
  return makeUnsignedContractCall({
    contractAddress,
    contractName,
    functionName,
    functionArgs,
    postConditions,
    postConditionMode,
    fee: 300n,
    nonce: 2n,
    publicKey,
    network: 'testnet',
  });
}

const unsupportedPayloads: PayloadWire[] = [
  {
    type: StacksWireType.Payload,
    payloadType: PayloadType.Coinbase,
    coinbaseBytes: new Uint8Array(32),
  },
  {
    type: StacksWireType.Payload,
    payloadType: PayloadType.CoinbaseToAltRecipient,
    coinbaseBytes: new Uint8Array(32),
    recipient: standardPrincipalCV(recipient),
  },
  {
    type: StacksWireType.Payload,
    payloadType: PayloadType.NakamotoCoinbase,
    coinbaseBytes: new Uint8Array(32),
    vrfProof: new Uint8Array(80),
  },
  { type: StacksWireType.Payload, payloadType: PayloadType.PoisonMicroblock },
];

describe(readStacksTransaction.name, () => {
  test('reads a real mainnet vault transfer', () => {
    const reading = read(
      mainnetVaultTransferHex,
      mainnetContext(mainnetVaultAddress, {
        kind: 'vault',
        address: mainnetVaultAddress,
        signerPublicKey: publicKey,
      })
    );
    expect(reading).toMatchObject({
      sender: mainnetVaultAddress,
      isMultiSigSender: true,
      transactionNetwork: { mode: 'mainnet', chainId: ChainId.Mainnet },
      signerMembership: 'unverified',
      vaultSignatures: { status: 'unknown', required: 2 },
      payload: { kind: 'token-transfer' },
      transfers: [
        {
          sender: mainnetVaultAddress,
          recipient: mainnetAddress,
          amount: 3000000n,
          memo: { kind: 'none' },
        },
      ],
      postConditionMode: 'strict',
      postConditions: [],
      fee: { payer: 'sender', senderFee: 800n, sponsorFee: null },
      nonce: 0n,
      anchorMode: 'any',
      refusals: [],
      cautions: ['vault-signer-unverified'],
    });
    const forTestnetAccount = read(mainnetVaultTransferHex, {
      ...singleSig,
      signingAccount: { address: mainnetVaultAddress },
    });
    expect(forTestnetAccount.refusals).toEqual([
      'sender-kind-mismatch',
      'network-mismatch',
      'chain-id-mismatch',
    ]);
  });

  test('reads a real mainnet contract call with its post conditions', () => {
    const reading = read(zestSupplyHex, mainnetContext(zestSupplier));
    expect(reading.sender).toEqual(zestSupplier);
    expect(reading.payload).toEqual({
      kind: 'contract-call',
      contractAddress: 'SP2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3ZW1QF4N',
      contractName: 'borrow-helper-v2-1',
      functionName: 'supply',
      functionArgs: [{ type: 'uint', display: 'u1500000000' }],
      payout: null,
      poxAddresses: [],
    });
    expect(reading.transfers).toEqual([]);
    expect(reading.postConditions).toEqual([
      {
        kind: 'stx',
        party: 'sender',
        principal: { kind: 'standard', address: zestSupplier },
        condition: 'equal',
        bound: 'exact',
        amount: 1500000000n,
      },
    ]);
    expect(reading.fee).toEqual({ payer: 'sender', senderFee: 3000n, sponsorFee: null });
    expect(reading.nonce).toEqual(42n);
    expect(reading.postConditionMode).toEqual('unrestricted');
    expect(reading.refusals).toEqual([]);
    expect(reading.cautions).toEqual(['unrestricted-post-condition-mode', 'unprotected-staking']);
    expect(read(zestSupplyHex, mainnetContext(mainnetAddress))).toMatchObject({
      sender: zestSupplier,
      refusals: ['sender-mismatch'],
      signable: null,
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

  test.each<[unknown, string]>([
    [undefined, 'undecodable-transaction'],
    ['', 'undecodable-transaction'],
    ['zz', 'undecodable-transaction'],
    ['00ff', 'undecodable-transaction'],
    [['00'], 'undecodable-transaction'],
    [12, 'undecodable-transaction'],
    [{ toString: () => '00' }, 'undecodable-transaction'],
    ['00'.repeat(2 * 1024 * 1024 + 1), 'transaction-too-large'],
  ])('fails without throwing on unreadable input', (input, reason) => {
    expect(readStacksTransaction(input, singleSig)).toEqual({ ok: false, reason });
  });
});

describe('decoding', () => {
  test.each([
    ['an uppercase prefix', (hex: string) => `0X${hex}`],
    ['a doubled prefix', (hex: string) => `0x0x${hex}`],
    ['spaces', (hex: string) => `${hex.slice(0, 10)} ${hex.slice(10)}`],
  ])('fails as undecodable on hex with %s', async (_label, change) => {
    expect(failure(change(await buildTransfer(recipient)))).toEqual('undecodable-transaction');
  });

  test('fails as non-canonical on a memo that is not UTF-8', async () => {
    const hex = await buildTransfer(recipient);
    const memoHexLength = 68;
    const invalidMemo = 'fffe61'.padEnd(memoHexLength, '0');
    expect(failure(`${hex.slice(0, -memoHexLength)}${invalidMemo}`)).toEqual(
      'non-canonical-transaction'
    );
  });

  test('fails as non-canonical on a contract name that is not UTF-8', async () => {
    const transaction = await buildContractCall({ contractName: 'abcd' });
    const hex = transaction.serialize().replace(asciiHex('abcd'), `ff${asciiHex('bcd')}`);
    expect(failure(hex)).toEqual('non-canonical-transaction');
  });

  test.each(unsupportedPayloads)('fails on a $payloadType payload', async payload => {
    const transfer = await buildMemoTransfer();
    const transaction = new StacksTransactionWire({
      auth: transfer.auth,
      payload,
      network: 'testnet',
    });
    expect(failure(transaction)).toEqual('unsupported-payload');
  });
});

describe('names and values', () => {
  test('names no Clarity version for an unversioned deploy', async () => {
    const transfer = await buildMemoTransfer();
    const transaction = new StacksTransactionWire({
      auth: transfer.auth,
      payload: createSmartContractPayload('hello', '(define-read-only (hello) "world")'),
      network: 'testnet',
    });
    expect(read(transaction).payload).toMatchObject({
      kind: 'contract-deploy',
      clarityVersion: null,
    });
  });
});

describe('sender', () => {
  test('refuses a single-sig request for a P2WPKH sender', async () => {
    const transfer = await buildMemoTransfer();
    const transaction = new StacksTransactionWire({
      auth: createStandardAuth(
        createSingleSigSpendingCondition(AddressHashMode.P2WPKH, publicKey, 0, 300)
      ),
      payload: transfer.payload,
      network: 'testnet',
    });
    const reading = read(transaction);
    expect(reading.sender).toEqual(
      addressToString(
        addressFromPublicKeys(AddressVersion.TestnetMultiSig, AddressHashMode.P2WPKH, 1, [
          createStacksPublicKey(publicKey),
        ])
      )
    );
    expect(reading).toMatchObject({ refusals: ['sender-mismatch'], signable: null });
  });
});

describe('properties of generated transactions', () => {
  interface ReadingCase extends GeneratedReading {
    hex: string;
    txid: string;
    mutation: string;
    extraBytes: string;
    removedBytes: number;
    callContext: StacksTransactionReadingContext;
    result: StacksTransactionReadingResult;
    resultAtCall: StacksTransactionReadingResult;
  }

  const coverageSeed = 20261215;
  const coverageRuns = 100;
  const bitcoinPrefixes = { mainnet: /^(1|3|bc1)/, testnet: /^(m|n|2|tb1)/ };
  const shape = {
    isUpperCase: fc.boolean(),
    hasPrefix: fc.boolean(),
    changes: fc.array(fc.record({ position: fc.nat(), byte: fc.nat({ max: 255 }) }), {
      minLength: 1,
      maxLength: 3,
    }),
    cutBytes: fc.nat({ max: 3 }),
    addedBytes: fc.uint8Array({ maxLength: 3 }),
    extraBytes: fc.uint8Array({ minLength: 1, maxLength: 3 }),
    removedBytes: fc.integer({ min: 1, max: 40 }),
  };

  function checkCases(
    kind: 'valid' | 'failing',
    numRuns: number,
    check: (entry: ReadingCase) => void
  ) {
    const cases = fc.record({ reading: readingArbitrary(kind), ...shape });
    return fc.assert(
      fc.asyncProperty(cases, async ({ reading, changes, ...change }) => {
        const built = await buildTransaction(reading.transaction);
        const cased = change.isUpperCase ? built.hex.toUpperCase() : built.hex;
        const callContext = structuredClone(reading.generated.context);
        const result = readStacksTransaction(change.hasPrefix ? `0x${cased}` : cased, callContext);
        const bytes = hexToBytes(built.hex);
        changes.forEach(({ position, byte }) => {
          bytes[position % bytes.length] = byte;
        });
        check({
          ...reading,
          ...built,
          callContext,
          result,
          resultAtCall: structuredClone(result),
          mutation: `${bytesToHex(bytes.slice(0, bytes.length - change.cutBytes))}${bytesToHex(change.addedBytes)}`,
          extraBytes: bytesToHex(change.extraBytes),
          removedBytes: change.removedBytes,
        });
      }),
      { numRuns }
    );
  }

  function readCase({ result }: ReadingCase) {
    if (!result.ok) throw new Error(`Expected a reading, got ${result.reason}`);
    return result.reading;
  }

  function expectedPayload({ transaction: { payload, mode } }: ReadingCase) {
    if (payload.kind !== 'contract-call')
      return payload.kind === 'token-transfer' ? { kind: payload.kind } : payload;
    const bitcoinAddress: unknown = expect.stringMatching(bitcoinPrefixes[mode]);
    const display: unknown = expect.any(String);
    const { payout } = payload;
    return {
      kind: payload.kind,
      contractAddress: payload.contractAddress,
      contractName: payload.contractName,
      functionName: payload.functionName,
      functionArgs: payload.functionArgs.map(({ type }) => ({ type, display })),
      payout:
        payout === null || payout === 'none' || payout === 'unreadable'
          ? payout && { kind: payout }
          : { kind: 'address', ...payout, bitcoinAddress },
      poxAddresses: payload.poxAddresses.map((address, argumentIndex) =>
        address.kind === 'address'
          ? { argumentIndex, ...address, bitcoinAddress }
          : { argumentIndex, ...address }
      ),
    };
  }

  test('generates every kind of case the properties rely on', () => {
    const reasons = [
      'sender-kind-mismatch',
      'sender-mismatch',
      'network-mismatch',
      'chain-id-mismatch',
      'recipient-network-mismatch',
      'self-transfer',
      'unrestricted-post-condition-mode',
      'unprotected-staking',
      'unbounded-sender-outflow',
      'unspecified-pox-action',
      'argument-network-mismatch',
      'unreadable-payout-settings',
      'unreadable-pox-address',
      'vault-signer-unverified',
    ];
    const failures = [
      'invalid-name',
      'invalid-address',
      'invalid-clarity-value',
      'invalid-code-body',
      'token-transfer-with-post-conditions',
    ];
    const kinds: [string, (entry: GeneratedReading) => boolean][] = [
      [
        'nothing to refuse or caution about',
        ({ refusals, cautions }) => refusals.length + cautions.length === 0,
      ],
      ['a transfer', ({ transaction }) => transaction.payload.kind === 'token-transfer'],
      ['a contract call', ({ transaction }) => transaction.payload.kind === 'contract-call'],
      ['a contract deploy', ({ transaction }) => transaction.payload.kind === 'contract-deploy'],
      ['a sponsored transaction', ({ transaction }) => transaction.sponsorFee !== null],
      ['a vault finding', ({ generated }) => generated.analysis.findings.length > 0],
      ['a verified co-signer', ({ generated }) => generated.analysis.membership === 'verified'],
      [
        'an unrestricted call protected against staking',
        ({ cautions }) =>
          cautions.includes('unrestricted-post-condition-mode') &&
          !cautions.includes('unprotected-staking'),
      ],
      [
        'readable payout settings',
        ({ transaction: { payload } }) =>
          payload.kind === 'contract-call' &&
          typeof payload.payout === 'object' &&
          payload.payout !== null,
      ],
      [
        'a cleared payout address',
        ({ transaction: { payload } }) =>
          payload.kind === 'contract-call' && payload.payout === 'none',
      ],
      [
        'a PoX address in an argument',
        ({ transaction: { payload } }) =>
          payload.kind === 'contract-call' &&
          payload.poxAddresses.some(({ kind }) => kind === 'address'),
      ],
    ];
    const samples = fc.sample(readingArbitrary(), { numRuns: coverageRuns, seed: coverageSeed });
    const failing = fc.sample(readingArbitrary('failing'), {
      numRuns: coverageRuns,
      seed: coverageSeed,
    });
    const missing = [
      ...reasons.filter(
        reason =>
          !samples.some(({ refusals, cautions }) =>
            [...refusals, ...cautions].some(found => found === reason)
          )
      ),
      ...failures.filter(
        reason => !failing.some(({ transaction }) => transaction.failure === reason)
      ),
      ...kinds.flatMap(([name, isKind]) => (samples.some(isKind) ? [] : [name])),
    ];
    expect(missing).toEqual([]);
  });

  test('refuses and cautions with exactly the reasons the case was built with, in order, and returns the transaction as the signable only without refusals', () => {
    return checkCases('valid', 60, entry => {
      const { refusals, cautions, signable, signerMembership, vaultSignatures } = readCase(entry);
      expect({ refusals, cautions, signable, signerMembership, vaultSignatures }).toEqual({
        refusals: entry.refusals,
        cautions: entry.cautions,
        signable:
          entry.refusals.length > 0 ? null : { serializedTransaction: entry.hex, txid: entry.txid },
        signerMembership: entry.generated.analysis.membership,
        vaultSignatures: entry.generated.analysis.signatures,
      });
    });
  });

  test('shows exactly the sender, network, fee, nonce, anchor mode, payload, transfer and post conditions the transaction holds', () => {
    return checkCases('valid', 30, entry => {
      const { transaction } = entry;
      const { payload } = transaction;
      const reading = readCase(entry);
      const { transfers, ...shown } = omit(reading, [
        'refusals',
        'cautions',
        'signable',
        'signerMembership',
        'vaultSignatures',
      ]);
      expect(shown).toEqual({
        sender: transaction.sender,
        isMultiSigSender: transaction.vault !== null,
        transactionNetwork: { mode: transaction.mode, chainId: transaction.chainId },
        postConditionMode: transaction.postConditionLevel,
        postConditions: transaction.postConditions.map(postCondition => postCondition.shown),
        fee: {
          payer: transaction.sponsorFee === null ? 'sender' : 'sponsor',
          senderFee: transaction.fee,
          sponsorFee: transaction.sponsorFee,
        },
        nonce: transaction.nonce,
        anchorMode: transaction.anchorMode,
        payload: expectedPayload(entry),
      });
      if (reading.payload.kind === 'contract-call' && payload.kind === 'contract-call')
        expect(
          reading.payload.functionArgs.map(({ display }) =>
            serializeCV(parseClarityDisplay(display))
          )
        ).toEqual(payload.functionArgs.map(value => serializeCV(value)));
      if (payload.kind !== 'token-transfer') {
        expect(transfers).toEqual([]);
        return;
      }
      const [{ memo } = { memo: undefined }] = transfers;
      expect(transfers).toEqual([
        { sender: transaction.sender, recipient: payload.recipient, amount: payload.amount, memo },
      ]);
      if (memo?.kind === 'text') expect(memo.text).toEqual(payload.memo);
      if (memo?.kind === 'bytes') expect(memo.hex).toEqual(asciiHex(payload.memo));
      if (memo?.kind === 'none') expect(payload.memo).toEqual('');
    });
  });

  test('fails with the reason for a bad name, address, argument, code body or transfer post condition', () => {
    return checkCases('failing', 25, ({ result, transaction }) => {
      expect(result).toEqual({ ok: false, reason: transaction.failure });
    });
  });

  test('keeps its result when the context changes after the call', () => {
    return checkCases('valid', 5, ({ callContext: context, result, resultAtCall }) => {
      context.signingAccount.address = 'changed';
      context.network.mode = context.network.mode === 'mainnet' ? 'testnet' : 'mainnet';
      context.chainId += 1;
      if (context.expectedSender.kind === 'vault') {
        context.expectedSender.address = 'changed';
        context.expectedSender.signerPublicKey = 'changed';
        context.expectedSender.savedPolicy?.publicKeys.push('changed');
      }
      expect(result).toEqual(resultAtCall);
    });
  });

  test('fails as undecodable on trailing or missing bytes', () => {
    return checkCases('valid', 5, ({ hex, generated, extraBytes, removedBytes }) => {
      const changed = [
        `${hex}${extraBytes}`,
        hex.slice(0, -removedBytes * 2),
        hex.slice(0, -1),
        `${hex}0`,
      ];
      changed.forEach(input => {
        expect(readStacksTransaction(input, generated.context)).toEqual({
          ok: false,
          reason: 'undecodable-transaction',
        });
      });
    });
  });

  test('returns a typed result for mutated transactions and never an internal error', () => {
    return checkCases('valid', 15, ({ mutation, generated }) => {
      const result = readStacksTransaction(mutation, generated.context);
      if (!result.ok) {
        expect(result.reason).not.toEqual('internal-error');
        return;
      }
      const { refusals, signable } = result.reading;
      expect(signable === null).toBe(refusals.length > 0);
      if (signable) expect(signable.serializedTransaction).toEqual(mutation);
    });
  });
});
