import * as btc from '@scure/btc-signer';
import { concatBytes, pubECDSA, sha256, signECDSA } from '@scure/btc-signer/utils';
import { bytesToHex, hexToBytes } from '@stacks/common';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import {
  createBitcoinAddress,
  signBip322MessageSimple,
  verifyP2wpkhBip322Signature,
} from '@leather.io/bitcoin';
import type { BitcoinNetworkModes, NetworkModes } from '@leather.io/models';

import {
  type RequesterTruth,
  type TextSegment,
  anyInput,
  badOrigin,
  expectedRequesterBlocks,
  expectedRequesterWarnings,
  expectedTextOf,
  rawTextOf,
  requesterTruth,
  snapshotOf,
  textSegments,
  toRequester,
  trustedRequester,
  utf8Bytes,
  withMutatedField,
} from './approval-arbitraries.test-utils';
import { describeApprovalContract } from './approval-contract.test-utils';
import { createBitcoinMessageApproval } from './bitcoin-message-approval';
import type {
  BitcoinMessageApprovalContext,
  BitcoinMessageBlockReason,
  BitcoinMessagePaymentType,
  BitcoinMessageSignable,
  BitcoinMessageWarningReason,
} from './bitcoin-message-approval.types';

const privateKey = hexToBytes('11'.repeat(32));
const otherPrivateKey = hexToBytes('22'.repeat(32));
const publicKey = pubECDSA(privateKey);
const xOnlyKey = publicKey.slice(1);
const maxMessageBytes = 16 * 1024;
const accountIndex = 2;
const emptyMessage = '';
const signInFirstLine = 'Sign in to Leather';
const messageTag = sha256(utf8Bytes('BIP0322-signed-message'));
const sighashAll = 1;
const captureDone = new Error('captured');

const btcNetworks: Record<BitcoinNetworkModes, typeof btc.NETWORK> = {
  mainnet: btc.NETWORK,
  testnet: btc.TEST_NETWORK,
  regtest: { ...btc.TEST_NETWORK, bech32: 'bcrt' },
  signet: btc.TEST_NETWORK,
};

function taggedMessageHash(message: string) {
  return bytesToHex(sha256(concatBytes(messageTag, messageTag, utf8Bytes(message))));
}

function addressOf(
  key: Uint8Array,
  paymentType: BitcoinMessagePaymentType,
  network: BitcoinNetworkModes
) {
  const address = btc.getAddress(
    paymentType === 'p2wpkh' ? 'wpkh' : 'tr',
    key,
    btcNetworks[network]
  );
  if (!address) throw new Error('Expected an address');
  return address;
}

type KeysTruth = 'both' | 'native-segwit-only' | 'taproot-only' | 'none';
type SignInTruth = 'none' | 'this-origin' | 'other-origin';

interface CaseTruth {
  paymentType: 'default' | BitcoinMessagePaymentType;
  keys: KeysTruth;
  accountAddress: BitcoinMessagePaymentType | 'other';
  accountParam: 'none' | 'same' | 'other';
  bitcoinNetwork: BitcoinNetworkModes;
  walletMode: 'matching' | 'other';
  networkParam: 'none' | 'same' | 'other';
  segments: TextSegment[];
  size: 'normal' | 'empty' | 'too-large';
  signIn: SignInTruth;
  typeParam: boolean;
  requester: RequesterTruth;
}

const caseTruth: fc.Arbitrary<CaseTruth> = fc.record({
  paymentType: fc.constantFrom<CaseTruth['paymentType']>('default', 'p2wpkh', 'p2tr'),
  keys: fc.constantFrom<KeysTruth>(
    'both',
    'both',
    'both',
    'native-segwit-only',
    'taproot-only',
    'none'
  ),
  accountAddress: fc.constantFrom<CaseTruth['accountAddress']>('p2wpkh', 'p2wpkh', 'p2tr', 'other'),
  accountParam: fc.constantFrom<CaseTruth['accountParam']>('none', 'same', 'same', 'other'),
  bitcoinNetwork: fc.constantFrom<BitcoinNetworkModes>('mainnet', 'testnet', 'signet', 'regtest'),
  walletMode: fc.constantFrom<CaseTruth['walletMode']>('matching', 'matching', 'matching', 'other'),
  networkParam: fc.constantFrom<CaseTruth['networkParam']>('none', 'same', 'same', 'other'),
  segments: textSegments,
  size: fc.constantFrom<CaseTruth['size']>('normal', 'normal', 'normal', 'empty', 'too-large'),
  signIn: fc.constantFrom<SignInTruth>('none', 'none', 'this-origin', 'other-origin'),
  typeParam: fc.boolean(),
  requester: requesterTruth,
});

