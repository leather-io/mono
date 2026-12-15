import { bytesToHex, hexToBytes } from '@stacks/common';
import { ChainId } from '@stacks/network';
import {
  AddressHashMode,
  AddressVersion,
  type ClarityValue,
  ClarityVersion,
  PayloadType,
  type PayloadWire,
  Pc,
  type PostCondition,
  PostConditionMode,
  type PostConditionModeName,
  StacksTransactionWire,
  StacksWireType,
  addressFromPublicKeys,
  addressToString,
  bufferCV,
  contractPrincipalCV,
  createAddress,
  createSingleSigSpendingCondition,
  createSmartContractPayload,
  createStacksPublicKey,
  createStandardAuth,
  listCV,
  makeUnsignedContractCall,
  makeUnsignedContractDeploy,
  makeUnsignedSTXTokenTransfer,
  noneCV,
  privateKeyToAddress,
  serializeCV,
  someCV,
  standardPrincipalCV,
  stringAsciiCV,
  stringUtf8CV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import { isString } from '@leather.io/utils';

import {
  bootAddress,
  buildSequentialTransfer,
  buildVaultTransfer,
  calldata,
  firstKey,
  firstPrivateKey,
  mainnetAddress,
  otherAddress,
  outsiderKey,
  outsiderPrivateKey,
  p2wpkhHash,
  p2wpkhTestnet,
  poxAddress,
  privateKey,
  publicKey,
  recipient,
  savedPolicy,
  secondKey,
  secondPrivateKey,
  sender,
  sequentialVaultAddress,
  sign,
  signerManager,
  singleSig,
  stakeArgs,
  testnetVaultAddress,
  thirdKey,
  thirdPrivateKey,
  threshold,
  unsavedVault,
  vault,
  vaultAddress,
} from './stacks-approval-fixtures';
import { readStacksTransaction } from './stacks-transaction-reading';
import type {
  StacksExpectedSender,
  StacksTransactionReadingContext,
} from './stacks-transaction-reading.types';

const mainnetVaultTransferHex =
  '00000000010405da26d718da973debfa6990066aac69a6db6b106000000000000000000000000000000320000000000002030200000000000516f4b1aa40ed3e9c9990f099736006887e66cae1cc00000000002dc6c000000000000000000000000000000000000000000000000000000000000000000000';
const mainnetVaultAddress = 'SM3D2DNRRVABKVTZTD680CTNCD6KDPTRGC06G4JKK';

const zestSupplyHex =
  '00000000010400a46ff88886c2ef9762d970b4d2c63678835bd39d000000000000002a0000000000000bb8000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000030100000001000216a46ff88886c2ef9762d970b4d2c63678835bd39d010000000059682f00021605b65e5089ed1b09b299fe0d910a82e37570781f12626f72726f772d68656c7065722d76322d3106737570706c79000000010100000000000000000000000059682f00';
const zestSupplier = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';

const mainnetSender = privateKeyToAddress(privateKey, 'mainnet');
const tokenContract = `${otherAddress}.token`;
const noFindings = { refusals: [], cautions: [] };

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

function vaultContext(expectedSender: StacksExpectedSender): StacksTransactionReadingContext {
  return { ...singleSig, expectedSender };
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

function patch(transaction: StacksTransactionWire, from: string, to: string) {
  const fromHex = asciiHex(from);
  const toHex = asciiHex(to);
  if (fromHex.length !== toHex.length) throw new Error('A patch must keep the byte length');
  return transaction.serialize().replace(fromHex, toHex);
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

function buildPoxCall(args: BuildContractCallArgs) {
  return buildContractCall({
    contractAddress: bootAddress,
    contractName: 'pox-5',
    functionName: 'stake',
    functionArgs: stakeArgs(noneCV()),
    ...args,
  });
}

function buildSip10Transfer() {
  return buildContractCall({
    functionArgs: [uintCV(900), standardPrincipalCV(sender), standardPrincipalCV(recipient)],
    postConditions: [Pc.principal(sender).willSendEq(900).ft(tokenContract, 'tkn')],
  });
}

function buildDeploy(contractName: string, codeBody: string) {
  return makeUnsignedContractDeploy({
    contractName,
    codeBody,
    fee: 300n,
    nonce: 3n,
    publicKey,
    network: 'testnet',
  });
}

function payoutCalldata(version: string, hashbytes: string) {
  return calldata(tupleCV({ 'pox-addr': poxAddress(version, hashbytes), 'max-fee': uintCV(1000) }));
}

async function payloadOffset() {
  const transfer = await buildMemoTransfer();
  const memoAndAmountAndRecipient = 34 + 8 + 22;
  return transfer.serializeBytes().length - memoAndAmountAndRecipient - 1;
}

async function withPayload(payloadHex: string) {
  const transfer = await buildMemoTransfer();
  const payloadLength = transfer.serializeBytes().length - (await payloadOffset());
  return `${transfer.serialize().slice(0, -payloadLength * 2)}${payloadHex}`;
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

  test('refuses transfer problems seen in the bytes alone and returns no signable', async () => {
    const toSelf = readStacksTransaction(await buildTransfer(sender), singleSig);
    const toMainnet = readStacksTransaction(await buildTransfer(mainnetAddress), singleSig);
    expect(toSelf.ok && toSelf.reading.refusals).toEqual(['self-transfer']);
    expect(toSelf.ok && toSelf.reading.signable).toBeNull();
    expect(toMainnet.ok && toMainnet.reading.refusals).toEqual(['recipient-network-mismatch']);
    expect(toMainnet.ok && toMainnet.reading.signable).toBeNull();
    const toTestnet = await makeUnsignedSTXTokenTransfer({
      recipient,
      amount: 250n,
      fee: 300n,
      nonce: 7n,
      publicKey,
      network: 'mainnet',
    });
    expect(read(toTestnet, mainnetContext(mainnetSender))).toMatchObject({
      refusals: ['recipient-network-mismatch'],
      signable: null,
    });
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
      postConditionMode: 'unrestricted',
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

  test('fails on trailing bytes', async () => {
    const hex = await buildTransfer(recipient);
    expect(readStacksTransaction(`${hex}00`, singleSig)).toEqual({
      ok: false,
      reason: 'undecodable-transaction',
    });
  });
});

describe('decoding', () => {
  test.each([
    ['an uppercase prefix', (hex: string) => `0X${hex}`],
    ['a doubled prefix', (hex: string) => `0x0x${hex}`],
    ['spaces', (hex: string) => `${hex.slice(0, 10)} ${hex.slice(10)}`],
    ['an odd length', (hex: string) => hex.slice(0, -1)],
    ['missing bytes', (hex: string) => hex.slice(0, -2)],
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

  test('fails as undecodable on an unknown version byte', async () => {
    const hex = await buildTransfer(recipient);
    expect(failure(`01${hex.slice(2)}`)).toEqual('undecodable-transaction');
  });

  test('fails as undecodable on an unknown post-condition mode byte', async () => {
    const hex = (await buildMemoTransfer()).serialize();
    const modeOffset = ((await payloadOffset()) - 5) * 2;
    expect(failure(`${hex.slice(0, modeOffset)}07${hex.slice(modeOffset + 2)}`)).toEqual(
      'undecodable-transaction'
    );
  });

  test('reads the anchor mode', async () => {
    const hex = (await buildMemoTransfer()).serialize();
    const anchorOffset = ((await payloadOffset()) - 6) * 2;
    const offChainOnly = `${hex.slice(0, anchorOffset)}02${hex.slice(anchorOffset + 2)}`;
    expect(read(offChainOnly).anchorMode).toEqual('off-chain-only');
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

  test('fails with invalid-address on a contract address version above 31', async () => {
    const transaction = await buildContractCall({ contractName: 'amm' });
    const contractAddress = `1a${createAddress(otherAddress).hash160}03${asciiHex('amm')}`;
    const forged = transaction
      .serialize()
      .replace(contractAddress, `ff${contractAddress.slice(2)}`);
    expect(failure(forged)).toEqual('invalid-address');
  });

  test('never fails with internal-error on mutated transactions', async () => {
    const seeds = [
      mainnetVaultTransferHex,
      zestSupplyHex,
      (await buildMemoTransfer(true)).serialize(),
      (
        await buildContractCall({
          functionArgs: [
            tupleCV({
              a: uintCV(1),
              b: listCV([stringAsciiCV('hi'), contractPrincipalCV(recipient, 'tok')]),
            }),
          ],
          postConditions: [
            Pc.origin().willSendEq(5).ft(tokenContract, 'tkn'),
            Pc.principal(recipient).willSendGte(1).ustx(),
            Pc.origin().willNotSendAsset().nft(`${tokenContract}::nft`, uintCV(1)),
          ],
        })
      ).serialize(),
    ];
    const vaultMutationContext = vaultContext(unsavedVault(firstKey));
    const mutationsPerSeed = 100;
    const state = { seed: 12345 };
    function random(limit: number) {
      state.seed = (state.seed * 1103515245 + 12345) & 0x7fffffff;
      return state.seed % limit;
    }
    const mutated = seeds.flatMap(seed =>
      Array.from({ length: mutationsPerSeed }, () => {
        const bytes = hexToBytes(seed);
        Array.from({ length: 1 + random(3) }).forEach(() => {
          bytes[random(bytes.length)] = random(256);
        });
        return bytesToHex(bytes.slice(0, bytes.length - random(4)));
      })
    );
    mutated.forEach(hex => {
      [singleSig, vaultMutationContext].forEach(context => {
        expect(failure(hex, context)).not.toEqual('internal-error');
      });
    });
  });
});

describe('post-condition mode', () => {
  test('raises no caution for an account-only post-condition mode', async () => {
    const reading = read(
      await buildContractCall({ functionName: 'claim', postConditionMode: 'originator' })
    );
    expect(reading).toMatchObject({ postConditionMode: 'account-only', ...noFindings });
  });

  test('raises no caution for a strict post-condition mode', async () => {
    const reading = read(await buildContractCall({ functionName: 'claim' }));
    expect(reading).toMatchObject({ postConditionMode: 'strict', ...noFindings });
  });
});

describe('post-condition bounds', () => {
  test('cautions when the sender has an open bound', async () => {
    const openBounds = [
      Pc.principal(sender).willSendGte(1).ustx(),
      Pc.principal(sender).willSendGt(1).ustx(),
      Pc.principal(sender).willMaybeSendAsset().nft(`${tokenContract}::nft`, uintCV(1)),
    ];
    const readings = await Promise.all(
      openBounds.map(async postCondition =>
        read(await buildContractCall({ postConditions: [postCondition] }))
      )
    );
    readings.forEach(reading => {
      expect(reading).toMatchObject({ refusals: [], cautions: ['unbounded-sender-outflow'] });
    });
  });

  test('raises no caution when another principal has an open bound', async () => {
    const reading = read(
      await buildContractCall({ postConditions: [Pc.principal(recipient).willSendGte(1).ustx()] })
    );
    expect(reading).toMatchObject(noFindings);
  });

  test('raises no caution when the sender sends at most an amount', async () => {
    const reading = read(
      await buildContractCall({ postConditions: [Pc.principal(sender).willSendLte(5).ustx()] })
    );
    expect(reading).toMatchObject(noFindings);
  });
});

describe('staking and PoX', () => {
  const unprotected = {
    refusals: [],
    cautions: ['unrestricted-post-condition-mode', 'unprotected-staking'],
  };

  test('raises no caution for an uncovered PoX call in strict mode', async () => {
    const reading = read(await buildPoxCall({}));
    expect(reading).toMatchObject({ payload: { payout: { kind: 'none' } }, ...noFindings });
  });

  test('raises no caution for an uncovered PoX call in account-only mode', async () => {
    expect(read(await buildPoxCall({ postConditionMode: 'originator' }))).toMatchObject(noFindings);
  });

  test('cautions when PoX conditions sit on another principal', async () => {
    const reading = read(
      await buildPoxCall({
        postConditionMode: 'allow',
        postConditions: [
          Pc.principal(recipient).willSendLte(0).ustxToLock(),
          Pc.principal(recipient).willNotPerformPox(),
        ],
      })
    );
    expect(reading.postConditions.map(postCondition => postCondition.party)).toEqual([
      'other',
      'other',
    ]);
    expect(reading).toMatchObject(unprotected);
  });

  test('cautions when only the staking amount is bounded', async () => {
    const reading = read(
      await buildPoxCall({
        postConditionMode: 'allow',
        postConditions: [Pc.origin().willSendLte(5).ustxToLock()],
      })
    );
    expect(reading).toMatchObject(unprotected);
  });

  test('raises no staking caution when the origin bounds it and rules out PoX actions', async () => {
    const reading = read(
      await buildPoxCall({
        postConditionMode: 'allow',
        postConditions: [Pc.origin().willSendEq(0).ustxToLock(), Pc.origin().willNotPerformPox()],
      })
    );
    expect(reading).toMatchObject({
      refusals: [],
      cautions: ['unrestricted-post-condition-mode'],
    });
  });

  test('cautions when the sender lets any contract perform a PoX action', async () => {
    const reading = read(
      await buildContractCall({
        contractName: 'pool',
        functionName: 'join',
        postConditions: [Pc.origin().willPerformPox()],
      })
    );
    expect(reading.postConditions).toMatchObject([
      { kind: 'pox', party: 'sender', condition: 'will-perform' },
    ]);
    expect(reading).toMatchObject({ refusals: [], cautions: ['unspecified-pox-action'] });
  });

  test('cautions about a sender PoX action in a call to an older PoX contract', async () => {
    const reading = read(
      await buildPoxCall({ contractName: 'pox-4', postConditions: [Pc.origin().willPerformPox()] })
    );
    expect(reading).toMatchObject({ refusals: [], cautions: ['unspecified-pox-action'] });
  });

  test('raises no caution for a sender PoX action in a direct pox-5 call', async () => {
    const reading = read(await buildPoxCall({ postConditions: [Pc.origin().willPerformPox()] }));
    expect(reading).toMatchObject(noFindings);
  });

  test('raises no caution for a PoX action on another principal', async () => {
    const reading = read(
      await buildContractCall({
        contractName: 'pool',
        functionName: 'join',
        postConditions: [Pc.principal(recipient).willPerformPox()],
      })
    );
    expect(reading).toMatchObject(noFindings);
  });

  test('cautions when the origin may lock an open-ended amount or perform any PoX action', async () => {
    const openLock = read(
      await buildPoxCall({ postConditions: [Pc.origin().willSendGte(0).ustxToLock()] })
    );
    const anyAction = read(
      await buildPoxCall({
        functionName: 'unstake',
        postConditions: [Pc.origin().mayPerformPox()],
      })
    );
    expect(openLock).toMatchObject({ refusals: [], cautions: ['unbounded-sender-outflow'] });
    expect(anyAction.postConditions).toMatchObject([
      { kind: 'pox', party: 'sender', bound: 'unbounded' },
    ]);
    expect(anyAction).toMatchObject({ refusals: [], cautions: ['unbounded-sender-outflow'] });
  });
});

describe('transfers', () => {
  test('lists a protocol STX transfer with its text memo', async () => {
    expect(read(await buildMemoTransfer()).transfers).toEqual([
      { sender, recipient, amount: 250n, memo: { kind: 'text', text: 'rent' } },
    ]);
  });

  test('lists no transfer and no PoX address for a SIP-10 transfer', async () => {
    const reading = read(await buildSip10Transfer());
    expect(reading.transfers).toEqual([]);
    expect(reading.payload).toMatchObject({ poxAddresses: [] });
  });

  test('lists an STX transfer to a contract principal', async () => {
    const reading = read(await buildTransfer(`${recipient}.vault-box`));
    expect(reading.transfers).toMatchObject([{ recipient: `${recipient}.vault-box` }]);
  });

  test.each([
    ['a uint', `0001${'00'.repeat(16)}`],
    ['a string', `000d0000000548656c6c6f`],
  ])('fails with invalid-recipient on %s recipient', async (_label, recipientHex) => {
    const hex = await withPayload(`${recipientHex}${'00'.repeat(8)}${'00'.repeat(34)}`);
    expect(failure(hex)).toEqual('invalid-recipient');
  });

  test('fails with invalid-name on a recipient contract name over 40 bytes', async () => {
    expect(failure(await buildTransfer(`${recipient}.${'a'.repeat(41)}`))).toEqual('invalid-name');
  });

  test('fails on an STX transfer that carries post conditions', async () => {
    const transaction = await buildMemoTransfer();
    const call = await buildContractCall({
      postConditions: [Pc.principal(recipient).willSendLte(5).ustx()],
    });
    transaction.postConditions.values.push(...call.postConditions.values);
    expect(failure(transaction)).toEqual('token-transfer-with-post-conditions');
  });

  test('raises no caution for the post-condition mode of an STX transfer', async () => {
    const transaction = await buildMemoTransfer();
    transaction.postConditionMode = PostConditionMode.Allow;
    expect(read(transaction)).toMatchObject({ postConditionMode: 'unrestricted', ...noFindings });
  });
});

describe('PoX addresses in arguments', () => {
  function setPayoutConfigArgs(version: string, hashbytes: string) {
    return [poxAddress(version, hashbytes), uintCV(1000), uintCV(5000)];
  }

  function buildSetPayoutConfig(functionArgs: ClarityValue[]) {
    return buildContractCall({
      contractName: 'signer-manager',
      functionName: 'set-payout-config',
      functionArgs,
    });
  }

  test('lists the address of a testnet set-payout-config call without a caution', async () => {
    const reading = read(await buildSetPayoutConfig(setPayoutConfigArgs('04', p2wpkhHash)));
    expect(reading).toMatchObject({
      payload: {
        poxAddresses: [
          {
            argumentIndex: 0,
            kind: 'address',
            version: 4,
            hashbytes: p2wpkhHash,
            bitcoinAddress: p2wpkhTestnet,
          },
        ],
      },
      ...noFindings,
    });
    const nested = read(
      await buildContractCall({
        functionArgs: [
          tupleCV({ version: bufferCV(hexToBytes('04')), inner: poxAddress('04', p2wpkhHash) }),
        ],
      })
    );
    expect(nested).toMatchObject({
      payload: {
        poxAddresses: [{ argumentIndex: 0, kind: 'address', bitcoinAddress: p2wpkhTestnet }],
      },
      ...noFindings,
    });
  });

  test('lists the address of a mainnet set-payout-config call', async () => {
    const transaction = await makeUnsignedContractCall({
      contractAddress: zestSupplier,
      contractName: 'signer-manager',
      functionName: 'set-payout-config',
      functionArgs: setPayoutConfigArgs('00', '62e907b15cbf27d5425399ebf6f0fb50ebb88f18'),
      fee: 300n,
      nonce: 2n,
      publicKey,
      network: 'mainnet',
    });
    expect(read(transaction, mainnetContext(mainnetSender))).toMatchObject({
      payload: {
        poxAddresses: [
          {
            argumentIndex: 0,
            kind: 'address',
            bitcoinAddress: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
          },
        ],
      },
      ...noFindings,
    });
  });

  test('cautions about an unreadable address and keeps the raw argument', async () => {
    const reading = read(await buildContractCall({ functionArgs: [poxAddress('07', p2wpkhHash)] }));
    expect(reading).toMatchObject({
      payload: {
        poxAddresses: [{ argumentIndex: 0, kind: 'unreadable' }],
        functionArgs: [
          { type: 'tuple', display: `(tuple (hashbytes 0x${p2wpkhHash}) (version 0x07))` },
        ],
      },
      refusals: [],
      cautions: ['unreadable-pox-address'],
    });
    const unreadable = [
      tupleCV({
        version: bufferCV(hexToBytes('04')),
        hashbytes: bufferCV(hexToBytes(p2wpkhHash)),
        extra: poxAddress('04', '22'.repeat(20)),
      }),
      tupleCV({
        version: bufferCV(hexToBytes('04')),
        hashbytes: bufferCV(hexToBytes(p2wpkhHash)),
        extra: uintCV(1),
      }),
      poxAddress('', p2wpkhHash),
      poxAddress('0004', p2wpkhHash),
      poxAddress('07', '11'.repeat(32)),
      poxAddress('04', '11'.repeat(32)),
    ];
    const readings = await Promise.all(
      unreadable.map(async argument =>
        read(await buildSetPayoutConfig([argument, uintCV(1000), uintCV(5000)]))
      )
    );
    readings.forEach(entry => {
      expect(entry).toMatchObject({
        payload: { poxAddresses: [{ argumentIndex: 0, kind: 'unreadable' }] },
        refusals: [],
        cautions: ['unreadable-pox-address'],
      });
    });
  });

  test('does not add the pox-5 settings address to the list', async () => {
    const reading = read(
      await buildPoxCall({ functionArgs: stakeArgs(payoutCalldata('04', p2wpkhHash)) })
    );
    expect(reading.payload).toMatchObject({ payout: { kind: 'address' }, poxAddresses: [] });
  });

  test('leaves token transfers and deploys without a list', async () => {
    const transfer = read(await buildMemoTransfer());
    const deploy = read(await buildDeploy('app', '(define-read-only (ping) u1)'));
    expect(transfer.payload).not.toHaveProperty('poxAddresses');
    expect(deploy.payload).not.toHaveProperty('poxAddresses');
  });

  test('never fails on hostile address-like values', async () => {
    const hostile = [
      tupleCV({
        version: bufferCV(new Uint8Array(1).fill(255)),
        hashbytes: bufferCV(new Uint8Array(0)),
      }),
      tupleCV({
        version: bufferCV(hexToBytes('06')),
        hashbytes: bufferCV(new Uint8Array(32).fill(255)),
      }),
      listCV(Array.from({ length: 30 }, () => poxAddress('05', '00'.repeat(32)))),
      Array.from({ length: 31 }).reduce<ClarityValue>(
        value => someCV(value),
        poxAddress('04', p2wpkhHash)
      ),
    ];
    expect(failure(await buildContractCall({ functionArgs: hostile }))).toBeNull();
  });
});

describe('pox-5 payout settings', () => {
  function buildStake(settings: ClarityValue, contractAddress = bootAddress) {
    return buildPoxCall({ contractAddress, functionArgs: stakeArgs(settings) });
  }

  test('reads the payout address without a caution and keeps the raw argument', async () => {
    const reading = read(await buildStake(payoutCalldata('04', p2wpkhHash)));
    const settingsHex = serializeCV(
      tupleCV({ 'pox-addr': poxAddress('04', p2wpkhHash), 'max-fee': uintCV(1000) })
    );
    expect(reading).toMatchObject({
      payload: {
        payout: {
          kind: 'address',
          version: 4,
          hashbytes: p2wpkhHash,
          bitcoinAddress: p2wpkhTestnet,
          maxFee: 1000n,
          minClaim: null,
        },
        functionArgs: [{}, {}, {}, {}, { type: 'some', display: `(some 0x${settingsHex})` }],
      },
      ...noFindings,
    });
  });

  test('cautions when the payout settings cannot be read', async () => {
    const reading = read(await buildStake(payoutCalldata('07', p2wpkhHash)));
    expect(reading).toMatchObject({
      payload: { payout: { kind: 'unreadable' } },
      refusals: [],
      cautions: ['unreadable-payout-settings'],
    });
  });

  test('reads no payout for pox-5 at another address or for another pox-5 function', async () => {
    const elsewhere = read(await buildStake(payoutCalldata('07', p2wpkhHash), otherAddress));
    const unstake = read(
      await buildPoxCall({ functionName: 'unstake', functionArgs: [signerManager] })
    );
    expect(elsewhere).toMatchObject({ payload: { payout: null }, ...noFindings });
    expect(unstake).toMatchObject({ payload: { payout: null }, ...noFindings });
  });
});

describe('names and values', () => {
  test('fails with invalid-name on a contract name outside the Clarity grammar', async () => {
    const forged = [
      patch(await buildContractCall({ contractName: 'abcdef' }), 'abcdef', 'abc.ef'),
      patch(await buildContractCall({ contractName: 'qqqqq' }), 'qqqqq', 'tr\nan'),
      patch(await buildContractCall({ contractName: 'qqqqqqq' }), 'qqqqqqq', 'tr\u{202e}an'),
      await buildContractCall({ contractName: 'a'.repeat(41) }),
    ];
    forged.forEach(transaction => {
      expect(failure(transaction)).toEqual('invalid-name');
    });
  });

  test('fails with invalid-name on a function name outside the Clarity grammar', async () => {
    const transaction = await buildContractCall({ functionName: 'qqqqq' });
    expect(failure(patch(transaction, 'qqqqq', 'tr\nan'))).toEqual('invalid-name');
  });

  test('fails with invalid-name on a post-condition asset outside the Clarity grammar', async () => {
    const transaction = await buildContractCall({
      postConditions: [Pc.principal(sender).willSendEq(1).ft(tokenContract, 'qqqqqqqqqq')],
    });
    expect(failure(patch(transaction, 'qqqqqqqqqq', 'sB\u{336}TC \u{3164}'))).toEqual(
      'invalid-name'
    );
  });

  test('fails on arguments the chain rejects', async () => {
    const deep = Array.from({ length: 600 }).reduce<ClarityValue>(
      value => listCV([value]),
      uintCV(1)
    );
    const longName = contractPrincipalCV(recipient, 'a'.repeat(41));
    const codeName = patch(
      await buildContractCall({
        functionArgs: [listCV([contractPrincipalCV(recipient, 'q'.repeat(29))])],
      }),
      'q'.repeat(29),
      "x) '".padEnd(29, 'Q')
    );
    expect(failure(await buildContractCall({ functionArgs: [deep] }))).toEqual(
      'invalid-clarity-value'
    );
    expect(failure(await buildContractCall({ functionArgs: [stringAsciiCV('a\u{1}b')] }))).toEqual(
      'invalid-clarity-value'
    );
    expect(failure(await buildContractCall({ functionArgs: [longName] }))).toEqual('invalid-name');
    expect(failure(codeName)).toEqual('invalid-name');
  });

  test('describes a contract deploy', async () => {
    const transaction = await makeUnsignedContractDeploy({
      contractName: 'hello',
      codeBody: '(define-read-only (hello) "world")',
      clarityVersion: ClarityVersion.Clarity3,
      fee: 300n,
      nonce: 3n,
      publicKey,
      network: 'testnet',
    });
    const reading = read(transaction);
    expect(reading.payload).toEqual({
      kind: 'contract-deploy',
      contractName: 'hello',
      codeBody: '(define-read-only (hello) "world")',
      clarityVersion: ClarityVersion.Clarity3,
    });
    expect(reading).toMatchObject(noFindings);
  });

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

  test.each([
    ['a right-to-left override', 'a\u{202e}\n'],
    ['a carriage return', 'abc\r\n'],
    ['a Cyrillic letter', 'tr\u{430}n'],
    ['a NUL byte', 'abc\u{0}d'],
  ])('fails with invalid-code-body on code with %s', async (_label, replacement) => {
    const transaction = await buildDeploy('hello', '(define-public (f) (ok u1)) ;; QQQQQ');
    expect(failure(patch(transaction, 'QQQQQ', replacement))).toEqual('invalid-code-body');
  });

  test('accepts tabs and newlines in deploy code', async () => {
    const reading = read(await buildDeploy('hello', '(define-public (f)\n\t(ok u1))'));
    expect(reading).toMatchObject(noFindings);
  });

  test('fails with invalid-name on a deploy name over 40 bytes', async () => {
    expect(failure(await buildDeploy('a'.repeat(41), '(ok 1)'))).toEqual('invalid-name');
  });

  test.each([
    ['a contract principal', contractPrincipalCV(zestSupplier, 'pool')],
    ['a nested principal', listCV([tupleCV({ to: someCV(standardPrincipalCV(zestSupplier)) })])],
  ])('cautions when an argument holds %s of another network', async (_label, argument) => {
    const reading = read(await buildContractCall({ functionArgs: [uintCV(1), argument] }));
    expect(reading).toMatchObject({ refusals: [], cautions: ['argument-network-mismatch'] });
  });

  test('displays arguments in full without a caution for principals of the transaction network', async () => {
    const principals = Array.from({ length: 40 }, () => standardPrincipalCV(sender));
    const reading = read(
      await buildContractCall({
        functionArgs: [
          standardPrincipalCV(recipient),
          contractPrincipalCV(otherAddress, 'token'),
          stringUtf8CV('pay \u{202e}evil\u{202c} ok'),
          listCV([...principals, standardPrincipalCV(recipient)]),
        ],
      })
    );
    expect(reading).toMatchObject({
      payload: {
        functionArgs: [
          {},
          {},
          { type: 'utf8', display: 'u"pay \\u{202e}evil\\u{202c} ok"' },
          {
            display: `(list ${[...principals.map(() => sender), recipient].map(address => `'${address}`).join(' ')})`,
          },
        ],
      },
      ...noFindings,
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

  test('refuses a single-sig request whose transaction has a multisig sender', async () => {
    const reading = read(await buildVaultTransfer(), {
      ...singleSig,
      signingAccount: { address: testnetVaultAddress },
    });
    expect(reading).toMatchObject({
      isMultiSigSender: true,
      refusals: ['sender-kind-mismatch'],
      signable: null,
    });
  });

  test('refuses a co-signer when another vault sends the transaction', async () => {
    const reading = read(
      await buildVaultTransfer(),
      vaultContext({
        kind: 'vault',
        address: vaultAddress([firstKey, secondKey, outsiderKey]),
        signerPublicKey: firstKey,
      })
    );
    expect(reading).toMatchObject({ refusals: ['sender-mismatch'], signable: null });
  });
});

describe('fees', () => {
  test('shows who pays and both fees for a sponsored transaction', async () => {
    const transaction = await buildMemoTransfer(true);
    transaction.setSponsor(
      createSingleSigSpendingCondition(AddressHashMode.P2PKH, outsiderKey, 5, 900)
    );
    const reading = read(transaction);
    expect(reading.fee).toEqual({
      payer: 'sponsor',
      senderFee: transaction.auth.spendingCondition.fee,
      sponsorFee: 900n,
    });
    expect(reading.nonce).toEqual(7n);
  });
});

describe('vaults', () => {
  test('verifies a co-signer of a saved vault and counts the signatures', async () => {
    const unsigned = read(await buildVaultTransfer(), vaultContext(vault(firstKey)));
    expect(unsigned).toMatchObject({
      sender: testnetVaultAddress,
      signerMembership: 'verified',
      ...noFindings,
    });
    expect(unsigned.vaultSignatures).toEqual({
      status: 'known',
      required: 2,
      present: 0,
      signerHasSigned: false,
    });
    const signedByThird = read(
      sign(await buildVaultTransfer(), thirdPrivateKey),
      vaultContext(vault(secondKey))
    );
    expect(signedByThird).toMatchObject({
      vaultSignatures: { status: 'known', present: 1 },
      ...noFindings,
    });
  });

  test('turns the findings about a co-signer into refusals', async () => {
    const signedByFirst = sign(await buildVaultTransfer(), firstPrivateKey);
    const fullySigned = sign(await buildVaultTransfer(), firstPrivateKey, secondPrivateKey);
    fullySigned.appendPubkey(thirdKey);
    const unsigned = await buildVaultTransfer();
    expect(read(signedByFirst, vaultContext(vault(firstKey)))).toMatchObject({
      refusals: ['signer-already-signed'],
      signable: null,
    });
    expect(read(fullySigned, vaultContext(vault(thirdKey))).refusals).toEqual([
      'enough-signatures',
    ]);
    expect(read(unsigned, vaultContext(vault(outsiderKey))).refusals).toEqual([
      'signer-not-in-vault',
    ]);
    expect(read(unsigned, vaultContext(vault('not a key'))).refusals).toEqual([
      'invalid-vault-key',
    ]);
  });

  test('turns the findings about keys, signatures and signing order into refusals', async () => {
    const otherPolicy = { publicKeys: [firstKey, secondKey, outsiderKey], threshold };
    const signedByOutsider = sign(
      await buildVaultTransfer(),
      outsiderPrivateKey,
      outsiderPrivateKey
    );
    const signedBySecond = sign(await buildSequentialTransfer(), secondPrivateKey);
    expect(
      read(await buildVaultTransfer(), vaultContext(vault(firstKey, otherPolicy)))
    ).toMatchObject({ refusals: ['vault-keys-mismatch'], signable: null });
    expect(read(signedByOutsider, vaultContext(vault(secondKey)))).toMatchObject({
      refusals: ['signature-outside-vault'],
      signable: null,
    });
    expect(
      read(signedBySecond, vaultContext(vault(firstKey, savedPolicy, sequentialVaultAddress)))
    ).toMatchObject({ refusals: ['signer-out-of-order'], signable: null });
  });

  test('cautions when the keys of a vault repeat a key', async () => {
    const repeatedKeys = [firstKey, firstKey, secondKey];
    const repeatedAddress = vaultAddress(repeatedKeys);
    const reading = read(
      await buildVaultTransfer(repeatedKeys),
      vaultContext(vault(secondKey, { publicKeys: repeatedKeys, threshold }, repeatedAddress))
    );
    expect(reading).toMatchObject({
      sender: repeatedAddress,
      signerMembership: 'verified',
      refusals: [],
      cautions: ['vault-repeated-key'],
    });
  });
});
