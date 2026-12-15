import fc from 'fast-check';

import { ChainId, type NetworkModes } from '@leather.io/models';

import type { ApprovalOriginDisplay } from './approval-format';
import type {
  ApprovalBlockReason,
  ApprovalConnection,
  ApprovalRequester,
  ApprovalRequesterView,
  ApprovalWarningReason,
} from './approval.types';
import type { StacksTransactionApprovalContext } from './stacks-transaction-approval.types';

function oneIn(count: number) {
  return fc.oneof(
    { arbitrary: fc.constant(false), weight: count - 1 },
    { arbitrary: fc.constant(true), weight: 1 }
  );
}

const garbageCharacters = `abcxyz ABC019._-/\\?#@%()<>"'\u{202e}\u{435}`;
const defaultPorts = { https: '443', http: '80' };
const minPort = 1024;
const maxPort = 61023;

interface GeneratedOrigin {
  origin: string;
  display: ApprovalOriginDisplay;
}

interface OriginParts {
  scheme: 'https' | 'http';
  host: string;
  port: string | null;
}

const schemeArbitrary = fc.constantFrom<OriginParts['scheme']>('https', 'http');

const plainHostArbitrary = fc.oneof(
  fc.domain(),
  fc.ipV4(),
  fc.constantFrom('localhost', 'xn--lather-3of.io')
);

function originPartsArbitrary(host: fc.Arbitrary<string>): fc.Arbitrary<OriginParts> {
  return fc.record({
    scheme: schemeArbitrary,
    host,
    port: fc.option(fc.integer({ min: minPort, max: maxPort }).map(String), { freq: 2 }),
  });
}

function toOrigin({ scheme, host, port }: OriginParts) {
  return port === null ? `${scheme}://${host}` : `${scheme}://${host}:${port}`;
}

function webOriginArbitrary(parts: fc.Arbitrary<OriginParts>): fc.Arbitrary<GeneratedOrigin> {
  return fc
    .record({
      parts,
      hasUpperCaseHost: fc.boolean(),
      hasUpperCaseScheme: fc.boolean(),
      hasDefaultPort: fc.boolean(),
      hasSlash: fc.boolean(),
    })
    .map(({ parts: { scheme, host, port }, ...shape }) => {
      const origin = toOrigin({
        scheme,
        host: shape.hasUpperCaseHost ? host.toUpperCase() : host,
        port: port === null && shape.hasDefaultPort ? defaultPorts[scheme] : port,
      });
      const shown = shape.hasUpperCaseScheme
        ? origin.replace(scheme, scheme.toUpperCase())
        : origin;
      const hostAndPort = port === null ? host : `${host}:${port}`;
      return {
        origin: shape.hasSlash ? `${shown}/` : shown,
        display: { ok: true, origin: scheme === 'https' ? hostAndPort : `http://${hostAndPort}` },
      };
    });
}

type OriginChange = (parts: OriginParts) => string;

const notAnOriginChanges: OriginChange[] = [
  parts => `${toOrigin(parts)}/path`,
  parts => `${toOrigin(parts)}/?q=1`,
  parts => `${toOrigin(parts)}?`,
  parts => `${toOrigin(parts)}#top`,
  parts => `${toOrigin(parts)}//`,
  parts => `${toOrigin(parts)}/.`,
  parts => `${toOrigin(parts)}/..`,
  parts => `${toOrigin(parts)}/%2e`,
  parts => `${toOrigin(parts)}\\`,
  parts => ` ${toOrigin(parts)}`,
  parts => `${toOrigin(parts)} `,
  ({ scheme, host }) => `${scheme}://user@${host}`,
  ({ scheme, host }) => `${scheme}://user:pass@${host}`,
  ({ scheme, host }) => `${scheme}://${host}.`,
  ({ scheme, host }) => `${scheme}://${host}:0${defaultPorts[scheme]}`,
  ({ scheme }) => `${scheme}://l\u{435}ather.io`,
  ({ scheme }) => `${scheme}://.`,
];

const unsupportedSchemeChanges: OriginChange[] = [
  () => 'javascript:alert(1)',
  ({ host }) => `data:text/html,${host}`,
  ({ host }) => `file:///${host}`,
  ({ host }) => `ftp://${host}`,
  ({ host }) => `chrome-extension://${host}`,
  ({ host }) => `wss://${host}`,
];

function changedOriginArbitrary(
  changes: OriginChange[],
  reason: 'not-an-origin' | 'unsupported-scheme'
) {
  return fc
    .tuple(originPartsArbitrary(plainHostArbitrary), fc.constantFrom(...changes))
    .map(([parts, change]): GeneratedOrigin => {
      return { origin: change(parts), display: { ok: false, reason } };
    });
}