function effectivePaymentType(truth: CaseTruth): BitcoinMessagePaymentType {
  return truth.paymentType === 'default' ? 'p2wpkh' : truth.paymentType;
}

function hasKey(truth: CaseTruth, paymentType: BitcoinMessagePaymentType) {
  if (truth.keys === 'both') return true;
  return truth.keys === (paymentType === 'p2wpkh' ? 'native-segwit-only' : 'taproot-only');
}

function messageOf(truth: CaseTruth) {
  if (truth.size === 'too-large') return 'a'.repeat(maxMessageBytes + 1);
  if (truth.size === 'empty') return emptyMessage;
  const body = rawTextOf(truth.segments);
  if (truth.signIn === 'none') return body;
  const requester = toRequester(truth.requester);
  const origin = requester.source === 'external' ? requester.origin : '';
  const domain = truth.signIn === 'this-origin' ? origin : 'https://evil.example';
  return `${signInFirstLine}\nDomain: ${domain}\n${body}`;
}

function coreModeOf(network: BitcoinNetworkModes): NetworkModes {
  return network === 'mainnet' ? 'mainnet' : 'testnet';
}

function walletModeOf(truth: CaseTruth): NetworkModes {
  const mode = coreModeOf(truth.bitcoinNetwork);
  if (truth.walletMode === 'matching') return mode;
  return mode === 'mainnet' ? 'testnet' : 'mainnet';
}

function requestOf(truth: CaseTruth) {
  const request: Record<string, unknown> = { message: messageOf(truth) };
  if (truth.paymentType !== 'default') request.paymentType = truth.paymentType;
  if (truth.networkParam !== 'none')
    request.network = truth.networkParam === 'same' ? truth.bitcoinNetwork : 'another-network';
  if (truth.accountParam !== 'none')
    request.account = truth.accountParam === 'same' ? accountIndex : accountIndex + 1;
  if (truth.typeParam) request.type = 'bip322';
  return request;
}

function accountAddressOf(truth: CaseTruth) {
  if (truth.accountAddress === 'other')
    return addressOf(otherPrivateKey, 'p2wpkh', truth.bitcoinNetwork);
  return addressOf(privateKey, truth.accountAddress, truth.bitcoinNetwork);
}

function contextOf(truth: CaseTruth): BitcoinMessageApprovalContext {
  const keys = bytesToHex(publicKey);
  return {
    requester: toRequester(truth.requester),
    signingAccount: { address: accountAddressOf(truth), index: accountIndex, signer: 'software' },
    network: { id: truth.bitcoinNetwork, name: truth.bitcoinNetwork, mode: walletModeOf(truth) },
    bitcoinNetwork: truth.bitcoinNetwork,
    accountKeys: {
      nativeSegwit: hasKey(truth, 'p2wpkh') ? keys : undefined,
      taproot: hasKey(truth, 'p2tr') ? keys : undefined,
    },
  };
}

function approveCase(truth: CaseTruth) {
  const result = createBitcoinMessageApproval(requestOf(truth), contextOf(truth));
  if (!result.ok) throw new Error(`Expected an approval, got ${result.reason}`);
  return result.approval;
}

async function psbtTheWalletSigns(truth: CaseTruth) {
  const paymentType = effectivePaymentType(truth);
  const captured = { psbtHex: '' };
  try {
    await signBip322MessageSimple({
      address: createBitcoinAddress(addressOf(privateKey, paymentType, truth.bitcoinNetwork)),
      message: messageOf(truth),
      network: truth.bitcoinNetwork,
      signPsbt(psbt) {
        if (paymentType === 'p2tr')
          psbt.data.inputs.forEach(input => (input.tapInternalKey = xOnlyKey));
        captured.psbtHex = psbt.toHex();
        return Promise.reject(captureDone);
      },
    });
  } catch (error) {
    if (error !== captureDone) throw error;
  }
  return captured.psbtHex;
}

const blockOrder: BitcoinMessageBlockReason[] = [
  'invalid-requester-origin',
  'flagged-requester',
  'requester-not-connected',
  'sign-in-domain-mismatch',
  'network-mismatch',
  'account-mismatch',
  'missing-payment-key',
  'message-too-large',
];

