import { bytesToHex, hexToBytes } from '@stacks/common';
import {
  AddressHashMode,
  AddressVersion,
  type ClarityValue,
  ClarityVersion,
  PayloadType,
  type PayloadWire,
  Pc,
  type PostCondition,
  type PostConditionModeName,
  StacksTransactionWire,
  StacksWireType,
  TransactionSigner,
  addressFromPublicKeys,
  addressToString,
  bufferCV,
  compressPublicKey,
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
  privateKeyToPublic,
  serializeCV,
  someCV,
  standardPrincipalCV,
  stringAsciiCV,
  stringUtf8CV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import { ChainId } from '@leather.io/models';
import {
  type StacksExpectedSender,
  type StacksVaultPolicy,
  deriveStxMultisigAddress,
} from '@leather.io/stacks';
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
function publicKeyOf(privateKey: string) {
  return compressPublicKey(privateKeyToPublic(privateKey));
}

const testPublicKey = publicKeyOf(testPrivateKey);
const testnetSender = privateKeyToAddress(testPrivateKey, 'testnet');
const mainnetSender = privateKeyToAddress(testPrivateKey, 'mainnet');
const testnetRecipient = 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP';
const testnetTokenAddress = 'ST2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3W2CK11A';
const testnetTokenContract = `${testnetTokenAddress}.token`;
const emptyHex = '';
const testnetBootAddress = 'ST000000000000000000002AMW42H';

const firstMemberPrivateKey = `${'1'.repeat(64)}01`;
const secondMemberPrivateKey = `${'2'.repeat(64)}01`;
const firstMemberPublicKey = publicKeyOf(firstMemberPrivateKey);
const thirdMemberPublicKey = publicKeyOf(`${'3'.repeat(64)}01`);
const vaultMemberPublicKeys = [
  firstMemberPublicKey,
  publicKeyOf(secondMemberPrivateKey),
  thirdMemberPublicKey,
];
const outsiderPublicKey = publicKeyOf(`${'4'.repeat(64)}01`);
const vaultThreshold = 2;
const testnetVaultAddress = deriveStxMultisigAddress({
  publicKeys: vaultMemberPublicKeys,
  threshold: vaultThreshold,
  chainId: ChainId.Testnet,
});
const otherTestnetVaultAddress = deriveStxMultisigAddress({
  publicKeys: [...vaultMemberPublicKeys.slice(0, 2), outsiderPublicKey],
  threshold: vaultThreshold,
  chainId: ChainId.Testnet,
});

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

function vault(
  address: string,
  signerPublicKey: string,
  savedPolicy?: StacksVaultPolicy
): StacksExpectedSender {
  return { kind: 'vault', address, signerPublicKey, savedPolicy };
}

const savedVaultPolicy: StacksVaultPolicy = {
  publicKeys: vaultMemberPublicKeys,
  threshold: vaultThreshold,
};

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

function vaultContext(expectedSender: StacksExpectedSender): StacksTransactionApprovalContext {
  return { ...testnetContext, expectedSender };
}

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

function failure(
  transaction: StacksTransactionWire | string,
  context: StacksTransactionApprovalContext = testnetContext
) {
  const result = createStacksTransactionApproval(serialized(transaction), context);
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

function buildTestnetVaultTransfer(useNonSequentialMultiSig = true) {
  return makeUnsignedSTXTokenTransfer({
    recipient: testnetRecipient,
    amount: 250n,
    fee: 300n,
    nonce: 0n,
    publicKeys: vaultMemberPublicKeys,
    numSignatures: vaultThreshold,
    useNonSequentialMultiSig,
    network: 'testnet',
  });
}

function buildTestnetTransfer(sponsored = false) {
  return makeUnsignedSTXTokenTransfer({
    recipient: testnetRecipient,
    amount: 250n,
    memo: 'rent',
    fee: 300n,
    nonce: 7n,
    publicKey: testPublicKey,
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
  contractAddress = testnetTokenAddress,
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
    publicKey: testPublicKey,
    network: 'testnet',
  });
}

const signerManager = contractPrincipalCV(testnetTokenAddress, 'signer-manager');
const payoutHash = '751e76e8199196d454941c45d1b3a323f1433bd6';
const payoutAddress = 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx';

function stakeArgs(calldata: ClarityValue) {
  return [signerManager, uintCV(1000), uintCV(1), uintCV(100), calldata];
}

function payoutCalldata(version: string, hashbytes: string) {
  const settings = tupleCV({
    'pox-addr': tupleCV({
      version: bufferCV(hexToBytes(version)),
      hashbytes: bufferCV(hexToBytes(hashbytes)),
    }),
    'max-fee': uintCV(1000),
  });
  return someCV(bufferCV(hexToBytes(serializeCV(settings))));
}

function buildSip10Transfer() {
  return buildContractCall({
    functionArgs: [
      uintCV(900),
      standardPrincipalCV(testnetSender),
      standardPrincipalCV(testnetRecipient),
    ],
    postConditions: [Pc.principal(testnetSender).willSendEq(900).ft(testnetTokenContract, 'tkn')],
  });
}

async function withPayload(payloadHex: string) {
  const transfer = await buildTestnetTransfer();
  const payloadLength = transfer.serializeBytes().length - (await payloadOffset());
  return `${transfer.serialize().slice(0, -payloadLength * 2)}${payloadHex}`;
}

async function payloadOffset() {
  const transfer = await buildTestnetTransfer();
  const memoAndAmountAndRecipient = 34 + 8 + 22;
  return transfer.serializeBytes().length - memoAndAmountAndRecipient - 1;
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
    recipient: standardPrincipalCV(testnetRecipient),
  },
  {
    type: StacksWireType.Payload,
    payloadType: PayloadType.NakamotoCoinbase,
    coinbaseBytes: new Uint8Array(32),
    vrfProof: new Uint8Array(80),
  },
  { type: StacksWireType.Payload, payloadType: PayloadType.PoisonMicroblock },
];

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
    const { state } = approve(zestSupplyHex, mainnetContext(vaultTransferRecipient));
    expect(state.status).toEqual('blocked');
    expect('signable' in state).toBe(false);
  });

  test.each([
    ['an uppercase prefix', (hex: string) => `0X${hex}`],
    ['a doubled prefix', (hex: string) => `0x0x${hex}`],
    ['spaces', (hex: string) => `${hex.slice(0, 10)} ${hex.slice(10)}`],
    ['an odd length', (hex: string) => hex.slice(0, -1)],
    ['a character that is not hex', (hex: string) => `${hex.slice(0, -2)}zz`],
    ['nothing', () => emptyHex],
    ['trailing bytes', (hex: string) => `${hex}00`],
    ['missing bytes', (hex: string) => hex.slice(0, -2)],
  ])('returns an undecodable-transaction result for hex with %s', async (_label, change) => {
    const transaction = await buildTestnetTransfer();
    expect(failure(change(transaction.serialize()))).toEqual('undecodable-transaction');
  });

  test('returns an undecodable-transaction result for bytes that are not a transaction', () => {
    expect(failure('00ff')).toEqual('undecodable-transaction');
  });

  test('returns a non-canonical-transaction result for a memo that is not UTF-8', async () => {
    const hex = (await buildTestnetTransfer()).serialize();
    const memoHexLength = 68;
    const invalidMemo = 'fffe61'.padEnd(memoHexLength, '0');
    expect(failure(`${hex.slice(0, -memoHexLength)}${invalidMemo}`)).toEqual(
      'non-canonical-transaction'
    );
  });

  test('returns an invalid-name result for a dotted contract name', async () => {
    const transaction = await buildContractCall({ contractName: 'abcdef' });
    expect(failure(patch(transaction, 'abcdef', 'abc.ef'))).toEqual('invalid-name');
  });

  test('returns an undecodable-transaction result for an unknown version byte', async () => {
    const hex = (await buildTestnetTransfer()).serialize();
    expect(failure(`01${hex.slice(2)}`)).toEqual('undecodable-transaction');
  });

  test('returns an undecodable-transaction result for an unknown post-condition mode byte', async () => {
    const hex = (await buildTestnetTransfer()).serialize();
    const modeOffset = ((await payloadOffset()) - 5) * 2;
    expect(failure(`${hex.slice(0, modeOffset)}07${hex.slice(modeOffset + 2)}`)).toEqual(
      'undecodable-transaction'
    );
  });

  test('reads the anchor mode', async () => {
    const hex = (await buildTestnetTransfer()).serialize();
    const anchorOffset = ((await payloadOffset()) - 6) * 2;
    const offChainOnly = `${hex.slice(0, anchorOffset)}02${hex.slice(anchorOffset + 2)}`;
    expect(approve(offChainOnly, testnetContext).anchorMode).toEqual('off-chain-only');
  });

  test.each(unsupportedPayloads)(
    'returns an unsupported-payload result for a $payloadType payload',
    async payload => {
      const transfer = await buildTestnetTransfer();
      const transaction = new StacksTransactionWire({
        auth: transfer.auth,
        payload,
        network: 'testnet',
      });
      expect(failure(transaction)).toEqual('unsupported-payload');
    }
  );
});

