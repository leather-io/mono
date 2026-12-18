import { pubECDSA } from '@scure/btc-signer/utils';
import { bytesToHex, hexToBytes } from '@stacks/common';
import { compressPublicKey, privateKeyToAddress, privateKeyToPublic } from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import type { BitcoinNetworkModes } from '@leather.io/models';

import {
  type RequesterTruth,
  anyInput,
  approvalOf,
  badOrigin,
  bitcoinAddressOf,
  expectedRequesterBlocks,
  expectedRequesterWarnings,
  failureOrOpenState,
  openSignableOf,
  requesterTruth,
  snapshotOf,
  toRequester,
  trustedRequester,
  walletModeOf,
  withMutatedField,
} from './approval-arbitraries.test-utils';
import { describeApprovalContract } from './approval-contract.test-utils';
import { createConnectApproval } from './connect-approval';
import type {
  ConnectAddress,
  ConnectApprovalContext,
  ConnectBlockReason,
  ConnectChain,
  ConnectMethod,
  ConnectPolicyAccount,
} from './connect-approval.types';

const nativeSegwitPrivateKey = hexToBytes('11'.repeat(32));
const taprootPrivateKey = hexToBytes('22'.repeat(32));
const stacksPrivateKey = `${'33'.repeat(32)}01`;
const otherPrivateKey = hexToBytes('44'.repeat(32));
const nativeSegwitKey = bytesToHex(pubECDSA(nativeSegwitPrivateKey));
const taprootKey = bytesToHex(pubECDSA(taprootPrivateKey));
const stacksKey = compressPublicKey(privateKeyToPublic(stacksPrivateKey));
const fingerprint = 'deadbeef';
const nativeSegwitPath = "m/84'/0'/2'/0/0";
const taprootPath = "m/86'/0'/2'/0/0";
const nativeSegwitDescriptor = 'wpkh(xpub-native-segwit)';
const taprootDescriptor = 'tr(xpub-taproot)';
const accountIndex = 2;

const bitcoinPolicy: ConnectPolicyAccount = {
  id: 'deadbeef/2/bc1qpolicyaddress/mainnet',
  chain: 'bitcoin',
  address: 'bc1qpolicyaddress',
  descriptor: 'wsh(sortedmulti(2,xpub-a,xpub-b))',
};
const stacksPolicy: ConnectPolicyAccount = {
  id: 'deadbeef/2/SM-policy-address/mainnet',
  chain: 'stacks',
  address: 'SM-policy-address',
  threshold: 2,
  publicKeys: [stacksKey, nativeSegwitKey],
};

interface KeyOverrides {
  nativeSegwit?: string;
  taproot?: string;
  stacks?: string;
}

type ChainsTruth = 'default' | 'bitcoin' | 'stacks' | 'both' | 'reversed' | 'repeated';

const chainsParams: Record<ChainsTruth, ConnectChain[] | undefined> = {
  default: undefined,
  bitcoin: ['bitcoin'],
  stacks: ['stacks'],
  both: ['bitcoin', 'stacks'],
  reversed: ['stacks', 'bitcoin'],
  repeated: ['stacks', 'stacks'],
};

const chainsAsked: Record<ChainsTruth, ConnectChain[]> = {
  default: ['bitcoin', 'stacks'],
  bitcoin: ['bitcoin'],
  stacks: ['stacks'],
  both: ['bitcoin', 'stacks'],
  reversed: ['bitcoin', 'stacks'],
  repeated: ['stacks'],
};

type ShownAccount = 'native-segwit' | 'taproot' | 'stacks' | 'other';

interface CaseTruth {
  method: ConnectMethod;
  params: boolean;
  chains: ChainsTruth;
  networkParam: 'none' | 'same' | 'other';
  accountParam: 'none' | 'same' | 'other';
  allowPolicy: boolean | undefined;
  hasNativeSegwit: boolean;
  hasTaproot: boolean;
  hasStacks: boolean;
  policy: 'none' | 'bitcoin' | 'stacks';
  shownAccount: ShownAccount;
  bitcoinNetwork: BitcoinNetworkModes;
  walletMode: 'matching' | 'other';
  requester: RequesterTruth;
}

const mostlyTrue = fc.constantFrom(true, true, true, false);

