import * as btc from '@scure/btc-signer';
import { bytesToHex } from '@stacks/common';
import {
  AddressHashMode,
  AddressVersion,
  addressFromPublicKeys,
  addressToString,
  compressPublicKey,
  createStacksPublicKey,
  privateKeyToAddress,
  privateKeyToPublic,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import {
  encodeExtendedPublicKeyForNetwork,
  instantiateBondDescriptor,
  makeNativeSegwitAccountKeychain,
  makeNativeSegwitAccountXpub as xpubOf,
} from '@leather.io/bitcoin';
import type { NetworkModes } from '@leather.io/models';

import {
  createBitcoinAddAccountApproval,
  createStacksAddAccountApproval,
} from './add-account-approval';
import type {
  AddAccountBlockReason,
  BitcoinAddAccountContext,
  StacksAddAccountContext,
} from './add-account-approval.types';
import {
  type RequesterTruth,
  anyInput,
  approvalOf,
  badOrigin,
  bitcoinAddressOf,
  btcNetworks,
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
import type { ApprovalState } from './approval.types';

const parentAccountId = 'deadbeef/3';
const accountIndex = 3;
const maxNameLength = 35;
const maxSavedPolicies = 1000;
const maxMultisigKeys = 20;
const privateKeyHexLength = 64;

const blockOrder: AddAccountBlockReason[] = [
  'invalid-requester-origin',
  'flagged-requester',
  'requester-not-connected',
  'network-mismatch',
  'account-mismatch',
  'descriptor-signing-unsupported',
  'invalid-vault-key',
  'duplicate-vault-key',
  'vault-threshold-out-of-range',
  'signer-not-in-vault',
];

function inOrder(blocks: Set<AddAccountBlockReason>) {
  return blockOrder.filter(reason => blocks.has(reason));
}

interface NameTruth {
  raw: string;
  stored: string | null;
  cleaned: boolean;
}

const nameAtLimit = 'n'.repeat(maxNameLength);
const plainName: NameTruth = { raw: 'Treasury vault', stored: 'Treasury vault', cleaned: false };
const hiddenName: NameTruth = { raw: '\u200bTeam\u202evault', stored: 'Teamvault', cleaned: true };

const nameTruths: NameTruth[] = [
  plainName,
  plainName,
  hiddenName,
  { raw: nameAtLimit, stored: nameAtLimit, cleaned: false },
  { raw: `${nameAtLimit}-and-more`, stored: nameAtLimit, cleaned: false },
  { raw: `\u00a0${nameAtLimit}\u0000tail`, stored: nameAtLimit, cleaned: true },
  { raw: '  Team vault  ', stored: 'Team vault', cleaned: false },
  { raw: ' Team\nvault\t', stored: 'Teamvault', cleaned: true },
  {
    raw: `${'n'.repeat(maxNameLength - 1)} tail`,
    stored: 'n'.repeat(maxNameLength - 1),
    cleaned: false,
  },
  { raw: '', stored: null, cleaned: false },
  { raw: '   ', stored: null, cleaned: false },
  { raw: '\u200b \u202e\ufeff', stored: null, cleaned: true },
];

const otherSavedName = 'Old name';

type SavedTruth = 'none' | 'this-same-name' | 'this-other-name' | 'another';

interface SharedTruth {
  name: NameTruth;
  networkParam: 'none' | 'same' | 'other';
  canAdd: boolean;
  saved: SavedTruth;
  shownAccount: 'own' | 'other';
  requester: RequesterTruth;
}

const sharedTruth = {
  name: fc.constantFrom(...nameTruths),
  networkParam: fc.constantFrom<SharedTruth['networkParam']>('none', 'same', 'same', 'other'),
  canAdd: fc.boolean(),
  saved: fc.constantFrom<SavedTruth>(
    'none',
    'none',
    'this-same-name',
    'this-other-name',
    'another'
  ),
  shownAccount: fc.constantFrom<SharedTruth['shownAccount']>('own', 'own', 'own', 'other'),
  requester: requesterTruth,
};

function policyIdOf(address: string | null, networkId: string) {
  return `${parentAccountId}/${address}/${networkId}`;
}

function storedNameOf(truth: SharedTruth, address: string | null) {
  if (truth.name.stored !== null) return truth.name.stored;
  return address === null ? 'Vault' : `Vault ${address.slice(0, 4)}…${address.slice(-4)}`;
}

function isSavedPolicy(truth: SharedTruth, address: string | null) {
  return address !== null && truth.saved.startsWith('this');
}

function savedPoliciesOf(truth: SharedTruth, address: string | null, networkId: string) {
  const another = { id: `feedface/0/${address}/${networkId}`, name: 'Another vault' };
  if (truth.saved === 'none') return [];
  if (!isSavedPolicy(truth, address)) return [another];
  const name = truth.saved === 'this-same-name' ? storedNameOf(truth, address) : otherSavedName;
  return [another, { id: policyIdOf(address, networkId), name }];
}

function sharedBlocks(truth: SharedTruth) {
  const blocks = new Set<AddAccountBlockReason>(
    expectedRequesterBlocks(truth.requester, { needsConnection: false })
  );
  if (truth.networkParam === 'other') blocks.add('network-mismatch');
  if (truth.shownAccount === 'other') blocks.add('account-mismatch');
  return blocks;
}

function sharedWarnings(truth: SharedTruth, address: string | null) {
  const isRenamed =
    truth.canAdd && truth.saved === 'this-other-name' && isSavedPolicy(truth, address);
  return [
    ...expectedRequesterWarnings(truth.requester),
    ...(truth.name.cleaned ? ['hidden-message-characters'] : []),
    ...(isRenamed ? ['vault-name-changes'] : []),
  ];
}

interface ApprovalLike {
  mode: string;
  name: string;
  saved: unknown;
  address: string | null;
  state: ApprovalState<unknown>;
}

function expectSharedFields(approval: ApprovalLike, truth: SharedTruth, blocks: string[]) {
  const { address } = approval;
  const savedName = truth.saved === 'this-same-name' ? approval.name : otherSavedName;
  expect(approval.mode).toEqual(truth.canAdd ? 'add' : 'verify');
  expect(approval.name).toEqual(storedNameOf(truth, address));
  expect(approval.saved).toEqual(
    isSavedPolicy(truth, address)
      ? { name: { text: savedName, escaped: false, truncated: false } }
      : null
  );
  return openSignableOf(approval.state, blocks, sharedWarnings(truth, address)) !== null;
}

function stacksKeyOf(seed: number) {
  const privateKey = `${seed.toString(16).padStart(privateKeyHexLength, '0')}01`;
  return compressPublicKey(privateKeyToPublic(privateKey));
}

function stacksAddressOf(seed: number, mode: NetworkModes) {
  return privateKeyToAddress(`${seed.toString(16).padStart(privateKeyHexLength, '0')}01`, mode);
}

const stacksAccountSeed = 1000;
const stacksOtherSeed = 2000;
const offCurveKey = `02${'ff'.repeat(32)}`;

interface StacksTruth extends SharedTruth {
  seeds: number[];
  accountAt: number | null;
  repeatFirstKey: boolean;
  upperCaseKeys: boolean;
  hasInvalidKey: boolean;
  threshold: 'valid' | 'zero' | 'above' | 'fraction';
  validThreshold: number;
  mode: NetworkModes;
}

const stacksTruth: fc.Arbitrary<StacksTruth> = fc
  .uniqueArray(fc.integer({ min: 1, max: 500 }), { minLength: 2, maxLength: 5 })
  .chain(seeds =>
    fc.record({
      ...sharedTruth,
      seeds: fc.constant(seeds),
      accountAt: fc.oneof(
        { weight: 4, arbitrary: fc.nat({ max: seeds.length - 1 }) },
        { weight: 1, arbitrary: fc.constant(null) }
      ),
      repeatFirstKey: fc.constantFrom(false, false, false, true),
      upperCaseKeys: fc.boolean(),
      hasInvalidKey: fc.constantFrom(false, false, false, true),
      threshold: fc.constantFrom<StacksTruth['threshold']>(
        'valid',
        'valid',
        'valid',
        'zero',
        'above',
        'fraction'
      ),
      validThreshold: fc.integer({ min: 1, max: seeds.length }),
      mode: fc.constantFrom<NetworkModes>('mainnet', 'testnet'),
    })
  );

function stacksKeysOf(truth: StacksTruth) {
  const keys = truth.seeds.map((seed, index) =>
    stacksKeyOf(index === truth.accountAt ? stacksAccountSeed : seed)
  );
  const repeated = truth.repeatFirstKey ? [...keys, keys[0] ?? offCurveKey] : keys;
  const cased = truth.upperCaseKeys ? repeated.map(key => key.toUpperCase()) : repeated;
  return truth.hasInvalidKey ? [...cased, offCurveKey] : cased;
}

function stacksThresholdOf(truth: StacksTruth) {
  const thresholds: Record<StacksTruth['threshold'], number> = {
    valid: truth.validThreshold,
    zero: 0,
    above: stacksKeysOf(truth).length + 1,
    fraction: 1.5,
  };
  return thresholds[truth.threshold];
}

function stacksPolicyAddressOf(truth: StacksTruth) {
  if (truth.hasInvalidKey || truth.threshold !== 'valid') return null;
  const version =
    truth.mode === 'mainnet' ? AddressVersion.MainnetMultiSig : AddressVersion.TestnetMultiSig;
  return addressToString(
    addressFromPublicKeys(
      version,
      AddressHashMode.P2SHNonSequential,
      truth.validThreshold,
      stacksKeysOf(truth).map(createStacksPublicKey)
    )
  );
}

function stacksRequestOf(truth: StacksTruth) {
  const request: Record<string, unknown> = {
    publicKeys: stacksKeysOf(truth),
    threshold: stacksThresholdOf(truth),
    name: truth.name.raw,
  };
  if (truth.networkParam !== 'none')
    request.network = truth.networkParam === 'same' ? truth.mode : 'another-network';
  return request;
}

function stacksContextOf(truth: StacksTruth): StacksAddAccountContext {
  const shownSeed = truth.shownAccount === 'own' ? stacksAccountSeed : stacksOtherSeed;
  return {
    requester: toRequester(truth.requester),
    signingAccount: {
      address: stacksAddressOf(shownSeed, truth.mode),
      index: accountIndex,
      signer: 'software',
    },
    network: { id: truth.mode, name: truth.mode, mode: truth.mode },
    canAddAccounts: truth.canAdd,
    parentAccountId,
    savedPolicies: savedPoliciesOf(truth, stacksPolicyAddressOf(truth), truth.mode),
    publicKey: stacksKeyOf(stacksAccountSeed),
  };
}

function stacksBlocksOf(truth: StacksTruth) {
  const blocks = sharedBlocks(truth);
  if (truth.hasInvalidKey) blocks.add('invalid-vault-key');
  if (truth.repeatFirstKey) blocks.add('duplicate-vault-key');
  if (truth.threshold !== 'valid') blocks.add('vault-threshold-out-of-range');
  if (truth.accountAt === null) blocks.add('signer-not-in-vault');
  return inOrder(blocks);
}

const stacksCase: StacksTruth = {
  name: plainName,
  networkParam: 'none',
  canAdd: true,
  saved: 'none',
  shownAccount: 'own',
  requester: trustedRequester,
  seeds: [11, 12, 13],
  accountAt: 1,
  repeatFirstKey: false,
  upperCaseKeys: false,
  hasInvalidKey: false,
  threshold: 'valid',
  validThreshold: 2,
  mode: 'mainnet',
};

function approveStacks(truth: StacksTruth) {
  return approvalOf(createStacksAddAccountApproval(stacksRequestOf(truth), stacksContextOf(truth)));
}

describe('a stacks add-account request', () => {
  test('stores the known two-of-two policy and answers with its address', () => {
    const keyA = '031b84c5567b126440995d3ed5aaba0565d71e1834604819ff9c17f5e9d5dd078f';
    const keyB = stacksKeyOf(stacksAccountSeed);
    const publicKeys = [keyA, keyB];
    const address = addressToString(
      addressFromPublicKeys(
        AddressVersion.TestnetMultiSig,
        AddressHashMode.P2SHNonSequential,
        2,
        publicKeys.map(createStacksPublicKey)
      )
    );
    const result = createStacksAddAccountApproval(
      { publicKeys, threshold: 2, name: 'Treasury vault', network: 'testnet' },
      stacksContextOf({ ...stacksCase, mode: 'testnet' })
    );
    expect(result.ok && result.approval).toMatchObject({
      mode: 'add',
      address,
      kind: 'multisig',
      threshold: 2,
      signers: [
        { publicKey: keyA, isAccount: false },
        { publicKey: keyB, isAccount: true },
      ],
      state: {
        status: 'ready',
        signable: {
          mode: 'add',
          name: 'Treasury vault',
          policy: {
            id: `deadbeef/3/${address}/testnet`,
            parentAccountId,
            networkId: 'testnet',
            chain: 'stacks',
            address,
            publicKeys,
            threshold: 2,
            role: 'signer',
          },
          response: {
            address,
            publicKeys,
            threshold: 2,
            role: 'signer',
            accountId: address,
            added: true,
            name: 'Treasury vault',
          },
        },
      },
    });
  });

  test.each([
    ['no request', undefined],
    ['keys that are not a list', { publicKeys: 'abc', threshold: 1, name: 'a' }],
    ['a key that is not text', { publicKeys: [stacksKeyOf(1), 7], threshold: 1, name: 'a' }],
    ['one key only', { publicKeys: [stacksKeyOf(1)], threshold: 1, name: 'a' }],
    [
      'more than fifteen keys',
      {
        publicKeys: Array.from({ length: 16 }, (_, index) => stacksKeyOf(index + 1)),
        threshold: 2,
        name: 'a',
      },
    ],
    [
      'a threshold that is not a number',
      { publicKeys: [stacksKeyOf(1), stacksKeyOf(2)], threshold: '2', name: 'a' },
    ],
    ['no name', { publicKeys: [stacksKeyOf(1), stacksKeyOf(2)], threshold: 2 }],
    [
      'a network that is not text',
      { publicKeys: [stacksKeyOf(1), stacksKeyOf(2)], threshold: 2, name: 'a', network: 4 },
    ],
  ])('fails on %s', (_name, request) => {
    expect(createStacksAddAccountApproval(request, stacksContextOf(stacksCase))).toEqual({
      ok: false,
      reason: 'invalid-request',
    });
  });

  test('accepts fifteen keys', () => {
    const publicKeys = [
      stacksKeyOf(stacksAccountSeed),
      ...Array.from({ length: 14 }, (_, index) => stacksKeyOf(index + 1)),
    ];
    const result = createStacksAddAccountApproval(
      { publicKeys, threshold: 15, name: 'a' },
      stacksContextOf(stacksCase)
    );
    expect(result.ok && result.approval.state.status).toEqual('ready');
  });

  test('fails when the account key is not a key', () => {
    const context = { ...stacksContextOf(stacksCase), publicKey: 'zz' };
    expect(createStacksAddAccountApproval(stacksRequestOf(stacksCase), context)).toEqual({
      ok: false,
      reason: 'invalid-account-key',
    });
  });

  test('stores and shows keys in lower case whatever case the app sent', () => {
    const approval = approveStacks({ ...stacksCase, upperCaseKeys: true });
    const publicKeys = stacksKeysOf(stacksCase);
    expect(approval.signers.map(signer => signer.publicKey)).toEqual(publicKeys);
    expect(approval.state).toMatchObject({
      status: 'ready',
      signable: { policy: { publicKeys }, response: { publicKeys } },
    });
  });

  test('does not need a connected app, in add and in verify mode', () => {
    const requester: RequesterTruth = { ...trustedRequester, connection: 'not-connected' };
    expect(approveStacks({ ...stacksCase, requester }).state.status).toEqual('ready');
    expect(approveStacks({ ...stacksCase, requester, canAdd: false }).state.status).toEqual(
      'ready'
    );
  });

  test('fails when the wallet passes more saved policies than the limit', () => {
    const context = stacksContextOf(stacksCase);
    const savedPolicies = Array.from({ length: maxSavedPolicies }, (_, index) => ({
      id: `id-${index}`,
      name: 'a',
    }));
    const atLimit = createStacksAddAccountApproval(stacksRequestOf(stacksCase), {
      ...context,
      savedPolicies,
    });
    expect(atLimit.ok && atLimit.approval.state.status).toEqual('ready');
    expect(
      createStacksAddAccountApproval(stacksRequestOf(stacksCase), {
        ...context,
        savedPolicies: [...savedPolicies, { id: 'one-more', name: 'a' }],
      })
    ).toEqual({ ok: false, reason: 'invalid-saved-policy' });
  });

  test('shows a saved name with hidden characters escaped and cut at the limit', () => {
    const context = stacksContextOf({ ...stacksCase, saved: 'this-other-name' });
    context.savedPolicies.forEach(policy => {
      policy.name = `Old‮${'n'.repeat(maxNameLength)}`;
    });
    const approval = approvalOf(
      createStacksAddAccountApproval(stacksRequestOf(stacksCase), context)
    );
    expect(approval.saved).toEqual({
      name: {
        text: `Old\\u{202e}${'n'.repeat(maxNameLength - 4)}`,
        escaped: true,
        truncated: true,
      },
    });
  });

  test('never stores a name cut in the middle of a character', () => {
    const name = `${'n'.repeat(maxNameLength - 1)}😀 tail`;
    const result = createStacksAddAccountApproval(
      { ...stacksRequestOf(stacksCase), name },
      stacksContextOf(stacksCase)
    );
    const state = result.ok ? result.approval.state : null;
    expect(
      state?.status === 'ready' && state.signable.mode === 'add' && state.signable.name
    ).toEqual('n'.repeat(maxNameLength - 1));
  });

  test('warns about a name with hidden characters and stores it without them', () => {
    const approval = approveStacks({ ...stacksCase, name: hiddenName });
    expect(approval.name).toEqual('Teamvault');
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['hidden-message-characters'],
      signable: { name: 'Teamvault', response: { name: 'Teamvault' } },
    });
  });

  test('names a policy without a name after its address', () => {
    const approval = approveStacks({
      ...stacksCase,
      name: { raw: ' ', stored: null, cleaned: false },
    });
    const { address } = approval;
    expect(approval.name).toEqual(`Vault ${address?.slice(0, 4)}…${address?.slice(-4)}`);
    expect(approval.state).toMatchObject({
      status: 'ready',
      signable: { name: approval.name, response: { name: approval.name } },
    });
  });

  test('allows a saved policy, shows its saved name and warns only when the name changes', () => {
    const renamed = approveStacks({ ...stacksCase, saved: 'this-other-name' });
    expect(renamed.saved).toEqual({
      name: { text: 'Old name', escaped: false, truncated: false },
    });
    expect(renamed.state).toMatchObject({
      status: 'warned',
      reasons: ['vault-name-changes'],
      signable: { mode: 'add', name: 'Treasury vault' },
    });
    const kept = approveStacks({ ...stacksCase, saved: 'this-same-name' });
    expect(kept.saved).toEqual({
      name: { text: 'Treasury vault', escaped: false, truncated: false },
    });
    expect(kept.state.status).toEqual('ready');
    const verified = approveStacks({ ...stacksCase, saved: 'this-other-name', canAdd: false });
    expect(verified.saved).toEqual(renamed.saved);
    expect(verified.state.status).toEqual('ready');
  });

  test('gives the exact state, shown policy and record for any request', () => {
    fc.assert(
      fc.property(stacksTruth, truth => {
        const approval = approveStacks(truth);
        const address = stacksPolicyAddressOf(truth);
        const publicKeys = stacksKeysOf(truth).map(key => key.toLowerCase());
        const threshold = stacksThresholdOf(truth);
        const accountKey = stacksKeyOf(stacksAccountSeed);
        expect(approval.address).toEqual(address);
        expect(approval.kind).toEqual('multisig');
        expect(approval.threshold).toEqual(truth.threshold === 'valid' ? threshold : null);
        expect(approval.signers).toEqual(
          truth.hasInvalidKey
            ? []
            : publicKeys.map(publicKey => ({ publicKey, isAccount: publicKey === accountKey }))
        );
        if (!expectSharedFields(approval, truth, stacksBlocksOf(truth))) return;
        const response = { address, publicKeys, threshold, role: 'signer' };
        expect(approval.state).toMatchObject({
          signable: truth.canAdd
            ? {
                mode: 'add',
                name: approval.name,
                policy: {
                  id: policyIdOf(address, truth.mode),
                  parentAccountId,
                  networkId: truth.mode,
                  chain: 'stacks',
                  address,
                  publicKeys,
                  threshold,
                  role: 'signer',
                },
                response: { ...response, accountId: address, added: true, name: approval.name },
              }
            : { mode: 'verify', response: { ...response, added: false } },
        });
        expect(snapshotOf(approval.state)).not.toContain(truth.canAdd ? '"added":false' : 'policy');
      }),
      { numRuns: 600 }
    );
  });

  test('keeps its answer when the context changes after the call', () => {
    fc.assert(
      fc.property(stacksTruth, truth => {
        const context = stacksContextOf(truth);
        const result = createStacksAddAccountApproval(stacksRequestOf(truth), context);
        const before = snapshotOf(result);
        context.canAddAccounts = !context.canAddAccounts;
        context.parentAccountId = 'changed/0';
        context.savedPolicies.forEach(policy => {
          policy.name = 'changed';
        });
        context.savedPolicies.push({
          id: policyIdOf(stacksPolicyAddressOf(truth), truth.mode),
          name: 'changed',
        });
        context.publicKey = stacksKeyOf(stacksOtherSeed);
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.address = 'changed';
        context.network.id = 'changed';
        expect(snapshotOf(result)).toEqual(before);
      }),
      { numRuns: 100 }
    );
  });

  test('never throws and never gives a blocked approval a record', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          anyInput,
          stacksTruth.chain(truth => withMutatedField(stacksRequestOf(truth)))
        ),
        request => {
          const result = createStacksAddAccountApproval(request, stacksContextOf(stacksCase));
          expect(['approved', 'invalid-request']).toContain(failureOrOpenState(result));
        }
      ),
      { numRuns: 500 }
    );
  });
});