const brokenOriginArbitrary: fc.Arbitrary<GeneratedOrigin> = fc.oneof(
  { arbitrary: changedOriginArbitrary(notAnOriginChanges, 'not-an-origin'), weight: 6 },
  { arbitrary: changedOriginArbitrary(unsupportedSchemeChanges, 'unsupported-scheme'), weight: 2 },
  {
    arbitrary: fc
      .string({ unit: fc.constantFrom(...garbageCharacters), maxLength: 20 })
      .map((origin): GeneratedOrigin => {
        return { origin, display: { ok: false, reason: 'unparseable-origin' } };
      }),
    weight: 1,
  }
);

export const originArbitrary = fc.oneof(
  webOriginArbitrary(
    originPartsArbitrary(
      fc.oneof(
        { arbitrary: plainHostArbitrary, weight: 4 },
        { arbitrary: fc.constantFrom('[::1]', '[2001:db8::1]'), weight: 1 }
      )
    )
  ),
  brokenOriginArbitrary
);

const otherOriginChanges: ((parts: OriginParts) => OriginParts)[] = [
  parts => ({ ...parts, host: 'frame.example.org' }),
  parts => ({ ...parts, host: `frame.${parts.host}` }),
  parts => ({ ...parts, port: `1${parts.port ?? defaultPorts[parts.scheme]}` }),
  parts => ({ ...parts, scheme: parts.scheme === 'https' ? 'http' : 'https' }),
];

interface GeneratedRequester {
  requester: ApprovalRequester;
  view: ApprovalRequesterView;
  blockReasons: ApprovalBlockReason[];
  warningReasons: ApprovalWarningReason[];
}

const internalRequester: GeneratedRequester = {
  requester: { source: 'internal' },
  view: { source: 'internal' },
  blockReasons: [],
  warningReasons: [],
};

const externalRequesterArbitrary = fc
  .record({
    scheme: schemeArbitrary,
    host: fc.stringMatching(/^[a-z][a-z0-9]{0,7}$/).map(label => `${label}.example.com`),
    port: fc.constantFrom(null, '4444'),
  })
  .chain(parts => {
    const same = webOriginArbitrary(fc.constant(parts));
    const other = webOriginArbitrary(
      fc.constantFrom(...otherOriginChanges).map(change => change(parts))
    );
    return fc.record({
      origin: fc.oneof(
        { arbitrary: same, weight: 4 },
        { arbitrary: brokenOriginArbitrary, weight: 1 }
      ),
      frame: fc.oneof(
        { arbitrary: fc.constant(null), weight: 2 },
        { arbitrary: fc.oneof(same, brokenOriginArbitrary), weight: 2 },
        { arbitrary: other.map(frame => ({ ...frame, isOther: true })), weight: 2 }
      ),
      connection: fc.constantFrom<ApprovalConnection>(
        'connected',
        'connected',
        'connected',
        'not-connected'
      ),
    });
  })
  .map(({ origin, frame, connection }): GeneratedRequester => {
    const hasInvalidOrigin = !origin.display.ok || (frame !== null && !frame.display.ok);
    const isEmbedded = origin.display.ok && frame !== null && 'isOther' in frame;
    const shared = { source: 'external' as const, connection };
    return {
      requester:
        frame === null
          ? { ...shared, origin: origin.origin }
          : { ...shared, origin: origin.origin, frameOrigin: frame.origin },
      view:
        frame === null
          ? { ...shared, origin: origin.display }
          : { ...shared, origin: origin.display, frameOrigin: frame.display },
      blockReasons: [
        ...(hasInvalidOrigin ? ['invalid-requester-origin' as const] : []),
        ...(connection === 'connected' ? [] : ['requester-not-connected' as const]),
      ],
      warningReasons: isEmbedded ? ['embedded-requester'] : [],
    };
  });

export const requesterArbitrary = fc.oneof(
  { arbitrary: fc.constant(internalRequester), weight: 1 },
  { arbitrary: externalRequesterArbitrary, weight: 6 }
);

const chainIds: Record<NetworkModes, number> = {
  mainnet: ChainId.Mainnet,
  testnet: ChainId.Testnet,
};
const highFeeMicroStx = 5_000_000n;
const maxUint64 = 2n ** 64n - 1n;
const amountArbitrary = fc.bigInt({ min: 0n, max: maxUint64 });

function otherMode(mode: NetworkModes): NetworkModes {
  return mode === 'mainnet' ? 'testnet' : 'mainnet';
}

export interface GeneratedApprovalCase {
  mode: NetworkModes;
  senderPublicKey: string;
  sponsorPublicKey: string;
  sender: string;
  recipient: string;
  payload: 'transfer' | 'call' | 'unrestricted-call';
  amount: bigint;
  fee: bigint;
  nonce: bigint;
  sponsorFee: bigint | null;
  context: StacksTransactionApprovalContext;
  requesterView: ApprovalRequesterView;
  blockReasons: ApprovalBlockReason[];
  warningReasons: ApprovalWarningReason[];
}

interface GeneratedAccount {
  publicKey: string;
  addresses: Record<NetworkModes, string>;
}

