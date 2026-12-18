import { bytesToHex, hexToBytes } from '@stacks/common';
import {
  type ClarityValue,
  boolCV,
  bufferCV,
  compressPublicKey,
  intCV,
  listCV,
  makeUnsignedSTXTokenTransfer,
  noneCV,
  privateKeyToAddress,
  privateKeyToPublic,
  publicKeyFromSignatureRsv,
  serializeCV,
  sigHashPreSign,
  someCV,
  stringAsciiCV,
  stringUtf8CV,
  tupleCV,
  uintCV,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { ChainId, type NetworkModes } from '@leather.io/models';
import { signMessage, signStructuredDataMessage } from '@leather.io/stacks';

import {
  type RequesterTruth,
  type SignInTruth,
  type TextSegment,
  anyInput,
  approvalOf,
  badOrigin,
  expectedRequesterBlocks,
  expectedRequesterWarnings,
  expectedTextOf,
  failureOrOpenState,
  isSignInRefused,
  pageOrigin,
  rawTextOf,
  requesterTruth,
  sha256Hex,
  signInFirstLine,
  signInMessageOf,
  snapshotOf,
  textSegments,
  toRequester,
  trustedRequester,
  utf8Bytes,
  withMutatedField,
} from '../approval-arbitraries.test-utils';
import { describeApprovalContract } from '../approval-contract.test-utils';
import {
  createStacksMessageApproval,
  createStacksStructuredMessageApproval,
} from './stacks-message-approval';
import type {
  StacksMessageApprovalContext,
  StacksMessageBlockReason,
  StacksMessageWarningReason,
} from './stacks-message-approval.types';

const privateKey = `${'0123456789abcdef'.repeat(4)}01`;
const publicKey = compressPublicKey(privateKeyToPublic(privateKey));
const otherPrivateKey = `${'5'.repeat(64)}01`;
const maxMessageBytes = 16 * 1024;
const messagePrefix = utf8Bytes('\x17Stacks Signed Message:\n');
const structuredPrefix = utf8Bytes('SIP018');

const chainIds: Record<NetworkModes, number> = {
  mainnet: ChainId.Mainnet,
  testnet: ChainId.Testnet,
};

function otherMode(mode: NetworkModes): NetworkModes {
  return mode === 'mainnet' ? 'testnet' : 'mainnet';
}

function varInt(length: number) {
  if (length < 0xfd) return Uint8Array.of(length);
  return Uint8Array.of(0xfd, length & 0xff, length >> 8);
}

function plainMessageHash(message: string) {
  const bytes = utf8Bytes(message);
  return sha256Hex(messagePrefix, varInt(bytes.length), bytes);
}

function structuredMessageHash(message: ClarityValue, domain: ClarityValue) {
  return sha256Hex(
    structuredPrefix,
    hexToBytes(sha256Hex(hexToBytes(serializeCV(domain)))),
    hexToBytes(sha256Hex(hexToBytes(serializeCV(message))))
  );
}

interface ShownValue {
  value: ClarityValue;
  display: string;
}

const tupleKeys = ['amount', 'beta', 'count', 'data', 'extra'];

const { shownValue } = fc.letrec<{ shownValue: ShownValue; leaf: ShownValue }>(tie => ({
  leaf: fc.oneof(
    fc
      .bigInt({ min: -(2n ** 100n), max: 2n ** 100n })
      .map(number => ({ value: intCV(number), display: `${number}` })),
    fc
      .bigInt({ min: 0n, max: 2n ** 120n })
      .map(number => ({ value: uintCV(number), display: `u${number}` })),
    fc.boolean().map(flag => ({ value: boolCV(flag), display: flag ? 'true' : 'false' })),
    fc.constant({ value: noneCV(), display: 'none' }),
    fc
      .uint8Array({ maxLength: 12 })
      .map(bytes => ({ value: bufferCV(bytes), display: `0x${bytesToHex(bytes)}` })),
    fc
      .array(fc.constantFrom(...'abc XYZ 019'), { maxLength: 10 })
      .map(characters => characters.join(''))
      .map(text => ({ value: stringAsciiCV(text), display: `"${text}"` }))
  ),
  shownValue: fc.oneof(
    { maxDepth: 3 },
    tie('leaf'),
    tie('shownValue').map(inner => ({
      value: someCV(inner.value),
      display: `(some ${inner.display})`,
    })),
    fc.array(tie('shownValue'), { maxLength: 3 }).map(items => ({
      value: listCV(items.map(item => item.value)),
      display: `(${['list', ...items.map(item => item.display)].join(' ')})`,
    })),
    fc
      .uniqueArray(fc.constantFrom(...tupleKeys), { minLength: 1, maxLength: 3 })
      .chain(keys =>
        fc.tuple(...[...keys].sort().map(key => fc.tuple(fc.constant(key), tie('shownValue'))))
      )
      .map(fields => ({
        value: tupleCV(Object.fromEntries(fields.map(([key, field]) => [key, field.value]))),
        display: `(${['tuple', ...fields.map(([key, field]) => `(${key} ${field.display})`)].join(' ')})`,
      }))
  ),
}));

type DomainShape =
  | 'valid'
  | 'extra-field'
  | 'missing-name'
  | 'name-not-ascii'
  | 'chain-id-int'
  | 'not-a-tuple';

interface DomainTruth {
  shape: DomainShape;
  name: string;
  version: string;
  chain: 'same' | 'other';
}

const domainTruth: fc.Arbitrary<DomainTruth> = fc.record({
  shape: fc.constantFrom<DomainShape>(
    'valid',
    'valid',
    'valid',
    'extra-field',
    'missing-name',
    'name-not-ascii',
    'chain-id-int',
    'not-a-tuple'
  ),
  name: fc.constantFrom('Example App', 'dex', 'A'),
  version: fc.constantFrom('1.0.0', '2'),
  chain: fc.constantFrom<'same' | 'other'>('same', 'same', 'other'),
});

function isValidDomain({ shape }: DomainTruth) {
  return shape === 'valid' || shape === 'extra-field';
}

function domainChainId(domain: DomainTruth, mode: NetworkModes) {
  return chainIds[domain.chain === 'same' ? mode : otherMode(mode)];
}

function buildDomain(domain: DomainTruth, mode: NetworkModes): ShownValue {
  const chainId = domainChainId(domain, mode);
  const name = `(name "${domain.name}")`;
  const version = `(version "${domain.version}")`;
  switch (domain.shape) {
    case 'valid':
      return {
        value: tupleCV({
          name: stringAsciiCV(domain.name),
          version: stringAsciiCV(domain.version),
          'chain-id': uintCV(chainId),
        }),
        display: `(tuple (chain-id u${chainId}) ${name} ${version})`,
      };
    case 'extra-field':
      return {
        value: tupleCV({
          name: stringAsciiCV(domain.name),
          version: stringAsciiCV(domain.version),
          'chain-id': uintCV(chainId),
          salt: uintCV(7),
        }),
        display: `(tuple (chain-id u${chainId}) ${name} (salt u7) ${version})`,
      };
    case 'missing-name':
      return {
        value: tupleCV({ version: stringAsciiCV(domain.version), 'chain-id': uintCV(chainId) }),
        display: `(tuple (chain-id u${chainId}) ${version})`,
      };
    case 'name-not-ascii':
      return {
        value: tupleCV({
          name: stringUtf8CV(domain.name),
          version: stringAsciiCV(domain.version),
          'chain-id': uintCV(chainId),
        }),
        display: `(tuple (chain-id u${chainId}) (name u"${domain.name}") ${version})`,
      };
    case 'chain-id-int':
      return {
        value: tupleCV({
          name: stringAsciiCV(domain.name),
          version: stringAsciiCV(domain.version),
          'chain-id': intCV(chainId),
        }),
        display: `(tuple (chain-id ${chainId}) ${name} ${version})`,
      };
    default:
      return { value: uintCV(chainId), display: `u${chainId}` };
  }
}

type HexStyle = 'plain' | 'prefixed' | 'upper';

function styleHex(hex: string, style: HexStyle) {
  if (style === 'prefixed') return `0x${hex}`;
  return style === 'upper' ? hex.toUpperCase() : hex;
}

type MessageTruth =
  | { kind: 'plain'; segments: TextSegment[]; size: 'normal' | 'too-large'; signIn: SignInTruth }
  | { kind: 'structured'; message: ShownValue; domain: DomainTruth; hexStyle: HexStyle };

interface CaseTruth {
  method: 'stx_signMessage' | 'stx_signStructuredMessage';
  explicitType: boolean;
  message: MessageTruth;
  mode: NetworkModes;
  account: 'own' | 'other-key' | 'other-network';
  networkParam: 'none' | 'same' | 'other';
  requester: RequesterTruth;
}

const plainTruth: fc.Arbitrary<MessageTruth> = fc.record({
  kind: fc.constant<'plain'>('plain'),
  segments: textSegments,
  size: fc.constantFrom<'normal' | 'too-large'>('normal', 'normal', 'normal', 'too-large'),
  signIn: fc.constantFrom<SignInTruth>('none', 'none', 'this-origin', 'other-origin'),
});

const structuredTruth: fc.Arbitrary<MessageTruth> = fc.record({
  kind: fc.constant<'structured'>('structured'),
  message: shownValue,
  domain: domainTruth,
  hexStyle: fc.constantFrom<HexStyle>('plain', 'plain', 'prefixed', 'upper'),
});

const caseTruth: fc.Arbitrary<CaseTruth> = fc.oneof(plainTruth, structuredTruth).chain(message =>
  fc.record({
    method:
      message.kind === 'plain'
        ? fc.constant<CaseTruth['method']>('stx_signMessage')
        : fc.constantFrom<CaseTruth['method']>('stx_signMessage', 'stx_signStructuredMessage'),
    explicitType: fc.boolean(),
    message: fc.constant(message),
    mode: fc.constantFrom<NetworkModes>('testnet', 'mainnet'),
    account: fc.constantFrom<CaseTruth['account']>(
      'own',
      'own',
      'own',
      'other-key',
      'other-network'
    ),
    networkParam: fc.constantFrom<CaseTruth['networkParam']>('none', 'same', 'same', 'other'),
    requester: requesterTruth,
  })
);

function plainTextOf(truth: CaseTruth, message: Extract<MessageTruth, { kind: 'plain' }>) {
  if (message.size === 'too-large') return 'a'.repeat(maxMessageBytes + 1);
  return signInMessageOf(truth.requester, message.signIn, rawTextOf(message.segments));
}

function requestOf(truth: CaseTruth) {
  const { message } = truth;
  const network = truth.networkParam === 'none' ? {} : { network: networkParamOf(truth) };
  if (message.kind === 'plain') {
    const text = plainTextOf(truth, message);
    return truth.explicitType
      ? { message: text, messageType: 'utf8', ...network }
      : { message: text, ...network };
  }
  const fields = {
    message: styleHex(serializeCV(message.message.value), message.hexStyle),
    domain: styleHex(serializeCV(buildDomain(message.domain, truth.mode).value), message.hexStyle),
    ...network,
  };
  if (truth.method === 'stx_signStructuredMessage')
    return truth.explicitType ? { ...fields, messageType: 'utf8' } : fields;
  return { ...fields, messageType: 'structured' };
}

function networkParamOf(truth: CaseTruth) {
  return truth.networkParam === 'same' ? truth.mode : otherMode(truth.mode);
}

function accountAddressOf(truth: CaseTruth) {
  if (truth.account === 'own') return privateKeyToAddress(privateKey, truth.mode);
  if (truth.account === 'other-key') return privateKeyToAddress(otherPrivateKey, truth.mode);
  return privateKeyToAddress(privateKey, otherMode(truth.mode));
}

function contextOf(truth: CaseTruth): StacksMessageApprovalContext {
  return {
    requester: toRequester(truth.requester),
    signingAccount: { address: accountAddressOf(truth), index: 0, signer: 'software' },
    network: { id: truth.mode, name: truth.mode, mode: truth.mode },
    chainId: chainIds[truth.mode],
    publicKey,
  };
}

function approveCase(truth: CaseTruth) {
  const create =
    truth.method === 'stx_signMessage'
      ? createStacksMessageApproval
      : createStacksStructuredMessageApproval;
  return approvalOf(create(requestOf(truth), contextOf(truth)));
}

interface Expected {
  message: unknown;
  messageHash: string | null;
  signable: unknown;
  blocks: StacksMessageBlockReason[];
  warnings: StacksMessageWarningReason[];
}

function expectedPlain(
  truth: CaseTruth,
  message: Extract<MessageTruth, { kind: 'plain' }>
): Expected {
  const text = plainTextOf(truth, message);
  const blocks: StacksMessageBlockReason[] = [];
  if (message.size === 'normal' && isSignInRefused(truth.requester, message.signIn))
    blocks.push('sign-in-domain-mismatch');
  if (message.size === 'too-large')
    return {
      message: {
        kind: 'plain',
        text: { text: 'a'.repeat(maxMessageBytes), escaped: false, truncated: true },
      },
      messageHash: null,
      signable: null,
      blocks: ['message-too-large'],
      warnings: [],
    };
  const shownBody = expectedTextOf(message.segments);
  const prefix = text.slice(0, text.length - rawTextOf(message.segments).length);
  const messageHash = plainMessageHash(text);
  return {
    message: { kind: 'plain', text: { ...shownBody, text: `${prefix}${shownBody.text}` } },
    messageHash,
    signable: { kind: 'plain', message: text, messageHash, publicKey },
    blocks,
    warnings: shownBody.escaped ? ['hidden-message-characters'] : [],
  };
}

function expectedStructured(
  truth: CaseTruth,
  message: Extract<MessageTruth, { kind: 'structured' }>
): Expected {
  const domain = buildDomain(message.domain, truth.mode);
  const isValid = isValidDomain(message.domain);
  const messageHash = isValid ? structuredMessageHash(message.message.value, domain.value) : null;
  const blocks: StacksMessageBlockReason[] = [];
  if (isValid && message.domain.chain === 'other') blocks.push('chain-id-mismatch');
  if (!isValid) blocks.push('invalid-message-domain');
  return {
    message: {
      kind: 'structured',
      value: { type: message.message.value.type, display: message.message.display },
      domain: {
        value: { type: domain.value.type, display: domain.display },
        name: isValid ? message.domain.name : null,
        version: isValid ? message.domain.version : null,
        chainId: isValid ? BigInt(domainChainId(message.domain, truth.mode)) : null,
      },
    },
    messageHash,
    signable: {
      kind: 'structured',
      message: serializeCV(message.message.value),
      domain: serializeCV(domain.value),
      messageHash,
      publicKey,
    },
    blocks,
    warnings: [],
  };
}

const blockOrder: StacksMessageBlockReason[] = [
  'invalid-requester-origin',
  'flagged-requester',
  'requester-not-connected',
  'sign-in-domain-mismatch',
  'network-mismatch',
  'chain-id-mismatch',
  'account-mismatch',
  'invalid-message-domain',
  'message-too-large',
];

function expectedOf(truth: CaseTruth) {
  const expected =
    truth.message.kind === 'plain'
      ? expectedPlain(truth, truth.message)
      : expectedStructured(truth, truth.message);
  const blocks = new Set<StacksMessageBlockReason>([
    ...expectedRequesterBlocks(truth.requester),
    ...expected.blocks,
  ]);
  if (truth.networkParam === 'other') blocks.add('network-mismatch');
  if (truth.account !== 'own') blocks.add('account-mismatch');
  const warnings = [...expectedRequesterWarnings(truth.requester), ...expected.warnings];
  const { signable } = expected;
  return { ...expected, state: expectedState(blocks, warnings, signable) };
}

function expectedState(
  blocks: Set<StacksMessageBlockReason>,
  warnings: StacksMessageWarningReason[],
  signable: unknown
) {
  if (blocks.size > 0)
    return { status: 'blocked', reasons: blockOrder.filter(reason => blocks.has(reason)) };
  if (warnings.length > 0) return { status: 'warned', reasons: warnings, notes: [], signable };
  return { status: 'ready', notes: [], signable };
}

const helloCase: CaseTruth = {
  method: 'stx_signMessage',
  explicitType: false,
  message: {
    kind: 'plain',
    segments: [{ raw: 'Hello World', plain: 'Hello World', escaped: 'Hello World', hidden: false }],
    size: 'normal',
    signIn: 'none',
  },
  mode: 'testnet',
  account: 'own',
  networkParam: 'none',
  requester: trustedRequester,
};

const structuredCase: CaseTruth = {
  method: 'stx_signStructuredMessage',
  explicitType: false,
  message: {
    kind: 'structured',
    message: { value: tupleCV({ amount: uintCV(100) }), display: '(tuple (amount u100))' },
    domain: { shape: 'valid', name: 'Example App', version: '1.0.0', chain: 'same' },
    hexStyle: 'plain',
  },
  mode: 'testnet',
  account: 'own',
  networkParam: 'none',
  requester: trustedRequester,
};

describe('a plain Stacks message', () => {
  test('shows the text and carries its hash and the key that signs', () => {
    const approval = approveCase(helloCase);
    expect(approval).toMatchObject({
      publicKey,
      signingAccount: { address: privateKeyToAddress(privateKey, 'testnet') },
      network: { id: 'testnet' },
      message: { kind: 'plain', text: { text: 'Hello World', escaped: false, truncated: false } },
      state: {
        status: 'ready',
        signable: { kind: 'plain', message: 'Hello World', publicKey },
      },
    });
    expect(approval.messageHash).toEqual(plainMessageHash('Hello World'));
  });

  test('blocks a sign-in message when the wallet itself asks', () => {
    const result = createStacksMessageApproval(
      { message: `${signInFirstLine}\nDomain: ${pageOrigin}` },
      { ...contextOf(helloCase), requester: { source: 'internal' } }
    );
    expect(result.ok && result.approval.state).toEqual({
      status: 'blocked',
      reasons: ['sign-in-domain-mismatch'],
    });
  });

  test.each([
    ['the page', pageOrigin],
    ['the frame', 'https://frame.example.org'],
  ])('blocks a sign-in message for %s when a frame of another site asks', (_name, domain) => {
    const result = createStacksMessageApproval(
      { message: `${signInFirstLine}\nDomain: ${domain}` },
      {
        ...contextOf(helloCase),
        requester: {
          source: 'external',
          origin: pageOrigin,
          frameOrigin: 'https://frame.example.org',
          connection: 'connected',
        },
      }
    );
    expect(result.ok && result.approval.state).toEqual({
      status: 'blocked',
      reasons: ['sign-in-domain-mismatch'],
    });
  });

  test('lets a frame of the same site sign in for its own domain', () => {
    const result = createStacksMessageApproval(
      { message: `${signInFirstLine}\nDomain: ${pageOrigin}` },
      {
        ...contextOf(helloCase),
        requester: {
          source: 'external',
          origin: pageOrigin,
          frameOrigin: pageOrigin,
          connection: 'connected',
        },
      }
    );
    expect(result.ok && result.approval.state.status).toEqual('ready');
  });

  test.each([
    ['no request', undefined],
    ['an empty message', { message: '' }],
    ['a message that is not text', { message: 7 }],
    ['an unknown message type', { message: 'hi', messageType: 'binary' }],
    ['a message type that is an inherited name', { message: 'hi', messageType: 'constructor' }],
    ['a message type named toString', { message: 'hi', messageType: 'toString' }],
    ['a message type named __proto__', { message: 'hi', messageType: '__proto__' }],
    ['a message type that is not text', { message: 'hi', messageType: 1 }],
    ['a network that is not text', { message: 'hi', network: 1 }],
    ['a structured message with no domain', { message: '0c00000000', messageType: 'structured' }],
  ])('fails on %s', (_name, request) => {
    expect(createStacksMessageApproval(request, contextOf(helloCase))).toEqual({
      ok: false,
      reason: 'invalid-request',
    });
  });

  test.each(['constructor', 'toString', '__proto__', 'hasOwnProperty', 'Structured'])(
    'fails on a structured request with the message type %s',
    messageType => {
      const request = { ...requestOf(structuredCase), messageType };
      expect(createStacksMessageApproval(request, contextOf(structuredCase))).toEqual({
        ok: false,
        reason: 'invalid-request',
      });
      const known = { ...request, messageType: 'structured' };
      expect(createStacksMessageApproval(known, contextOf(structuredCase)).ok).toEqual(true);
    }
  );

  test('fails when the account key is not a public key', () => {
    expect(
      createStacksMessageApproval({ message: 'hi' }, { ...contextOf(helloCase), publicKey: 'zz' })
    ).toEqual({ ok: false, reason: 'invalid-account-key' });
  });
});

describe('a structured Stacks message', () => {
  test('shows the value and the domain and carries the SIP-018 hash', () => {
    const approval = approveCase(structuredCase);
    expect(approval.message).toEqual({
      kind: 'structured',
      value: { type: 'tuple', display: '(tuple (amount u100))' },
      domain: {
        value: {
          type: 'tuple',
          display: `(tuple (chain-id u${ChainId.Testnet}) (name "Example App") (version "1.0.0"))`,
        },
        name: 'Example App',
        version: '1.0.0',
        chainId: BigInt(ChainId.Testnet),
      },
    });
    expect(approval.state.status).toEqual('ready');
  });

  test.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'blocks when the wallet chain id is %d',
    chainId => {
      const result = createStacksStructuredMessageApproval(requestOf(structuredCase), {
        ...contextOf(structuredCase),
        chainId,
      });
      expect(result.ok && result.approval.state).toEqual({
        status: 'blocked',
        reasons: ['chain-id-mismatch'],
      });
    }
  );

  test('shows a domain name with a line break in it on one line', () => {
    const domain = tupleCV({
      name: stringAsciiCV('Safe App\nchain-id: mainnet'),
      version: stringAsciiCV('1'),
      'chain-id': uintCV(ChainId.Testnet),
    });
    const result = createStacksStructuredMessageApproval(
      { message: serializeCV(uintCV(1)), domain: serializeCV(domain) },
      contextOf(structuredCase)
    );
    expect(result.ok && result.approval.message).toMatchObject({
      domain: { name: 'Safe App\\u{a}chain-id: mainnet' },
    });
  });

  test.each([
    ['a message that is not hex', { message: 'zz', domain: '0c00000000' }, 'undecodable-message'],
    ['a domain that is not hex', { message: '0c00000000', domain: 'zz' }, 'undecodable-domain'],
    [
      'bytes after the value',
      { message: '0c0000000000', domain: '0c00000000' },
      'undecodable-message',
    ],
    [
      'a value over the size limit',
      { message: `02${'00'.repeat(maxMessageBytes)}`, domain: '0c00000000' },
      'message-too-large',
    ],
  ])('fails on %s', (_name, request, reason) => {
    expect(createStacksStructuredMessageApproval(request, contextOf(structuredCase))).toEqual({
      ok: false,
      reason,
    });
  });
});