describeApprovalContract({
  name: 'stacks add-account',
  context: stacksContextOf(stacksCase),
  approve(context) {
    return createStacksAddAccountApproval(
      { ...stacksRequestOf(stacksCase), network: 'mainnet' },
      context
    );
  },
  otherAccountContext: stacksContextOf({ ...stacksCase, shownAccount: 'other' }),
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: {
    ...stacksContextOf(stacksCase),
    network: { id: 'testnet', name: 'Testnet', mode: 'mainnet' },
  },
});

const bitcoinAccountSeed = 1;
const bitcoinOtherSeed = 40;

function bitcoinKeyPairOf(seed: number) {
  const { publicKey, privateKey } = makeNativeSegwitAccountKeychain(seed)
    .deriveChild(0)
    .deriveChild(0);
  if (!publicKey || !privateKey) throw new Error('Expected a key pair');
  return { publicKey, privateKey };
}

function bitcoinKeyOf(seed: number) {
  return bitcoinKeyPairOf(seed).publicKey;
}

function byHex(left: Uint8Array, right: Uint8Array) {
  return bytesToHex(left) < bytesToHex(right) ? -1 : 1;
}

type Template =
  | 'sortedmulti'
  | 'multi'
  | 'ranged'
  | 'miniscript'
  | 'bond'
  | 'wpkh'
  | 'broken'
  | 'repeated';