describe('post-condition mode', () => {
  test('warns for an unrestricted post-condition mode', () => {
    const approval = approve(zestSupplyHex, mainnetContext(zestSupplier));
    expect(approval.postConditionMode).toEqual('unrestricted');
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['unrestricted-post-condition-mode', 'unprotected-staking'],
    });
  });

  test('does not warn for an account-only post-condition mode', async () => {
    const approval = approve(
      await buildContractCall({ functionName: 'claim', postConditionMode: 'originator' }),
      testnetContext
    );
    expect(approval.postConditionMode).toEqual('account-only');
    expect(approval.state.status).toEqual('ready');
  });

  test('does not warn for a strict post-condition mode', async () => {
    const approval = approve(await buildContractCall({ functionName: 'claim' }), testnetContext);
    expect(approval.postConditionMode).toEqual('strict');
    expect(approval.state.status).toEqual('ready');
  });
});

describe('post-condition bounds', () => {
  test.each([
    ['at least an STX amount', Pc.principal(testnetSender).willSendGte(1).ustx()],
    ['more than an STX amount', Pc.principal(testnetSender).willSendGt(1).ustx()],
    [
      'maybe an NFT',
      Pc.principal(testnetSender)
        .willMaybeSendAsset()
        .nft(`${testnetTokenContract}::nft`, uintCV(1)),
    ],
  ])('warns when the sender may send %s', async (_label, postCondition) => {
    const approval = approve(
      await buildContractCall({ postConditions: [postCondition] }),
      testnetContext
    );
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['unbounded-sender-outflow'],
    });
  });

  test('does not warn when another principal has an open bound', async () => {
    const approval = approve(
      await buildContractCall({
        postConditions: [Pc.principal(testnetRecipient).willSendGte(1).ustx()],
      }),
      testnetContext
    );
    expect(approval.state.status).toEqual('ready');
  });

  test('does not warn when the sender sends at most an amount', async () => {
    const approval = approve(
      await buildContractCall({
        postConditions: [Pc.principal(testnetSender).willSendLte(5).ustx()],
      }),
      testnetContext
    );
    expect(approval.state.status).toEqual('ready');
  });
});