const caseTruth: fc.Arbitrary<CaseTruth> = fc.record({
  method: fc.constantFrom<ConnectMethod>('getAddresses', 'stx_getAddresses'),
  params: mostlyTrue,
  chains: fc.constantFrom<ChainsTruth>(
    'default',
    'bitcoin',
    'stacks',
    'both',
    'reversed',
    'repeated'
  ),
  networkParam: fc.constantFrom<CaseTruth['networkParam']>('none', 'same', 'same', 'other'),
  accountParam: fc.constantFrom<CaseTruth['accountParam']>('none', 'none', 'same', 'other'),
  allowPolicy: fc.constantFrom(undefined, true, false),
  hasNativeSegwit: mostlyTrue,
  hasTaproot: mostlyTrue,
  hasStacks: mostlyTrue,
  policy: fc.constantFrom<CaseTruth['policy']>('none', 'none', 'bitcoin', 'stacks'),
  shownAccount: fc.constantFrom<ShownAccount>(
    'native-segwit',
    'native-segwit',
    'taproot',
    'stacks',
    'other'
  ),
  bitcoinNetwork: fc.constantFrom<BitcoinNetworkModes>('mainnet', 'testnet', 'signet', 'regtest'),
  walletMode: fc.constantFrom<CaseTruth['walletMode']>('matching', 'matching', 'matching', 'other'),
  requester: requesterTruth,
});

function policyOf(truth: CaseTruth) {
  if (truth.policy === 'none') return undefined;
  return truth.policy === 'bitcoin' ? bitcoinPolicy : stacksPolicy;
}

function usedPolicyOf(truth: CaseTruth) {
  const isAllowed = !truth.params || truth.allowPolicy !== false;
  return isAllowed ? policyOf(truth) : undefined;
}

function nativeSegwitAddressOf(truth: CaseTruth) {
  return bitcoinAddressOf('wpkh', nativeSegwitPrivateKey, truth.bitcoinNetwork);
}

function taprootAddressOf(truth: CaseTruth) {
  return bitcoinAddressOf('tr', taprootPrivateKey, truth.bitcoinNetwork);
}

function stacksAddressOf(truth: CaseTruth) {
  return privateKeyToAddress(
    stacksPrivateKey,
    walletModeOf(truth.bitcoinNetwork, truth.walletMode)
  );
}

function walletAddressOf(truth: CaseTruth) {
  switch (truth.shownAccount) {
    case 'native-segwit':
      return nativeSegwitAddressOf(truth);
    case 'taproot':
      return taprootAddressOf(truth);
    case 'stacks':
      return stacksAddressOf(truth);
    default:
      return bitcoinAddressOf('wpkh', otherPrivateKey, truth.bitcoinNetwork);
  }
}

function contextOf(truth: CaseTruth): ConnectApprovalContext {
  return {
    requester: toRequester(truth.requester),
    signingAccount: { address: walletAddressOf(truth), index: accountIndex, signer: 'software' },
    network: {
      id: truth.bitcoinNetwork,
      name: truth.bitcoinNetwork,
      mode: walletModeOf(truth.bitcoinNetwork, truth.walletMode),
    },
    bitcoinNetwork: truth.bitcoinNetwork,
    fingerprint,
    nativeSegwit: truth.hasNativeSegwit
      ? {
          publicKey: nativeSegwitKey,
          derivationPath: nativeSegwitPath,
          descriptor: nativeSegwitDescriptor,
        }
      : undefined,
    taproot: truth.hasTaproot
      ? { publicKey: taprootKey, derivationPath: taprootPath, descriptor: taprootDescriptor }
      : undefined,
    stacksPublicKey: truth.hasStacks ? stacksKey : undefined,
    activePolicy: policyOf(truth),
  };
}

function requestOf(truth: CaseTruth) {
  if (!truth.params) return undefined;
  const request: Record<string, unknown> = {};
  if (truth.networkParam !== 'none')
    request.network = truth.networkParam === 'same' ? truth.bitcoinNetwork : 'another-network';
  if (truth.accountParam !== 'none')
    request.account = truth.accountParam === 'same' ? accountIndex : accountIndex + 1;
  if (truth.allowPolicy !== undefined) request.allowPolicyAccounts = truth.allowPolicy;
  const chains = chainsParams[truth.chains];
  if (chains) request.chains = chains;
  return request;
}

function chainsOf(truth: CaseTruth) {
  const isChainsRead = truth.params && truth.method === 'getAddresses';
  return isChainsRead ? chainsAsked[truth.chains] : chainsAsked.default;
}