function expectedBlocks(truth: CaseTruth) {
  const paymentType = effectivePaymentType(truth);
  const blocks = new Set<BitcoinMessageBlockReason>(expectedRequesterBlocks(truth.requester));
  if (truth.size === 'normal' && truth.signIn === 'other-origin')
    blocks.add('sign-in-domain-mismatch');
  if (truth.walletMode === 'other' || truth.networkParam === 'other')
    blocks.add('network-mismatch');
  const ownsShownAddress = truth.accountAddress !== 'other' && hasKey(truth, truth.accountAddress);
  if (!ownsShownAddress || truth.accountParam === 'other') blocks.add('account-mismatch');
  if (!hasKey(truth, paymentType)) blocks.add('missing-payment-key');
  if (truth.size === 'too-large') blocks.add('message-too-large');
  return blockOrder.filter(reason => blocks.has(reason));
}

function expectedMessage(truth: CaseTruth) {
  if (truth.size === 'too-large')
    return { text: 'a'.repeat(maxMessageBytes), escaped: false, truncated: true };
  if (truth.size === 'empty') return { text: '', escaped: false, truncated: false };
  const body = expectedTextOf(truth.segments);
  const message = messageOf(truth);
  const prefix = message.slice(0, message.length - rawTextOf(truth.segments).length);
  return { ...body, text: `${prefix}${body.text}` };
}

function expectedWarnings(truth: CaseTruth) {
  const warnings: BitcoinMessageWarningReason[] = expectedRequesterWarnings(truth.requester);
  if (expectedMessage(truth).escaped) warnings.push('hidden-message-characters');
  return warnings;
}

async function expectedSignable(truth: CaseTruth) {
  const paymentType = effectivePaymentType(truth);
  const message = messageOf(truth);
  return {
    message,
    messageHash: taggedMessageHash(message),
    address: addressOf(privateKey, paymentType, truth.bitcoinNetwork),
    key: paymentType === 'p2wpkh' ? 'native-segwit' : 'taproot',
    publicKey: bytesToHex(paymentType === 'p2wpkh' ? publicKey : xOnlyKey),
    psbtHex: await psbtTheWalletSigns(truth),
    sighashType: paymentType === 'p2wpkh' ? sighashAll : 0,
  };
}

function encodeWitness(items: Uint8Array[]) {
  return concatBytes(
    Uint8Array.of(items.length),
    ...items.flatMap(item => [Uint8Array.of(item.length), item])
  );
}

function signWithRealKey(signable: BitcoinMessageSignable) {
  const signature = signECDSA(hexToBytes(signable.signatureHash), privateKey);
  const witness = encodeWitness([concatBytes(signature, Uint8Array.of(sighashAll)), publicKey]);
  return btoa(String.fromCharCode(...witness));
}

const helloCase: CaseTruth = {
  paymentType: 'p2wpkh',
  keys: 'both',
  accountAddress: 'p2wpkh',
  accountParam: 'none',
  bitcoinNetwork: 'mainnet',
  walletMode: 'matching',
  networkParam: 'none',
  segments: [{ raw: 'Hello World', plain: 'Hello World', escaped: 'Hello World', hidden: false }],
  size: 'normal',
  signIn: 'none',
  typeParam: false,
  requester: trustedRequester,
};

describe('a BIP-322 message', () => {
  test('shows the text, the address that signs and carries the PSBT and hash to sign', async () => {
    const approval = approveCase(helloCase);
    const address = addressOf(privateKey, 'p2wpkh', 'mainnet');
    expect(approval).toMatchObject({
      bitcoinNetwork: 'mainnet',
      paymentType: 'p2wpkh',
      address,
      accountAddresses: {
        nativeSegwit: address,
        taproot: addressOf(privateKey, 'p2tr', 'mainnet'),
      },
      message: { text: 'Hello World', escaped: false, truncated: false },
      messageHash: 'f0eb03b1a75ac6d9847f55c624a99169b5dccba2a31f5b23bea77ba270de0a7a',
      state: {
        status: 'ready',
        signable: {
          message: 'Hello World',
          address,
          key: 'native-segwit',
          publicKey: bytesToHex(publicKey),
          psbtHex: await psbtTheWalletSigns(helloCase),
          sighashType: sighashAll,
        },
      },
    });
  });

  test('allows a message of exactly the size limit and blocks one byte more', () => {
    const atLimit = createBitcoinMessageApproval(
      { message: 'a'.repeat(maxMessageBytes) },
      contextOf(helloCase)
    );
    const overLimit = createBitcoinMessageApproval(
      { message: 'a'.repeat(maxMessageBytes + 1) },
      contextOf(helloCase)
    );
    expect(atLimit.ok && atLimit.approval.state.status).toEqual('ready');
    expect(overLimit.ok && overLimit.approval.state).toEqual({
      status: 'blocked',
      reasons: ['message-too-large'],
    });
  });

  test.each([
    ['no request', undefined],
    ['a message that is not text', { message: 7 }],
    ['a legacy message type', { message: 'hi', type: 'legacy' }],
    [
      'a payment type the wallet does not sign messages for',
      { message: 'hi', paymentType: 'p2sh' },
    ],
    ['an account that is not an index', { message: 'hi', account: -1 }],
    ['a network that is not text', { message: 'hi', network: 1 }],
  ])('fails on %s', (_name, request) => {
    expect(createBitcoinMessageApproval(request, contextOf(helloCase))).toEqual({
      ok: false,
      reason: 'invalid-request',
    });
  });

  test.each([
    ['is not hex', 'zz'],
    ['is not a point on the curve', `02${'ff'.repeat(32)}`],
  ])('fails when the account key %s', (_name, nativeSegwit) => {
    expect(
      createBitcoinMessageApproval(
        { message: 'hi' },
        { ...contextOf(helloCase), accountKeys: { nativeSegwit } }
      )
    ).toEqual({ ok: false, reason: 'invalid-account-key' });
  });
});