type KeyStyle = 'xpub' | 'raw' | 'testnet-xpub';

interface BitcoinTruth extends SharedTruth {
  seeds: number[];
  hasAccount: boolean;
  threshold: number;
  template: Template;
  keyStyle: KeyStyle;
  network: 'mainnet' | 'testnet';
  walletMode: 'matching' | 'other';
}

const bitcoinTruth: fc.Arbitrary<BitcoinTruth> = fc
  .uniqueArray(fc.integer({ min: 2, max: 30 }), { minLength: 1, maxLength: 4 })
  .chain(seeds =>
    fc.record({
      ...sharedTruth,
      seeds: fc.constant(seeds),
      hasAccount: fc.constantFrom(true, true, true, false),
      threshold: fc.integer({ min: 1, max: seeds.length }),
      template: fc.constantFrom<Template>(
        'sortedmulti',
        'sortedmulti',
        'multi',
        'multi',
        'ranged',
        'miniscript',
        'bond',
        'wpkh',
        'broken',
        'repeated'
      ),
      keyStyle: fc.constantFrom<KeyStyle>('xpub', 'xpub', 'raw', 'testnet-xpub'),
      network: fc.constantFrom<BitcoinTruth['network']>('mainnet', 'mainnet', 'testnet'),
      walletMode: fc.constantFrom<BitcoinTruth['walletMode']>('matching', 'matching', 'other'),
    })
  );