function accountAddressesOf(truth: CaseTruth): ConnectAddress[] {
  const policy = usedPolicyOf(truth);
  if (policy?.chain === 'bitcoin')
    return [
      { symbol: 'BTC', type: 'p2wsh', address: policy.address, descriptor: policy.descriptor },
    ];
  if (policy?.chain === 'stacks')
    return [
      {
        symbol: 'STX',
        kind: 'multisig',
        address: policy.address,
        threshold: policy.threshold,
        publicKeys: policy.publicKeys,
      },
    ];
  const addresses: ConnectAddress[] = [];
  if (truth.hasNativeSegwit)
    addresses.push({
      symbol: 'BTC',
      type: 'p2wpkh',
      address: nativeSegwitAddressOf(truth),
      publicKey: nativeSegwitKey,
      derivationPath: nativeSegwitPath,
      descriptor: nativeSegwitDescriptor,
      fingerprint,
    });
  if (truth.hasTaproot)
    addresses.push({
      symbol: 'BTC',
      type: 'p2tr',
      address: taprootAddressOf(truth),
      publicKey: taprootKey,
      tweakedPublicKey: bytesToHex(pubECDSA(taprootPrivateKey).slice(1)),
      derivationPath: taprootPath,
      descriptor: taprootDescriptor,
      fingerprint,
    });
  if (truth.hasStacks)
    addresses.push({
      symbol: 'STX',
      kind: 'single-sig',
      address: stacksAddressOf(truth),
      publicKey: stacksKey,
    });
  return addresses;
}

function expectedAddresses(truth: CaseTruth) {
  const chains = chainsOf(truth);
  return accountAddressesOf(truth).filter(address =>
    chains.includes(address.symbol === 'BTC' ? 'bitcoin' : 'stacks')
  );
}

function expectedMissingChains(truth: CaseTruth) {
  const symbols = expectedAddresses(truth).map(address => address.symbol);
  return chainsOf(truth).filter(chain => !symbols.includes(chain === 'bitcoin' ? 'BTC' : 'STX'));
}

function isWalletAccountKnown(truth: CaseTruth) {
  if (truth.shownAccount === 'native-segwit') return truth.hasNativeSegwit;
  if (truth.shownAccount === 'taproot') return truth.hasTaproot;
  return truth.shownAccount === 'stacks' && truth.hasStacks;
}

const blockOrder: ConnectBlockReason[] = [
  'invalid-requester-origin',
  'flagged-requester',
  'network-mismatch',
  'account-mismatch',
  'no-account-for-chains',
];

function expectedBlocks(truth: CaseTruth) {
  const blocks = new Set<ConnectBlockReason>(
    expectedRequesterBlocks(truth.requester, { needsConnection: false })
  );
  const isOtherNetworkAsked = truth.params && truth.networkParam === 'other';
  if (truth.walletMode === 'other' || isOtherNetworkAsked) blocks.add('network-mismatch');
  const isOtherAccountAsked = truth.params && truth.accountParam === 'other';
  if (!isWalletAccountKnown(truth) || isOtherAccountAsked) blocks.add('account-mismatch');
  if (expectedAddresses(truth).length === 0) blocks.add('no-account-for-chains');
  return blockOrder.filter(reason => blocks.has(reason));
}

function approveCase(truth: CaseTruth) {
  return approvalOf(createConnectApproval(truth.method, requestOf(truth), contextOf(truth)));
}

const walletCase: CaseTruth = {
  method: 'getAddresses',
  params: false,
  chains: 'default',
  networkParam: 'none',
  accountParam: 'none',
  allowPolicy: undefined,
  hasNativeSegwit: true,
  hasTaproot: true,
  hasStacks: true,
  policy: 'none',
  shownAccount: 'native-segwit',
  bitcoinNetwork: 'mainnet',
  walletMode: 'matching',
  requester: { ...trustedRequester, connection: 'not-connected' },
};