describe('any BIP-322 message', () => {
  test('gives the exact state, shown fields and signable', async () => {
    await fc.assert(
      fc.asyncProperty(caseTruth, async truth => {
        const approval = approveCase(truth);
        const paymentType = effectivePaymentType(truth);
        const blocks = expectedBlocks(truth);
        const warnings = expectedWarnings(truth);
        const { state } = approval;
        expect(approval.message).toEqual(expectedMessage(truth));
        expect(approval.paymentType).toEqual(paymentType);
        expect(approval.bitcoinNetwork).toEqual(truth.bitcoinNetwork);
        expect(approval.signingAccount.address).toEqual(accountAddressOf(truth));
        expect(approval.accountAddresses).toEqual({
          nativeSegwit: hasKey(truth, 'p2wpkh')
            ? addressOf(privateKey, 'p2wpkh', truth.bitcoinNetwork)
            : null,
          taproot: hasKey(truth, 'p2tr')
            ? addressOf(privateKey, 'p2tr', truth.bitcoinNetwork)
            : null,
        });
        expect(approval.address).toEqual(
          hasKey(truth, paymentType)
            ? addressOf(privateKey, paymentType, truth.bitcoinNetwork)
            : null
        );
        expect(approval.messageHash).toEqual(
          hasKey(truth, paymentType) && truth.size !== 'too-large'
            ? taggedMessageHash(messageOf(truth))
            : null
        );
        if (state.status === 'blocked') {
          expect(state).toEqual({ status: 'blocked', reasons: blocks });
          return;
        }
        expect(blocks).toEqual([]);
        expect(state.status).toEqual(warnings.length > 0 ? 'warned' : 'ready');
        expect(state.status === 'warned' ? state.reasons : []).toEqual(warnings);
        const { signatureHash, ...signable } = state.signable;
        expect(signable).toEqual(await expectedSignable(truth));
        expect(signatureHash).toMatch(/^[0-9a-f]{64}$/);
      }),
      { numRuns: 300 }
    );
  });

  test('carries a hash that makes a valid BIP-322 signature when signed with the real key', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const { state } = approveCase({ ...truth, paymentType: 'p2wpkh' });
        if (state.status === 'blocked') return;
        const { signable } = state;
        expect(
          verifyP2wpkhBip322Signature(signable.address, signable.message, signWithRealKey(signable))
        ).toEqual(true);
      }),
      { numRuns: 60 }
    );
  });

  test('keeps its answer when the context changes after the call', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const context = contextOf(truth);
        const result = createBitcoinMessageApproval(requestOf(truth), context);
        const before = snapshotOf(result);
        context.accountKeys.nativeSegwit = bytesToHex(pubECDSA(otherPrivateKey));
        context.accountKeys.taproot = undefined;
        context.bitcoinNetwork = 'signet';
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.index = 99;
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
        request => {
          const result = createBitcoinMessageApproval(request, contextOf(helloCase));
          if (!result.ok) {
            expect(typeof result.reason).toEqual('string');
            return;
          }
          const { state } = result.approval;
          expect('signable' in state).toEqual(state.status !== 'blocked');
        }
      ),
      { numRuns: 500 }
    );
  });
});

describeApprovalContract({
  name: 'bitcoin message',
  context: contextOf(helloCase),
  approve(context) {
    return createBitcoinMessageApproval({ message: 'Hello World', network: 'mainnet' }, context);
  },
  otherAccountContext: contextOf({ ...helloCase, accountAddress: 'other' }),
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: {
    ...contextOf(helloCase),
    network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  },
});