const accounts: GeneratedAccount[] = [
  {
    publicKey: '031b84c5567b126440995d3ed5aaba0565d71e1834604819ff9c17f5e9d5dd078f',
    addresses: {
      mainnet: 'SP1WV0048ERKB55592H81MK6J4TTRP8TSGC4JX54N',
      testnet: 'ST1WV0048ERKB55592H81MK6J4TTRP8TSGE8VSTHJ',
    },
  },
  {
    publicKey: '024d4b6cd1361032ca9bd2aeb9d900aa4d45d9ead80ac9423374c451a7254d0766',
    addresses: {
      mainnet: 'SP3NW1VGB5AWYG9VTC062A53NW8N34GD1R7QANGAJ',
      testnet: 'ST3NW1VGB5AWYG9VTC062A53NW8N34GD1R487DK2N',
    },
  },
  {
    publicKey: '02531fe6068134503d2723133227c867ac8fa6c83c537e9a44c3c5bdbdcb1fe337',
    addresses: {
      mainnet: 'SP10QTJZ91MTKCCK7Q3SAZBY9AC8H3H0TWK14V0MZ',
      testnet: 'ST10QTJZ91MTKCCK7Q3SAZBY9AC8H3H0TWKH6JV5P',
    },
  },
  {
    publicKey: '03462779ad4aad39514614751a71085f2f10e1c7a593e4e030efb5b8721ce55b0b',
    addresses: {
      mainnet: 'SP248VEYQK67SZ06MZ0NMZ776TP42YC8AXJWQ8A78',
      testnet: 'ST248VEYQK67SZ06MZ0NMZ776TP42YC8AXJHJEB7W',
    },
  },
];

const mismatchRarity = 7;
const sponsorRarity = 4;

export const approvalCaseArbitrary: fc.Arbitrary<GeneratedApprovalCase> = fc
  .record({
    mode: fc.constantFrom<NetworkModes>('mainnet', 'testnet'),
    accounts: fc.shuffledSubarray(accounts, { minLength: accounts.length }),
    fee: fc.oneof(
      fc.bigInt({ min: 0n, max: highFeeMicroStx }),
      fc.constantFrom(highFeeMicroStx, highFeeMicroStx + 1n),
      fc.bigInt({ min: highFeeMicroStx + 1n, max: maxUint64 })
    ),
    nonce: amountArbitrary,
    amount: amountArbitrary,
    isSponsored: oneIn(sponsorRarity),
    sponsorFee: amountArbitrary,
    payload: fc.constantFrom<GeneratedApprovalCase['payload']>(
      'transfer',
      'call',
      'unrestricted-call'
    ),
    mismatchesNetwork: oneIn(mismatchRarity),
    mismatchesChainId: oneIn(mismatchRarity),
    mismatchesSender: oneIn(mismatchRarity),
    requester: requesterArbitrary,
    index: fc.nat({ max: 4 }),
    signer: fc.constantFrom<'software' | 'ledger'>('software', 'ledger'),
  })
  .map(({ mode, fee, isSponsored, requester, payload, ...choices }) => {
    const [senderAccount, recipientAccount, otherAccount, sponsorAccount] = choices.accounts;
    if (!senderAccount || !recipientAccount || !otherAccount || !sponsorAccount)
      throw new Error('Expected four accounts');
    const sender = senderAccount.addresses[mode];
    const contextMode = choices.mismatchesNetwork ? otherMode(mode) : mode;
    return {
      mode,
      senderPublicKey: senderAccount.publicKey,
      sponsorPublicKey: sponsorAccount.publicKey,
      sender,
      recipient: recipientAccount.addresses[mode],
      payload,
      amount: choices.amount,
      fee,
      nonce: choices.nonce,
      sponsorFee: isSponsored ? choices.sponsorFee : null,
      context: {
        requester: requester.requester,
        signingAccount: {
          address: choices.mismatchesSender ? otherAccount.addresses[mode] : sender,
          index: choices.index,
          signer: choices.signer,
        },
        expectedSender: { kind: 'single-sig' },
        network: { id: contextMode, name: contextMode, mode: contextMode },
        chainId: chainIds[choices.mismatchesChainId ? otherMode(mode) : mode],
      },
      requesterView: requester.view,
      blockReasons: [
        ...requester.blockReasons,
        ...(choices.mismatchesNetwork ? ['network-mismatch' as const] : []),
        ...(choices.mismatchesChainId ? ['chain-id-mismatch' as const] : []),
        ...(choices.mismatchesSender ? ['sender-mismatch' as const] : []),
      ],
      warningReasons: [
        ...requester.warningReasons,
        ...(payload === 'unrestricted-call'
          ? ['unrestricted-post-condition-mode' as const, 'unprotected-staking' as const]
          : []),
        ...(fee > highFeeMicroStx && !isSponsored ? ['high-fee' as const] : []),
      ],
    };
  });