describe('a connect request', () => {
  test('shows and returns the three addresses of the account to an app not yet connected', () => {
    const addresses = [
      {
        symbol: 'BTC',
        type: 'p2wpkh',
        address: 'bc1ql3e9pgs3mmwuwrh95fecme0s0qtn2880lsvsd5',
        publicKey: nativeSegwitKey,
        derivationPath: nativeSegwitPath,
        descriptor: nativeSegwitDescriptor,
        fingerprint,
      },
      {
        symbol: 'BTC',
        type: 'p2tr',
        address: bitcoinAddressOf('tr', taprootPrivateKey, 'mainnet'),
        publicKey: taprootKey,
        tweakedPublicKey: taprootKey.slice(2),
        derivationPath: taprootPath,
        descriptor: taprootDescriptor,
        fingerprint,
      },
      {
        symbol: 'STX',
        kind: 'single-sig',
        address: privateKeyToAddress(stacksPrivateKey, 'mainnet'),
        publicKey: stacksKey,
      },
    ];
    expect(approveCase(walletCase)).toMatchObject({
      method: 'getAddresses',
      account: 'wallet',
      chains: ['bitcoin', 'stacks'],
      missingChains: [],
      addresses,
      state: { status: 'ready', signable: { addresses, policyId: null } },
    });
  });

  test.each([
    ['null params', null],
    ['params that are a list', []],
    ['params that are text', 'bitcoin'],
    ['a network that is not text', { network: 1 }],
    ['an account that is not an index', { account: -1 }],
    ['a policy switch that is not a boolean', { allowPolicyAccounts: 'no' }],
    ['chains that are not a list', { chains: 'bitcoin' }],
    ['an empty chain list', { chains: [] }],
    ['an unknown chain', { chains: ['bitcoin', 'solana'] }],
  ])('fails on %s', (_name, request) => {
    expect(createConnectApproval('getAddresses', request, contextOf(walletCase))).toEqual({
      ok: false,
      reason: 'invalid-request',
    });
  });

  test('shows and returns the active policy, and binds the connection to it', () => {
    const approval = approveCase({ ...walletCase, policy: 'bitcoin' });
    const addresses = [
      {
        symbol: 'BTC',
        type: 'p2wsh',
        address: 'bc1qpolicyaddress',
        descriptor: 'wsh(sortedmulti(2,xpub-a,xpub-b))',
      },
    ];
    expect(approval).toMatchObject({
      account: 'policy',
      signingAccount: { address: 'bc1qpolicyaddress', index: accountIndex },
      missingChains: ['stacks'],
      addresses,
      state: {
        status: 'ready',
        signable: { addresses, policyId: 'deadbeef/2/bc1qpolicyaddress/mainnet' },
      },
    });
  });

  test('returns the wallet account when the app opts out of policy accounts', () => {
    const approval = approveCase({
      ...walletCase,
      params: true,
      allowPolicy: false,
      policy: 'bitcoin',
    });
    expect(approval).toMatchObject({
      account: 'wallet',
      signingAccount: { address: 'bc1ql3e9pgs3mmwuwrh95fecme0s0qtn2880lsvsd5' },
      state: { status: 'ready', signable: { policyId: null } },
    });
    expect(approval.addresses).toHaveLength(3);
  });

  test('blocks when the account has nothing for the chains asked', () => {
    const approval = approveCase({
      ...walletCase,
      params: true,
      chains: 'stacks',
      hasStacks: false,
    });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['no-account-for-chains'] });
  });

  test('blocks a request for another account', () => {
    const approval = approveCase({ ...walletCase, params: true, accountParam: 'other' });
    expect(approval.state).toEqual({ status: 'blocked', reasons: ['account-mismatch'] });
  });

  test('ignores chains on the legacy method, as the wallet does', () => {
    const result = createConnectApproval(
      'stx_getAddresses',
      { chains: ['solana'] },
      contextOf(walletCase)
    );
    expect(result.ok && result.approval.chains).toEqual(['bitcoin', 'stacks']);
  });

  test.each<[string, KeyOverrides]>([
    ['a native segwit key that is not hex', { nativeSegwit: 'zz' }],
    ['a native segwit key off the curve', { nativeSegwit: `02${'ff'.repeat(32)}` }],
    ['a taproot key without its prefix byte', { taproot: taprootKey.slice(2) }],
    ['a taproot key off the curve', { taproot: `02${'ff'.repeat(32)}` }],
    ['a stacks key that is not a key', { stacks: 'abcd' }],
  ])('fails on %s', (_name, keys) => {
    const base = contextOf(walletCase);
    const context: ConnectApprovalContext = {
      ...base,
      nativeSegwit: base.nativeSegwit && {
        ...base.nativeSegwit,
        publicKey: keys.nativeSegwit ?? nativeSegwitKey,
      },
      taproot: base.taproot && { ...base.taproot, publicKey: keys.taproot ?? taprootKey },
      stacksPublicKey: keys.stacks ?? stacksKey,
    };
    expect(createConnectApproval('getAddresses', undefined, context)).toEqual({
      ok: false,
      reason: 'invalid-account-key',
    });
  });

  test('writes keys in lower case whatever case the wallet gave', () => {
    const base = contextOf(walletCase);
    const context: ConnectApprovalContext = {
      ...base,
      nativeSegwit: base.nativeSegwit && {
        ...base.nativeSegwit,
        publicKey: nativeSegwitKey.toUpperCase(),
      },
    };
    const result = createConnectApproval('getAddresses', { chains: ['bitcoin'] }, context);
    expect(result.ok && result.approval.addresses[0]).toMatchObject({ publicKey: nativeSegwitKey });
  });
});