function signerSeedsOf(truth: BitcoinTruth) {
  return truth.hasAccount ? [...truth.seeds, bitcoinAccountSeed] : truth.seeds;
}

function keyExpressionOf(seed: number, style: KeyStyle) {
  if (style === 'raw') return bytesToHex(bitcoinKeyOf(seed));
  const xpub =
    style === 'xpub' ? xpubOf(seed) : encodeExtendedPublicKeyForNetwork(xpubOf(seed), 'testnet');
  return `${xpub}/0/0`;
}

function keyStyleOf(truth: BitcoinTruth): KeyStyle {
  const needsExtendedKeys = truth.template === 'bond' || truth.template === 'ranged';
  return needsExtendedKeys && truth.keyStyle === 'raw' ? 'xpub' : truth.keyStyle;
}

function toRanged(keyExpression: string) {
  return `${keyExpression.slice(0, -1)}*`;
}

function descriptorOf(truth: BitcoinTruth) {
  const expressions = signerSeedsOf(truth).map(seed => keyExpressionOf(seed, keyStyleOf(truth)));
  const [first = ''] = expressions;
  const second = keyExpressionOf(bitcoinOtherSeed, keyStyleOf(truth));
  switch (truth.template) {
    case 'sortedmulti':
    case 'multi':
      return `wsh(${truth.template}(${truth.threshold},${expressions.join(',')}))`;
    case 'ranged':
      return `wsh(sortedmulti(${truth.threshold},${expressions.map(toRanged).join(',')}))`;
    case 'repeated':
      return `wsh(multi(${truth.threshold},${[...expressions, first].join(',')}))`;
    case 'miniscript':
      return `wsh(and_v(v:pk(${first}),pk(${second})))`;
    case 'bond':
      return instantiateBondDescriptor({
        unlockHeight: 1_000,
        hash: 'ab'.repeat(32),
        counterpartyKey: bytesToHex(bitcoinKeyOf(bitcoinOtherSeed)),
        threshold: truth.threshold,
        keyExpressions: expressions,
      });
    case 'wpkh':
      return `wpkh(${first})`;
    default:
      return `wsh(multi(${truth.threshold},${expressions.join(',')}`;
  }
}