describe('any Stacks message', () => {
  test('gives the exact state, shown message and signable', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const approval = approveCase(truth);
        const expected = expectedOf(truth);
        expect(approval.state).toEqual(expected.state);
        expect(approval.message).toEqual(expected.message);
        expect(approval.messageHash).toEqual(expected.messageHash);
        expect(approval.publicKey).toEqual(publicKey);
        expect(approval.signingAccount.address).toEqual(accountAddressOf(truth));
        expect(approval.network.id).toEqual(truth.mode);
      }),
      { numRuns: 600 }
    );
  });

  test('carries a hash that the wallet signature verifies against', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const { state } = approveCase(truth);
        if (state.status === 'blocked') return;
        const { message } = truth;
        const signed =
          message.kind === 'plain'
            ? signMessage(plainTextOf(truth, message), privateKey)
            : signStructuredDataMessage(
                message.message.value,
                buildDomain(message.domain, truth.mode).value,
                privateKey
              );
        expect(publicKeyFromSignatureRsv(state.signable.messageHash, signed.signature)).toEqual(
          publicKey
        );
        expect(signed.publicKey).toEqual(state.signable.publicKey);
      }),
      { numRuns: 60 }
    );
  });

  test('keeps its answer when the context changes after the call', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const context = contextOf(truth);
        const create =
          truth.method === 'stx_signMessage'
            ? createStacksMessageApproval
            : createStacksStructuredMessageApproval;
        const result = create(requestOf(truth), context);
        const before = snapshotOf(result);
        context.publicKey = compressPublicKey(privateKeyToPublic(otherPrivateKey));
        context.chainId = 0;
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.address = 'changed';
        context.network.id = 'changed';
        expect(snapshotOf(result)).toEqual(before);
      }),
      { numRuns: 100 }
    );
  });

  test('never throws and never gives a blocked approval something to sign', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          anyInput,
          caseTruth.chain(truth => withMutatedField(requestOf(truth)))
        ),
        fc.boolean(),
        (request, isStructured) => {
          const create = isStructured
            ? createStacksStructuredMessageApproval
            : createStacksMessageApproval;
          const result = create(request, contextOf(helloCase));
          expect(typeof failureOrOpenState(result)).toEqual('string');
        }
      ),
      { numRuns: 600 }
    );
  });
});