describe('any connect request', () => {
  test('gives the exact state, shown addresses and response', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const approval = approveCase(truth);
        const addresses = expectedAddresses(truth);
        const blocks = expectedBlocks(truth);
        const warnings = expectedRequesterWarnings(truth.requester);
        const { state } = approval;
        expect(approval.method).toEqual(truth.method);
        expect(approval.account).toEqual(usedPolicyOf(truth) ? 'policy' : 'wallet');
        expect(approval.chains).toEqual(chainsOf(truth));
        expect(approval.missingChains).toEqual(expectedMissingChains(truth));
        expect(approval.addresses).toEqual(addresses);
        const policy = usedPolicyOf(truth);
        expect(approval.signingAccount.address).toEqual(policy?.address ?? walletAddressOf(truth));
        const signable = openSignableOf(state, blocks, warnings);
        if (!signable) return;
        expect(signable).toEqual({ addresses, policyId: policy?.id ?? null });
      }),
      { numRuns: 1000 }
    );
  });

  test('keeps its answer when the context changes after the call', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const context = contextOf(truth);
        const result = createConnectApproval(truth.method, requestOf(truth), context);
        const before = snapshotOf(result);
        if (context.nativeSegwit) context.nativeSegwit.publicKey = taprootKey;
        if (context.taproot) context.taproot.descriptor = 'tr(changed)';
        if (context.activePolicy?.chain === 'stacks') context.activePolicy.publicKeys.push('more');
        if (context.activePolicy) context.activePolicy.address = 'changed';
        context.stacksPublicKey = nativeSegwitKey;
        context.fingerprint = 'changed';
        context.bitcoinNetwork = 'signet';
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.address = 'changed';
        context.network.id = 'changed';
        expect(snapshotOf(result)).toEqual(before);
      }),
      { numRuns: 200 }
    );
  });

  test('hands out lists that no later change can reach', () => {
    fc.assert(
      fc.property(caseTruth, truth => {
        const context = contextOf(truth);
        const request = requestOf(truth);
        const first = createConnectApproval(truth.method, request, context);
        if (!first.ok) throw new Error(`Expected an approval, got ${first.reason}`);
        const { approval } = first;
        const signableBefore = snapshotOf('signable' in approval.state && approval.state.signable);
        const before = snapshotOf(first);
        approval.chains.length = 0;
        approval.missingChains.push('bitcoin');
        approval.addresses.forEach(address => {
          address.address = 'changed';
          if (address.symbol === 'STX' && address.kind === 'multisig') address.publicKeys.push('x');
        });
        approval.addresses.push({
          symbol: 'STX',
          kind: 'single-sig',
          address: 'a',
          publicKey: 'b',
        });
        expect(snapshotOf('signable' in approval.state && approval.state.signable)).toEqual(
          signableBefore
        );
        expect(snapshotOf(createConnectApproval(truth.method, request, context))).toEqual(before);
        expect(snapshotOf(createConnectApproval('getAddresses', undefined, context))).toEqual(
          snapshotOf(createConnectApproval('getAddresses', undefined, contextOf(truth)))
        );
      }),
      { numRuns: 200 }
    );
  });

  test('never throws and never gives a blocked approval a response', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<ConnectMethod>('getAddresses', 'stx_getAddresses'),
        fc.oneof(
          anyInput,
          caseTruth.chain(truth => withMutatedField(requestOf(truth) ?? {}))
        ),
        caseTruth,
        (method, request, truth) => {
          const result = createConnectApproval(method, request, contextOf(truth));
          expect(['approved', 'invalid-request']).toContain(failureOrOpenState(result));
        }
      ),
      { numRuns: 1000 }
    );
  });
});

describeApprovalContract({
  name: 'connect',
  context: contextOf(walletCase),
  approve(context) {
    return createConnectApproval('getAddresses', { network: 'mainnet' }, context);
  },
  otherAccountContext: contextOf({ ...walletCase, shownAccount: 'other' }),
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: {
    ...contextOf(walletCase),
    network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  },
});