function isMultisig(truth: BitcoinTruth) {
  return truth.template === 'sortedmulti' || truth.template === 'multi';
}

function hasKeysOfOtherNetwork(truth: BitcoinTruth) {
  const keyStyle = keyStyleOf(truth);
  if (keyStyle === 'raw') return false;
  return (keyStyle === 'xpub') !== (truth.network === 'mainnet');
}

function isReadable(truth: BitcoinTruth) {
  return isMultisig(truth) && !hasKeysOfOtherNetwork(truth);
}

function scriptKeysOf(truth: BitcoinTruth) {
  const keys = signerSeedsOf(truth).map(bitcoinKeyOf);
  return truth.template === 'sortedmulti' ? [...keys].sort(byHex) : keys;
}

function bitcoinPolicyAddressOf(truth: BitcoinTruth) {
  if (!isReadable(truth)) return null;
  const payment = btc.p2wsh(
    btc.p2ms(truth.threshold, scriptKeysOf(truth)),
    btcNetworks[truth.network]
  );
  return payment.address ?? null;
}

function bitcoinRequestOf(truth: BitcoinTruth) {
  const request: Record<string, unknown> = {
    descriptor: descriptorOf(truth),
    name: truth.name.raw,
  };
  if (truth.networkParam !== 'none')
    request.network = truth.networkParam === 'same' ? truth.network : 'another-network';
  return request;
}