describe('staking and PoX', () => {
  function buildPoxCall(args: BuildContractCallArgs) {
    return buildContractCall({
      contractAddress: testnetBootAddress,
      contractName: 'pox-5',
      functionName: 'stake',
      functionArgs: stakeArgs(noneCV()),
      ...args,
    });
  }

  test('does not warn about an uncovered PoX call in strict mode', async () => {
    expect(approve(await buildPoxCall({}), testnetContext).state.status).toEqual('ready');
  });

  test('does not warn about an uncovered PoX call in account-only mode', async () => {
    const approval = approve(
      await buildPoxCall({ postConditionMode: 'originator' }),
      testnetContext
    );
    expect(approval.state.status).toEqual('ready');
  });

  test('warns that an unrestricted call can change the staking position', async () => {
    const approval = approve(
      await buildContractCall({
        contractName: 'pool',
        functionName: 'join',
        postConditionMode: 'allow',
      }),
      testnetContext
    );
    expect(approval.state).toMatchObject({
      reasons: ['unrestricted-post-condition-mode', 'unprotected-staking'],
    });
  });

  test('warns when PoX conditions sit on another principal', async () => {
    const approval = approve(
      await buildPoxCall({
        postConditionMode: 'allow',
        postConditions: [
          Pc.principal(testnetRecipient).willSendLte(0).ustxToLock(),
          Pc.principal(testnetRecipient).willNotPerformPox(),
        ],
      }),
      testnetContext
    );
    expect(approval.postConditions.map(postCondition => postCondition.party)).toEqual([
      'other',
      'other',
    ]);
    expect(approval.state).toMatchObject({
      reasons: ['unrestricted-post-condition-mode', 'unprotected-staking'],
    });
  });

  test('warns when only the staking amount is bounded', async () => {
    const approval = approve(
      await buildPoxCall({
        postConditionMode: 'allow',
        postConditions: [Pc.origin().willSendLte(5).ustxToLock()],
      }),
      testnetContext
    );
    expect(approval.state).toMatchObject({
      reasons: ['unrestricted-post-condition-mode', 'unprotected-staking'],
    });
  });

  test('does not warn about staking when the origin bounds it and rules out PoX actions', async () => {
    const approval = approve(
      await buildPoxCall({
        postConditionMode: 'allow',
        postConditions: [Pc.origin().willSendEq(0).ustxToLock(), Pc.origin().willNotPerformPox()],
      }),
      testnetContext
    );
    expect(approval.state).toMatchObject({ reasons: ['unrestricted-post-condition-mode'] });
  });

  test('warns when the sender may perform any PoX action', async () => {
    const approval = approve(
      await buildPoxCall({
        functionName: 'unstake',
        postConditions: [Pc.origin().mayPerformPox()],
      }),
      testnetContext
    );
    expect(approval.postConditions).toMatchObject([
      { kind: 'pox', party: 'sender', bound: 'unbounded' },
    ]);
    expect(approval.state).toMatchObject({ reasons: ['unbounded-sender-outflow'] });
  });

  test('warns when the sender lets any contract perform a PoX action', async () => {
    const approval = approve(
      await buildContractCall({
        contractName: 'pool',
        functionName: 'join',
        postConditions: [Pc.origin().willPerformPox()],
      }),
      testnetContext
    );
    expect(approval.postConditions).toMatchObject([
      { kind: 'pox', party: 'sender', condition: 'will-perform' },
    ]);
    expect(approval.state).toMatchObject({ status: 'warned', reasons: ['unspecified-pox-action'] });
  });

  test('warns about a sender PoX action in a call to an older PoX contract', async () => {
    const approval = approve(
      await buildPoxCall({ contractName: 'pox-4', postConditions: [Pc.origin().willPerformPox()] }),
      testnetContext
    );
    expect(approval.state).toMatchObject({ reasons: ['unspecified-pox-action'] });
  });

  test('does not warn about a sender PoX action in a direct pox-5 call', async () => {
    const approval = approve(
      await buildPoxCall({ postConditions: [Pc.origin().willPerformPox()] }),
      testnetContext
    );
    expect(approval.state.status).toEqual('ready');
  });

  test('does not warn about a PoX action on another principal', async () => {
    const approval = approve(
      await buildContractCall({
        contractName: 'pool',
        functionName: 'join',
        postConditions: [Pc.principal(testnetRecipient).willPerformPox()],
      }),
      testnetContext
    );
    expect(approval.state.status).toEqual('ready');
  });

  test('warns when the origin may lock an open-ended amount', async () => {
    const approval = approve(
      await buildPoxCall({ postConditions: [Pc.origin().willSendGte(0).ustxToLock()] }),
      testnetContext
    );
    expect(approval.state).toMatchObject({ reasons: ['unbounded-sender-outflow'] });
  });
});