describe('a message is not a transaction', () => {
  test('never hashes to what a transaction signature commits to', async () => {
    const transaction = await makeUnsignedSTXTokenTransfer({
      recipient: 'ST3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SK5QGMWP',
      amount: 1_000_000n,
      fee: 300n,
      nonce: 0n,
      publicKey,
      network: 'testnet',
    });
    const initialHash = transaction.signBegin();
    const { authType, spendingCondition } = transaction.auth;
    const signedHash = sigHashPreSign(
      initialHash,
      authType,
      spendingCondition.fee,
      spendingCondition.nonce
    );
    const transactionHex = transaction.serialize();
    const asText = String.fromCharCode(...hexToBytes(transactionHex));
    const attempts = [transactionHex, asText, initialHash, signedHash].map(message => ({
      message,
    }));
    const domain = tupleCV({
      name: stringAsciiCV('Example App'),
      version: stringAsciiCV('1.0.0'),
      'chain-id': uintCV(ChainId.Testnet),
    });
    const structured = {
      message: serializeCV(bufferCV(hexToBytes(transactionHex))),
      domain: serializeCV(domain),
    };
    const hashes = [
      ...attempts.map(request => createStacksMessageApproval(request, contextOf(helloCase))),
      createStacksStructuredMessageApproval(structured, contextOf(structuredCase)),
    ].map(result => (result.ok ? result.approval.messageHash : null));
    hashes.forEach(hash => {
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
      expect(hash).not.toEqual(initialHash);
      expect(hash).not.toEqual(signedHash);
      expect(hash).not.toEqual(transaction.txid());
    });
    expect(hashes[0]).toEqual(plainMessageHash(transactionHex));
  });
});

describeApprovalContract({
  name: 'stacks message',
  context: contextOf(helloCase),
  approve(context) {
    return createStacksMessageApproval({ message: 'Hello World', network: 'testnet' }, context);
  },
  otherAccountContext: contextOf({ ...helloCase, account: 'other-key' }),
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: {
    ...contextOf(helloCase),
    network: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' },
  },
});