function bitcoinContextOf(truth: BitcoinTruth): BitcoinAddAccountContext {
  const shownSeed = truth.shownAccount === 'own' ? bitcoinAccountSeed : bitcoinOtherSeed;
  return {
    requester: toRequester(truth.requester),
    signingAccount: {
      address: bitcoinAddressOf('wpkh', bitcoinKeyPairOf(shownSeed).privateKey, truth.network),
      index: accountIndex,
      signer: 'software',
    },
    network: {
      id: truth.network,
      name: truth.network,
      mode: walletModeOf(truth.network, truth.walletMode),
    },
    bitcoinNetwork: truth.network,
    accountExtendedKey: xpubOf(bitcoinAccountSeed),
    canAddAccounts: truth.canAdd,
    parentAccountId,
    savedPolicies: savedPoliciesOf(truth, bitcoinPolicyAddressOf(truth), truth.network),
  };
}

function bitcoinBlocksOf(truth: BitcoinTruth) {
  const blocks = sharedBlocks(truth);
  const unreadTemplates: Template[] = ['broken', 'repeated', 'ranged', 'wpkh'];
  const isOtherNetwork = !unreadTemplates.includes(truth.template) && hasKeysOfOtherNetwork(truth);
  if (truth.walletMode === 'other' || isOtherNetwork) blocks.add('network-mismatch');
  if (!isMultisig(truth) && !isOtherNetwork) blocks.add('descriptor-signing-unsupported');
  if (isReadable(truth) && !truth.hasAccount) blocks.add('signer-not-in-vault');
  return inOrder(blocks);
}

const bitcoinCase: BitcoinTruth = {
  name: plainName,
  networkParam: 'none',
  canAdd: true,
  saved: 'none',
  shownAccount: 'own',
  requester: trustedRequester,
  seeds: [2, 3],
  hasAccount: true,
  threshold: 2,
  template: 'sortedmulti',
  keyStyle: 'xpub',
  network: 'mainnet',
  walletMode: 'matching',
};

function approveBitcoin(truth: BitcoinTruth) {
  return approvalOf(
    createBitcoinAddAccountApproval(bitcoinRequestOf(truth), bitcoinContextOf(truth))
  );
}