describe('transfers', () => {
  test('lists a protocol STX transfer', async () => {
    expect(approve(await buildTestnetTransfer(), testnetContext).transfers).toEqual([
      {
        sender: testnetSender,
        recipient: testnetRecipient,
        amount: 250n,
        memo: { kind: 'text', text: 'rent' },
      },
    ]);
  });

  test('does not list a SIP-10 transfer', async () => {
    expect(approve(await buildSip10Transfer(), testnetContext).transfers).toEqual([]);
  });

  test('lists an STX transfer to a contract principal', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: `${testnetRecipient}.vault-box`,
      amount: 250n,
      fee: 300n,
      nonce: 7n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(approve(transaction, testnetContext).transfers).toMatchObject([
      { recipient: `${testnetRecipient}.vault-box` },
    ]);
  });

  test('reads an STX memo with hidden characters as bytes', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: testnetRecipient,
      amount: 250n,
      memo: '104829\u{3164}',
      fee: 300n,
      nonce: 7n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(approve(transaction, testnetContext).transfers).toMatchObject([
      { memo: { kind: 'bytes', hex: '313034383239e385a4' } },
    ]);
  });

  test.each([
    ['a uint', `0001${'00'.repeat(16)}`],
    ['a string', `000d0000000548656c6c6f`],
  ])('returns an invalid-recipient result for %s recipient', async (_label, recipient) => {
    const hex = await withPayload(`${recipient}${'00'.repeat(8)}${'00'.repeat(34)}`);
    expect(failure(hex)).toEqual('invalid-recipient');
  });

  test('blocks a transfer to an address of another network', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: testnetRecipient,
      amount: 250n,
      fee: 300n,
      nonce: 7n,
      publicKey: testPublicKey,
      network: 'mainnet',
    });
    expect(approve(transaction, mainnetContext(mainnetSender)).state).toEqual({
      status: 'blocked',
      reasons: ['recipient-network-mismatch'],
    });
  });

  test('returns a result for an STX transfer that carries post conditions', async () => {
    const transaction = await buildTestnetTransfer();
    const call = await buildContractCall({
      postConditions: [Pc.principal(testnetRecipient).willSendLte(5).ustx()],
    });
    transaction.postConditions.values.push(...call.postConditions.values);
    expect(failure(transaction)).toEqual('token-transfer-with-post-conditions');
  });

  test('does not warn about the post-condition mode of an STX transfer', async () => {
    const transaction = await buildTestnetTransfer();
    transaction.postConditionMode = 1;
    expect(approve(transaction, testnetContext).state.status).toEqual('ready');
  });
});