describe('a bitcoin add-account request', () => {
  test('stores a two-of-three policy and answers with its address', () => {
    const descriptor = descriptorOf(bitcoinCase);
    const address = 'bc1q36wjy5usjzrmyugvlxe6cg6me6x8vv42g7ky9eqz3ys5a7zcel0szzk03n';
    const accountKey = bytesToHex(bitcoinKeyOf(bitcoinAccountSeed));
    expect(approveBitcoin(bitcoinCase)).toMatchObject({
      mode: 'add',
      bitcoinNetwork: 'mainnet',
      address,
      kind: 'multisig',
      threshold: 2,
      signers: scriptKeysOf(bitcoinCase).map(key => ({
        publicKey: bytesToHex(key),
        isAccount: bytesToHex(key) === accountKey,
      })),
      state: {
        status: 'ready',
        signable: {
          mode: 'add',
          name: 'Treasury vault',
          policy: {
            id: `deadbeef/3/${address}/mainnet`,
            parentAccountId,
            networkId: 'mainnet',
            chain: 'bitcoin',
            address,
            descriptor,
            role: 'signer',
          },
          response: {
            address,
            descriptor,
            accountId: address,
            role: 'signer',
            added: true,
            name: 'Treasury vault',
          },
        },
      },
    });
  });

  test.each([
    ['no request', undefined],
    ['a descriptor that is not text', { descriptor: 5, name: 'a' }],
    ['no name', { descriptor: descriptorOf(bitcoinCase) }],
    [
      'a network that is not text',
      { descriptor: descriptorOf(bitcoinCase), name: 'a', network: 1 },
    ],
  ])('fails on %s', (_name, request) => {
    expect(createBitcoinAddAccountApproval(request, bitcoinContextOf(bitcoinCase))).toEqual({
      ok: false,
      reason: 'invalid-request',
    });
  });

  test('fails when the account key is not an account public key', () => {
    const context = { ...bitcoinContextOf(bitcoinCase), accountExtendedKey: 'xpub-nothing' };
    expect(createBitcoinAddAccountApproval(bitcoinRequestOf(bitcoinCase), context)).toEqual({
      ok: false,
      reason: 'invalid-account-key',
    });
  });

  test('does not need a connected app, in add and in verify mode', () => {
    const requester: RequesterTruth = { ...trustedRequester, connection: 'not-connected' };
    expect(approveBitcoin({ ...bitcoinCase, requester }).state.status).toEqual('ready');
    expect(approveBitcoin({ ...bitcoinCase, requester, canAdd: false }).state.status).toEqual(
      'ready'
    );
  });

  test('fails when the wallet passes more saved policies than the limit', () => {
    const context = bitcoinContextOf(bitcoinCase);
    const savedPolicies = Array.from({ length: maxSavedPolicies }, (_, index) => ({
      id: `id-${index}`,
      name: 'a',
    }));
    const atLimit = createBitcoinAddAccountApproval(bitcoinRequestOf(bitcoinCase), {
      ...context,
      savedPolicies,
    });
    expect(atLimit.ok && atLimit.approval.state.status).toEqual('ready');
    expect(
      createBitcoinAddAccountApproval(bitcoinRequestOf(bitcoinCase), {
        ...context,
        savedPolicies: [...savedPolicies, { id: 'one-more', name: 'a' }],
      })
    ).toEqual({ ok: false, reason: 'invalid-saved-policy' });
  });

  test.each<[Template, number, string]>([
    ['multi', maxMultisigKeys, 'ready'],
    ['sortedmulti', maxMultisigKeys, 'ready'],
    ['multi', maxMultisigKeys + 1, 'blocked'],
    ['sortedmulti', maxMultisigKeys + 1, 'blocked'],
  ])('reads a %s of %i keys as %s', (template, keyCount, status) => {
    const seeds = Array.from({ length: keyCount }, (_, index) => index + 1);
    const keys = seeds.map(seed => bytesToHex(bitcoinKeyOf(seed)));
    const approval = approvalOf(
      createBitcoinAddAccountApproval(
        { descriptor: `wsh(${template}(2,${keys.join(',')}))`, name: 'a' },
        bitcoinContextOf(bitcoinCase)
      )
    );
    expect(approval.state.status).toEqual(status);
    expect(approval.signers).toHaveLength(status === 'ready' ? keyCount : 0);
    expect(approval.state.status === 'blocked' ? approval.state.reasons : []).toEqual(
      status === 'ready' ? [] : ['descriptor-signing-unsupported']
    );
  });

  test.each<[Template, string]>([
    ['sortedmulti', 'zxesy4l3'],
    ['multi', 'dzn6pzku'],
  ])('takes a %s descriptor with its checksum and refuses any other tail', (template, checksum) => {
    const truth = { ...bitcoinCase, template };
    const body = descriptorOf(truth);
    const context = bitcoinContextOf(truth);
    const good = createBitcoinAddAccountApproval(
      { descriptor: `${body}#${checksum}`, name: 'a' },
      context
    );
    expect(good.ok && good.approval.state).toMatchObject({
      status: 'ready',
      signable: { policy: { descriptor: `${body}#${checksum}` } },
    });
    const tails = ['', 'zzzzzzzz', `${checksum}x`, `${checksum}#${checksum}`, `) ${body}`];
    tails.forEach(tail => {
      const result = createBitcoinAddAccountApproval(
        { descriptor: `${body}#${tail}`, name: 'a' },
        context
      );
      expect(result.ok && result.approval.state).toEqual({
        status: 'blocked',
        reasons: ['descriptor-signing-unsupported'],
      });
    });
  });

  test.each([
    ['the address index', '/0/*'],
    ['the change index', '/*/0'],
    ['both indexes', '/*/*'],
    ['a hardened index', "/0/*'"],
  ])('refuses a descriptor with a wildcard at %s', (_name, path) => {
    const descriptor = descriptorOf(bitcoinCase).replaceAll('/0/0', path);
    const approval = approvalOf(
      createBitcoinAddAccountApproval({ descriptor, name: 'a' }, bitcoinContextOf(bitcoinCase))
    );
    expect(approval.address).toEqual(null);
    expect(approval.signers).toEqual([]);
    expect(approval.state).toEqual({
      status: 'blocked',
      reasons: ['descriptor-signing-unsupported'],
    });
  });

  test('refuses a descriptor over the length limit', () => {
    const descriptor = `${descriptorOf(bitcoinCase)}${' '.repeat(8_000)}`;
    const result = createBitcoinAddAccountApproval(
      { descriptor, name: 'a' },
      bitcoinContextOf(bitcoinCase)
    );
    expect(result.ok && result.approval.state).toEqual({
      status: 'blocked',
      reasons: ['descriptor-signing-unsupported'],
    });
  });

  test('warns about a name with hidden characters and stores it without them', () => {
    const approval = approveBitcoin({ ...bitcoinCase, name: hiddenName });
    expect(approval.name).toEqual('Teamvault');
    expect(approval.state).toMatchObject({
      status: 'warned',
      reasons: ['hidden-message-characters'],
      signable: { name: 'Teamvault', response: { name: 'Teamvault' } },
    });
  });

  test('names a policy without a name after its address', () => {
    const approval = approveBitcoin({
      ...bitcoinCase,
      name: { raw: ' ', stored: null, cleaned: false },
    });
    const { address } = approval;
    expect(approval.name).toEqual(`Vault ${address?.slice(0, 4)}…${address?.slice(-4)}`);
    expect(approval.state).toMatchObject({
      status: 'ready',
      signable: { name: approval.name, response: { name: approval.name } },
    });
  });

  test('allows a saved policy, shows its saved name and warns only when the name changes', () => {
    const renamed = approveBitcoin({ ...bitcoinCase, saved: 'this-other-name' });
    expect(renamed.saved).toEqual({
      name: { text: 'Old name', escaped: false, truncated: false },
    });
    expect(renamed.state).toMatchObject({
      status: 'warned',
      reasons: ['vault-name-changes'],
      signable: { mode: 'add', name: 'Treasury vault' },
    });
    const kept = approveBitcoin({ ...bitcoinCase, saved: 'this-same-name' });
    expect(kept.saved).toEqual({
      name: { text: 'Treasury vault', escaped: false, truncated: false },
    });
    expect(kept.state.status).toEqual('ready');
    const verified = approveBitcoin({ ...bitcoinCase, saved: 'this-other-name', canAdd: false });
    expect(verified.saved).toEqual(renamed.saved);
    expect(verified.state.status).toEqual('ready');
  });

  test('gives the exact state, shown policy and record for any request', () => {
    fc.assert(
      fc.property(bitcoinTruth, truth => {
        const approval = approveBitcoin(truth);
        const address = bitcoinPolicyAddressOf(truth);
        const descriptor = descriptorOf(truth);
        const accountKey = bytesToHex(bitcoinKeyOf(bitcoinAccountSeed));
        expect(approval.address).toEqual(address);
        expect(approval.bitcoinNetwork).toEqual(truth.network);
        expect(approval.threshold).toEqual(address === null ? null : truth.threshold);
        expect(approval.signers).toEqual(
          address === null
            ? []
            : scriptKeysOf(truth).map(key => ({
                publicKey: bytesToHex(key),
                isAccount: bytesToHex(key) === accountKey,
              }))
        );
        if (!expectSharedFields(approval, truth, bitcoinBlocksOf(truth))) return;
        const response = { address, descriptor, role: 'signer' };
        expect(approval.state).toMatchObject({
          signable: truth.canAdd
            ? {
                mode: 'add',
                name: approval.name,
                policy: {
                  id: policyIdOf(address, truth.network),
                  parentAccountId,
                  networkId: truth.network,
                  chain: 'bitcoin',
                  address,
                  descriptor,
                  role: 'signer',
                },
                response: { ...response, accountId: address, added: true, name: approval.name },
              }
            : { mode: 'verify', response: { ...response, added: false } },
        });
        expect(snapshotOf(approval.state)).not.toContain(truth.canAdd ? '"added":false' : 'policy');
      }),
      { numRuns: 300 }
    );
  });

  test('keeps its answer when the context changes after the call', () => {
    fc.assert(
      fc.property(bitcoinTruth, truth => {
        const context = bitcoinContextOf(truth);
        const result = createBitcoinAddAccountApproval(bitcoinRequestOf(truth), context);
        const before = snapshotOf(result);
        context.canAddAccounts = !context.canAddAccounts;
        context.parentAccountId = 'changed/0';
        context.savedPolicies.forEach(policy => {
          policy.name = 'changed';
        });
        context.savedPolicies.push({
          id: policyIdOf(bitcoinPolicyAddressOf(truth), truth.network),
          name: 'changed',
        });
        context.accountExtendedKey = xpubOf(bitcoinOtherSeed);
        context.bitcoinNetwork = 'regtest';
        context.requester = { source: 'external', origin: badOrigin, connection: 'not-connected' };
        context.signingAccount.address = 'changed';
        context.network.id = 'changed';
        expect(snapshotOf(result)).toEqual(before);
      }),
      { numRuns: 60 }
    );
  });

  test('never throws and never gives a blocked approval a record', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          anyInput,
          fc.string({ maxLength: 200 }).map(descriptor => ({ descriptor, name: 'a' })),
          bitcoinTruth.chain(truth => withMutatedField(bitcoinRequestOf(truth)))
        ),
        request => {
          const result = createBitcoinAddAccountApproval(request, bitcoinContextOf(bitcoinCase));
          expect(['approved', 'invalid-request']).toContain(failureOrOpenState(result));
        }
      ),
      { numRuns: 300 }
    );
  });
});

describeApprovalContract({
  name: 'bitcoin add-account',
  context: bitcoinContextOf(bitcoinCase),
  approve(context) {
    return createBitcoinAddAccountApproval(
      { ...bitcoinRequestOf(bitcoinCase), network: 'mainnet' },
      context
    );
  },
  otherAccountContext: bitcoinContextOf({ ...bitcoinCase, shownAccount: 'other' }),
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: {
    ...bitcoinContextOf(bitcoinCase),
    network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  },
});