describe('PoX addresses in arguments', () => {
  function poxAddressCV(version: string, hashbytes: string) {
    return tupleCV({
      version: bufferCV(hexToBytes(version)),
      hashbytes: bufferCV(hexToBytes(hashbytes)),
    });
  }

  function setPayoutConfigArgs(version: string, hashbytes: string) {
    return [poxAddressCV(version, hashbytes), uintCV(1000), uintCV(5000)];
  }

  test('lists the address of a testnet set-payout-config call without a warning', async () => {
    const approval = approve(
      await buildContractCall({
        contractName: 'signer-manager',
        functionName: 'set-payout-config',
        functionArgs: setPayoutConfigArgs('04', payoutHash),
      }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({
      poxAddresses: [
        {
          argumentIndex: 0,
          kind: 'address',
          version: 4,
          hashbytes: payoutHash,
          bitcoinAddress: payoutAddress,
        },
      ],
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('lists the address of a mainnet set-payout-config call', async () => {
    const transaction = await makeUnsignedContractCall({
      contractAddress: zestSupplier,
      contractName: 'signer-manager',
      functionName: 'set-payout-config',
      functionArgs: setPayoutConfigArgs('00', '62e907b15cbf27d5425399ebf6f0fb50ebb88f18'),
      fee: 300n,
      nonce: 2n,
      publicKey: testPublicKey,
      network: 'mainnet',
    });
    const approval = approve(transaction, mainnetContext(mainnetSender));
    expect(approval.payload).toMatchObject({
      poxAddresses: [
        { argumentIndex: 0, kind: 'address', bitcoinAddress: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa' },
      ],
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('lists nothing for a call without addresses', async () => {
    const approval = approve(await buildSip10Transfer(), testnetContext);
    expect(approval.payload).toMatchObject({ poxAddresses: [] });
  });

  test('warns about an unreadable address and keeps the raw argument', async () => {
    const approval = approve(
      await buildContractCall({ functionArgs: [poxAddressCV('07', payoutHash)] }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({
      poxAddresses: [{ argumentIndex: 0, kind: 'unreadable' }],
      functionArgs: [
        { type: 'tuple', display: `(tuple (hashbytes 0x${payoutHash}) (version 0x07))` },
      ],
    });
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['unreadable-pox-address'],
    });
  });

  test.each<[string, ClarityValue]>([
    [
      'a decoy address in an extra field',
      tupleCV({
        version: bufferCV(hexToBytes('04')),
        hashbytes: bufferCV(hexToBytes(payoutHash)),
        extra: poxAddressCV('04', '22'.repeat(20)),
      }),
    ],
    [
      'a scalar extra field',
      tupleCV({
        version: bufferCV(hexToBytes('04')),
        hashbytes: bufferCV(hexToBytes(payoutHash)),
        extra: uintCV(1),
      }),
    ],
    ['an empty version', poxAddressCV('', payoutHash)],
    ['a two-byte version', poxAddressCV('0004', payoutHash)],
    ['version 7', poxAddressCV('07', '11'.repeat(32))],
    ['a wrong hash length', poxAddressCV('04', '11'.repeat(32))],
  ])('lists one unreadable entry and warns for %s', async (_label, argument) => {
    const approval = approve(
      await buildContractCall({
        contractName: 'signer-manager',
        functionName: 'set-payout-config',
        functionArgs: [argument, uintCV(1000), uintCV(5000)],
      }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({
      poxAddresses: [{ argumentIndex: 0, kind: 'unreadable' }],
    });
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['unreadable-pox-address'],
    });
  });

  test('searches inside a tuple holding only one of the address keys', async () => {
    const approval = approve(
      await buildContractCall({
        functionArgs: [
          tupleCV({ version: bufferCV(hexToBytes('04')), inner: poxAddressCV('04', payoutHash) }),
        ],
      }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({
      poxAddresses: [{ argumentIndex: 0, kind: 'address', bitcoinAddress: payoutAddress }],
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('does not add the pox-5 settings address to the list', async () => {
    const approval = approve(
      await buildContractCall({
        contractAddress: testnetBootAddress,
        contractName: 'pox-5',
        functionName: 'stake',
        functionArgs: stakeArgs(payoutCalldata('04', payoutHash)),
      }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({ payout: { kind: 'address' }, poxAddresses: [] });
  });

  test('leaves token transfers and deploys without a list', async () => {
    const transfer = approve(await buildTestnetTransfer(), testnetContext);
    const deploy = approve(
      await makeUnsignedContractDeploy({
        contractName: 'app',
        codeBody: '(define-read-only (ping) u1)',
        fee: 300n,
        nonce: 2n,
        publicKey: testPublicKey,
        network: 'testnet',
      }),
      testnetContext
    );
    expect(transfer.payload).not.toHaveProperty('poxAddresses');
    expect(deploy.payload).not.toHaveProperty('poxAddresses');
  });

  test('never throws on hostile address-like values', async () => {
    const hostile = [
      tupleCV({
        version: bufferCV(new Uint8Array(1).fill(255)),
        hashbytes: bufferCV(new Uint8Array(0)),
      }),
      tupleCV({
        version: bufferCV(hexToBytes('06')),
        hashbytes: bufferCV(new Uint8Array(32).fill(255)),
      }),
      listCV(Array.from({ length: 30 }, () => poxAddressCV('05', '00'.repeat(32)))),
      Array.from({ length: 31 }).reduce<ClarityValue>(
        value => someCV(value),
        poxAddressCV('04', payoutHash)
      ),
    ];
    const result = createStacksTransactionApproval(
      serialized(await buildContractCall({ functionArgs: hostile })),
      testnetContext
    );
    expect(result.ok).toBe(true);
  });
});

describe('pox-5 payout settings', () => {
  function buildStake(calldata: ClarityValue, contractAddress = testnetBootAddress) {
    return buildContractCall({
      contractAddress,
      contractName: 'pox-5',
      functionName: 'stake',
      functionArgs: stakeArgs(calldata),
    });
  }

  test('reads the payout address without a warning', async () => {
    const approval = approve(await buildStake(payoutCalldata('04', payoutHash)), testnetContext);
    expect(approval.payload).toMatchObject({
      payout: {
        kind: 'address',
        version: 4,
        hashbytes: payoutHash,
        bitcoinAddress: payoutAddress,
        maxFee: 1000n,
        minClaim: null,
      },
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('warns when the payout settings cannot be read', async () => {
    const approval = approve(await buildStake(payoutCalldata('07', payoutHash)), testnetContext);
    expect(approval.payload).toMatchObject({ payout: { kind: 'unreadable' } });
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['unreadable-payout-settings'],
    });
  });

  test('is ready when the call clears the payout address', async () => {
    const approval = approve(await buildStake(noneCV()), testnetContext);
    expect(approval.payload).toMatchObject({ payout: { kind: 'none' } });
    expect(approval.state.status).toEqual('ready');
  });

  test('keeps the raw settings argument in full', async () => {
    const approval = approve(await buildStake(payoutCalldata('04', payoutHash)), testnetContext);
    const settingsHex = serializeCV(
      tupleCV({
        'pox-addr': tupleCV({
          version: bufferCV(hexToBytes('04')),
          hashbytes: bufferCV(hexToBytes(payoutHash)),
        }),
        'max-fee': uintCV(1000),
      })
    );
    expect(approval.payload).toMatchObject({
      functionArgs: [{}, {}, {}, {}, { type: 'some', display: `(some 0x${settingsHex})` }],
    });
  });

  test('ignores a contract named pox-5 at another address', async () => {
    const approval = approve(
      await buildStake(payoutCalldata('07', payoutHash), testnetTokenAddress),
      testnetContext
    );
    expect(approval.payload).toMatchObject({ payout: null });
    expect(approval.state.status).toEqual('ready');
  });

  test('ignores another pox-5 function', async () => {
    const approval = approve(
      await buildContractCall({
        contractAddress: testnetBootAddress,
        contractName: 'pox-5',
        functionName: 'unstake',
        functionArgs: [signerManager],
      }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({ payout: null });
    expect(approval.state.status).toEqual('ready');
  });
});

describe('names and values', () => {
  test('escapes hidden characters in function arguments', async () => {
    const approval = approve(
      await buildContractCall({ functionArgs: [stringUtf8CV('pay \u{202e}evil\u{202c} ok')] }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({
      functionArgs: [{ type: 'utf8', display: 'u"pay \\u{202e}evil\\u{202c} ok"' }],
    });
  });

  test('returns an invalid-clarity-value result for an argument nested deeper than the chain accepts', async () => {
    const deep = Array.from({ length: 600 }).reduce<ClarityValue>(
      value => listCV([value]),
      uintCV(1)
    );
    expect(failure(await buildContractCall({ functionArgs: [deep] }))).toEqual(
      'invalid-clarity-value'
    );
  });

  test.each([
    ['contract name', { contractName: 'qqqqq' }, 'qqqqq', 'tr\nan'],
    ['function name', { functionName: 'qqqqq' }, 'qqqqq', 'tr\nan'],
    ['contract name', { contractName: 'qqqqqqq' }, 'qqqqqqq', 'tr\u{202e}an'],
  ])(
    'returns an invalid-name result for a %s outside the Clarity grammar',
    async (_label, args, from, to) => {
      expect(failure(patch(await buildContractCall(args), from, to))).toEqual('invalid-name');
    }
  );

  test('returns an invalid-name result for a post-condition asset outside the Clarity grammar', async () => {
    const transaction = await buildContractCall({
      postConditions: [
        Pc.principal(testnetSender).willSendEq(1).ft(testnetTokenContract, 'qqqqqqqqqq'),
      ],
    });
    expect(failure(patch(transaction, 'qqqqqqqqqq', 'sB\u{336}TC \u{3164}'))).toEqual(
      'invalid-name'
    );
  });

  test('returns a non-canonical-transaction result for a contract name that is not UTF-8', async () => {
    const transaction = await buildContractCall({ contractName: 'abcd' });
    const hex = transaction.serialize().replace(asciiHex('abcd'), `ff${asciiHex('bcd')}`);
    expect(failure(hex)).toEqual('non-canonical-transaction');
  });

  test('describes a contract deploy', async () => {
    const transaction = await makeUnsignedContractDeploy({
      contractName: 'hello',
      codeBody: '(define-read-only (hello) "world")',
      clarityVersion: ClarityVersion.Clarity3,
      fee: 300n,
      nonce: 3n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    const approval = approve(transaction, testnetContext);
    expect(approval.payload).toEqual({
      kind: 'contract-deploy',
      contractName: 'hello',
      codeBody: '(define-read-only (hello) "world")',
      clarityVersion: ClarityVersion.Clarity3,
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('does not name a Clarity version for an unversioned deploy', async () => {
    const transfer = await buildTestnetTransfer();
    const transaction = new StacksTransactionWire({
      auth: transfer.auth,
      payload: createSmartContractPayload('hello', '(define-read-only (hello) "world")'),
      network: 'testnet',
    });
    expect(approve(transaction, testnetContext).payload).toMatchObject({
      kind: 'contract-deploy',
      clarityVersion: null,
    });
  });

  test.each([
    ['a right-to-left override', 'a\u{202e}\n'],
    ['a carriage return', 'abc\r\n'],
    ['a Cyrillic letter', 'tr\u{430}n'],
    ['a NUL byte', 'abc\u{0}d'],
  ])('returns an invalid-code-body result for code with %s', async (_label, replacement) => {
    const transaction = await makeUnsignedContractDeploy({
      contractName: 'hello',
      codeBody: '(define-public (f) (ok u1)) ;; QQQQQ',
      fee: 300n,
      nonce: 3n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(failure(patch(transaction, 'QQQQQ', replacement))).toEqual('invalid-code-body');
  });

  test('accepts tabs and newlines in deploy code', async () => {
    const transaction = await makeUnsignedContractDeploy({
      contractName: 'hello',
      codeBody: '(define-public (f)\n\t(ok u1))',
      fee: 300n,
      nonce: 3n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(approve(transaction, testnetContext).state.status).toEqual('ready');
  });

  test.each([
    ['a call target', { contractName: 'a'.repeat(41) }],
    [
      'a principal argument',
      { functionArgs: [contractPrincipalCV(testnetRecipient, 'a'.repeat(41))] },
    ],
  ])(
    'returns an invalid-name result for a contract name over 40 bytes in %s',
    async (_label, args) => {
      expect(failure(await buildContractCall(args))).toEqual('invalid-name');
    }
  );

  test('returns an invalid-name result for a deploy name over 40 bytes', async () => {
    const transaction = await makeUnsignedContractDeploy({
      contractName: 'a'.repeat(41),
      codeBody: '(ok 1)',
      fee: 300n,
      nonce: 3n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(failure(transaction)).toEqual('invalid-name');
  });

  test('returns an invalid-name result for a principal argument name that reads as code', async () => {
    const transaction = await buildContractCall({
      functionArgs: [listCV([contractPrincipalCV(testnetRecipient, 'q'.repeat(29))])],
    });
    const forged = patch(transaction, 'q'.repeat(29), "x) '".padEnd(29, 'Q'));
    expect(failure(forged)).toEqual('invalid-name');
  });

  test('returns an invalid-clarity-value result for an ASCII argument the node rejects', async () => {
    expect(failure(await buildContractCall({ functionArgs: [stringAsciiCV('a\u{1}b')] }))).toEqual(
      'invalid-clarity-value'
    );
  });

  test.each([
    ['a standard principal', standardPrincipalCV(zestSupplier)],
    ['a contract principal', contractPrincipalCV(zestSupplier, 'pool')],
    ['a nested principal', listCV([tupleCV({ to: someCV(standardPrincipalCV(zestSupplier)) })])],
  ])('warns when an argument holds %s of another network', async (_label, argument) => {
    const approval = approve(
      await buildContractCall({ functionArgs: [uintCV(1), argument] }),
      testnetContext
    );
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['argument-network-mismatch'],
    });
  });

  test('does not warn when argument principals belong to the transaction network', async () => {
    const approval = approve(
      await buildContractCall({
        functionArgs: [
          standardPrincipalCV(testnetRecipient),
          contractPrincipalCV(testnetTokenAddress, 'token'),
        ],
      }),
      testnetContext
    );
    expect(approval.state.status).toEqual('ready');
  });

  test('shows every element of a long argument without a warning', async () => {
    const principals = Array.from({ length: 40 }, () => standardPrincipalCV(testnetSender));
    const approval = approve(
      await buildContractCall({
        functionArgs: [listCV([...principals, standardPrincipalCV(testnetRecipient)])],
      }),
      testnetContext
    );
    expect(approval.payload).toMatchObject({
      functionArgs: [
        {
          display: `(list ${[...principals.map(() => testnetSender), testnetRecipient].map(address => `'${address}`).join(' ')})`,
        },
      ],
    });
    expect(approval.state.status).toEqual('ready');
  });
});

describe('sender', () => {
  test('blocks when the sender is not the signing account', () => {
    const approval = approve(zestSupplyHex, mainnetContext(vaultTransferRecipient));
    expect(approval.sender).toEqual(zestSupplier);
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['sender-mismatch'] });
  });

  test('blocks a single-sig request for a P2WPKH sender', async () => {
    const transfer = await buildTestnetTransfer();
    const transaction = new StacksTransactionWire({
      auth: createStandardAuth(
        createSingleSigSpendingCondition(AddressHashMode.P2WPKH, testPublicKey, 0, 300)
      ),
      payload: transfer.payload,
      network: 'testnet',
    });
    const approval = approve(transaction, testnetContext);
    expect(approval.sender).toEqual(
      addressToString(
        addressFromPublicKeys(AddressVersion.TestnetMultiSig, AddressHashMode.P2WPKH, 1, [
          createStacksPublicKey(testPublicKey),
        ])
      )
    );
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['sender-mismatch'] });
  });

  test('blocks a single-sig request whose transaction has a multisig sender', async () => {
    const approval = approve(await buildTestnetVaultTransfer(), {
      ...testnetContext,
      signingAccount: account(testnetVaultAddress),
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['sender-kind-mismatch'] });
  });

  test('blocks a vault request whose transaction has a single-sig sender', async () => {
    const approval = approve(
      await buildTestnetTransfer(),
      vaultContext(vault(testnetSender, testPublicKey))
    );
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['sender-kind-mismatch'] });
  });

  test('blocks a co-signer when another vault sends the transaction', async () => {
    const approval = approve(
      await buildTestnetVaultTransfer(),
      vaultContext(vault(otherTestnetVaultAddress, firstMemberPublicKey))
    );
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['sender-mismatch'] });
  });
});

describe('network', () => {
  test('blocks when the transaction is for another network', () => {
    const approval = approve(vaultTransferHex, {
      ...testnetContext,
      signingAccount: account(vaultAddress),
    });
    expect(approval.transactionNetwork.mode).toEqual('mainnet');
    expect(approval.state).toMatchObject({
      status: 'blocked',
      reasons: ['network-mismatch', 'chain-id-mismatch', 'sender-kind-mismatch'],
    });
  });

  test('blocks when the transaction has another chain id', () => {
    const approval = approve(zestSupplyHex, {
      ...mainnetContext(zestSupplier),
      chainId: ChainId.Testnet,
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['chain-id-mismatch'] });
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

describe('fees', () => {
  test('shows who pays and both fees for a sponsored transaction', async () => {
    const transaction = await buildTestnetTransfer(true);
    transaction.setSponsor(
      createSingleSigSpendingCondition(AddressHashMode.P2PKH, outsiderPublicKey, 5, 900)
    );
    const approval = approve(transaction, testnetContext);
    expect(approval.fee).toEqual({
      payer: 'sponsor',
      senderFee: transaction.auth.spendingCondition.fee,
      sponsorFee: 900n,
    });
    expect(approval.nonce).toEqual(7n);
  });
});

describe('vaults', () => {
  test('verifies a co-signer of a saved vault', async () => {
    const approval = approve(
      await buildTestnetVaultTransfer(),
      vaultContext(vault(testnetVaultAddress, firstMemberPublicKey, savedVaultPolicy))
    );
    expect(approval.sender).toEqual(testnetVaultAddress);
    expect(approval.signerMembership).toEqual('verified');
    expect(approval.vaultSignatures).toEqual({
      status: 'known',
      required: 2,
      present: 0,
      signerHasSigned: false,
    });
    expect(approval.state.status).toEqual('ready');
  });

  test('warns that the co-signer is unverified without saved keys', async () => {
    const approval = approve(
      await buildTestnetVaultTransfer(),
      vaultContext(vault(testnetVaultAddress, firstMemberPublicKey))
    );
    expect(approval.signerMembership).toEqual('unverified');
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['vault-signer-unverified'],
    });
  });

  test('blocks a co-signer who has already signed', async () => {
    const transaction = await buildTestnetVaultTransfer();
    new TransactionSigner(transaction).signOrigin(firstMemberPrivateKey);
    const approval = approve(
      transaction,
      vaultContext(vault(testnetVaultAddress, firstMemberPublicKey, savedVaultPolicy))
    );
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['signer-already-signed'] });
  });

  test('blocks when the transaction already has enough signatures', async () => {
    const transaction = await buildTestnetVaultTransfer();
    const signer = new TransactionSigner(transaction);
    signer.signOrigin(firstMemberPrivateKey);
    signer.signOrigin(secondMemberPrivateKey);
    transaction.appendPubkey(thirdMemberPublicKey);
    const approval = approve(
      transaction,
      vaultContext(vault(testnetVaultAddress, thirdMemberPublicKey, savedVaultPolicy))
    );
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['enough-signatures'] });
  });

  test('blocks a co-signer who is not among the saved vault keys', async () => {
    const approval = approve(
      await buildTestnetVaultTransfer(),
      vaultContext(vault(testnetVaultAddress, outsiderPublicKey, savedVaultPolicy))
    );
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['signer-not-in-vault'] });
  });

  test('blocks an invalid co-signer key without calling it an outsider', async () => {
    const approval = approve(
      await buildTestnetVaultTransfer(),
      vaultContext(vault(testnetVaultAddress, 'not a key', savedVaultPolicy))
    );
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['invalid-vault-key'] });
  });

  test('does not check vault membership for a single-sig request', async () => {
    const approval = approve(await buildTestnetTransfer(), testnetContext);
    expect(approval.signerMembership).toEqual('not-applicable');
    expect(approval.vaultSignatures).toBeNull();
  });
});

describe('never throwing', () => {
  test.each<[string, unknown]>([
    ['an array', ['00']],
    ['a number', 12],
    ['an object with toString', { toString: () => '00' }],
    ['null', null],
    ['undefined', undefined],
  ])('returns an undecodable-transaction result for %s', (_label, input) => {
    expect(createStacksTransactionApproval(input, testnetContext)).toEqual({
      ok: false,
      reason: 'undecodable-transaction',
    });
  });

  test('returns a transaction-too-large result for input over the node limit', () => {
    expect(failure('0'.repeat(11_000_000))).toEqual('transaction-too-large');
  });

  test('returns an invalid-address result for a contract address version above 31', async () => {
    const transaction = await buildContractCall({ contractName: 'amm' });
    const contractAddress = `1a${createAddress(testnetTokenAddress).hash160}03${asciiHex('amm')}`;
    const forged = transaction
      .serialize()
      .replace(contractAddress, `ff${contractAddress.slice(2)}`);
    expect(failure(forged)).toEqual('invalid-address');
  });

  test('returns an invalid-address result for a post-condition principal version above 31', async () => {
    const transaction = await buildContractCall({
      postConditions: [Pc.principal(testnetRecipient).willSendEq(1).ustx()],
    });
    const principal = `021a${createAddress(testnetRecipient).hash160}`;
    expect(
      failure(transaction.serialize().replace(principal, `0220${principal.slice(4)}`))
    ).toEqual('invalid-address');
  });

  test('returns an invalid-address result for an asset address version above 31', async () => {
    const transaction = await buildContractCall({
      postConditions: [Pc.principal(testnetSender).willSendEq(1).ft(testnetTokenContract, 'tkn')],
    });
    const asset = `1a${createAddress(testnetTokenAddress).hash160}05${asciiHex('token')}`;
    expect(failure(transaction.serialize().replace(asset, `20${asset.slice(2)}`))).toEqual(
      'invalid-address'
    );
  });

  test('never reaches the last-resort guard on mutated transactions', async () => {
    const seeds = [
      vaultTransferHex,
      zestSupplyHex,
      (await buildTestnetTransfer(true)).serialize(),
      (
        await buildContractCall({
          functionArgs: [
            tupleCV({
              a: uintCV(1),
              b: listCV([stringAsciiCV('hi'), contractPrincipalCV(testnetRecipient, 'tok')]),
            }),
          ],
          postConditions: [
            Pc.origin().willSendEq(5).ft(testnetTokenContract, 'tkn'),
            Pc.principal(testnetRecipient).willSendGte(1).ustx(),
            Pc.origin().willNotSendAsset().nft(`${testnetTokenContract}::nft`, uintCV(1)),
          ],
        })
      ).serialize(),
    ];
    const vaultMutationContext = vaultContext(vault(testnetVaultAddress, firstMemberPublicKey));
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
      [testnetContext, vaultMutationContext].forEach(context => {
        expect(failure(hex, context)).not.toEqual('internal-error');
      });
    });
  });
});

describe('chain validity', () => {
  test('blocks an STX transfer to the sender', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: testnetSender,
      amount: 5n,
      fee: 300n,
      nonce: 1n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(approve(transaction, testnetContext).state).toEqual({
      status: 'blocked',
      reasons: ['self-transfer'],
    });
  });

  test('returns an invalid-name result for a recipient contract name over 40 bytes', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: `${testnetRecipient}.${'a'.repeat(41)}`,
      amount: 5n,
      fee: 300n,
      nonce: 1n,
      publicKey: testPublicKey,
      network: 'testnet',
    });
    expect(failure(transaction)).toEqual('invalid-name');
  });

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

  test('lets the second member sign after the third', async () => {
    const transaction = await buildTestnetVaultTransfer();
    new TransactionSigner(transaction).signOrigin(`${'3'.repeat(64)}01`);
    const approval = approve(
      transaction,
      vaultContext(
        vault(testnetVaultAddress, publicKeyOf(secondMemberPrivateKey), savedVaultPolicy)
      )
    );
    expect(approval.vaultSignatures).toMatchObject({ status: 'known', present: 1 });
    expect(approval.state.status).toEqual('ready');
  });
});
