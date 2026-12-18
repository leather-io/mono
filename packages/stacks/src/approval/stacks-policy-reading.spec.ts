import {
  AddressHashMode,
  AddressVersion,
  addressFromPublicKeys,
  addressToString,
  compressPublicKey,
  createStacksPublicKey,
  privateKeyToPublic,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import type { NetworkModes } from '@leather.io/models';

import { readStacksPolicyForApproval } from './stacks-policy-reading';

const knownKeyA = '031b84c5567b126440995d3ed5aaba0565d71e1834604819ff9c17f5e9d5dd078f';
const knownKeyB = '024d4b6cd1361032ca9bd2aeb9d900aa4d45d9ead80ac9423374c451a7254d0766';
const offCurveKey = `02${'ff'.repeat(32)}`;
const privateKeyHexLength = 64;

function publicKeyOf(seed: number) {
  const privateKey = `${seed.toString(16).padStart(privateKeyHexLength, '0')}01`;
  return compressPublicKey(privateKeyToPublic(privateKey));
}

function uncompressedKeyOf(seed: number) {
  const key = privateKeyToPublic(seed.toString(16).padStart(privateKeyHexLength, '0'));
  if (typeof key !== 'string') throw new Error('Expected a hex key');
  return key;
}

type BadKey = 'none' | 'off-curve' | 'uncompressed' | 'prefixed' | 'short' | 'text';
type ThresholdTruth = 'valid' | 'zero' | 'above' | 'fraction' | 'negative';

interface PolicyTruth {
  seeds: number[];
  accountAt: number | null;
  repeatFirstKey: boolean;
  upperCaseKeys: boolean;
  badKey: BadKey;
  threshold: ThresholdTruth;
  validThreshold: number;
  mode: NetworkModes;
}

const accountSeed = 1000;

const policyTruth: fc.Arbitrary<PolicyTruth> = fc
  .uniqueArray(fc.integer({ min: 1, max: 500 }), { minLength: 2, maxLength: 6 })
  .chain(seeds =>
    fc.record({
      seeds: fc.constant(seeds),
      accountAt: fc.option(fc.nat({ max: seeds.length - 1 }), { nil: null }),
      repeatFirstKey: fc.constantFrom(false, false, true),
      upperCaseKeys: fc.boolean(),
      badKey: fc.constantFrom<BadKey>(
        'none',
        'none',
        'none',
        'off-curve',
        'uncompressed',
        'prefixed',
        'short',
        'text'
      ),
      threshold: fc.constantFrom<ThresholdTruth>(
        'valid',
        'valid',
        'valid',
        'zero',
        'above',
        'fraction',
        'negative'
      ),
      validThreshold: fc.integer({ min: 1, max: seeds.length }),
      mode: fc.constantFrom<NetworkModes>('mainnet', 'testnet'),
    })
  );

function badKeyOf(kind: Exclude<BadKey, 'none'>) {
  const badKeys: Record<Exclude<BadKey, 'none'>, string> = {
    'off-curve': offCurveKey,
    uncompressed: uncompressedKeyOf(700),
    prefixed: `0x${publicKeyOf(701)}`,
    short: publicKeyOf(702).slice(2),
    text: 'not a key <script>',
  };
  return badKeys[kind];
}

function goodKeysOf(truth: PolicyTruth) {
  const keys = truth.seeds.map((seed, index) =>
    publicKeyOf(index === truth.accountAt ? accountSeed : seed)
  );
  const withRepeat = truth.repeatFirstKey ? [...keys, keys[0] ?? ''] : keys;
  return truth.upperCaseKeys ? withRepeat.map(key => key.toUpperCase()) : withRepeat;
}

function keysOf(truth: PolicyTruth) {
  const keys = goodKeysOf(truth);
  return truth.badKey === 'none' ? keys : [...keys, badKeyOf(truth.badKey)];
}

function thresholdOf(truth: PolicyTruth) {
  const count = keysOf(truth).length;
  const thresholds: Record<ThresholdTruth, number> = {
    valid: truth.validThreshold,
    zero: 0,
    above: count + 1,
    fraction: 1.5,
    negative: -1,
  };
  return thresholds[truth.threshold];
}

function libraryAddress(keys: string[], threshold: number, mode: NetworkModes) {
  return addressToString(
    addressFromPublicKeys(
      mode === 'mainnet' ? AddressVersion.MainnetMultiSig : AddressVersion.TestnetMultiSig,
      AddressHashMode.P2SHNonSequential,
      threshold,
      keys.map(createStacksPublicKey)
    )
  );
}

function readTruth(truth: PolicyTruth) {
  return readStacksPolicyForApproval({
    publicKeys: keysOf(truth),
    threshold: thresholdOf(truth),
    mode: truth.mode,
    accountPublicKey: publicKeyOf(accountSeed),
  });
}

describe(readStacksPolicyForApproval.name, () => {
  test('derives the known address of a two-of-two policy on each network', () => {
    const args = { publicKeys: [knownKeyA, knownKeyB], threshold: 2, accountPublicKey: knownKeyB };
    expect(readStacksPolicyForApproval({ ...args, mode: 'testnet' })).toEqual({
      address: 'SN3CFXKD81GREH6MYFW4P9VKSSR2N525W3K30KYER',
      signers: [
        { publicKey: knownKeyA, isAccount: false },
        { publicKey: knownKeyB, isAccount: true },
      ],
      isAccountSigner: true,
      problems: [],
    });
    expect(readStacksPolicyForApproval({ ...args, mode: 'mainnet' }).address).toEqual(
      'SM3CFXKD81GREH6MYFW4P9VKSSR2N525W3KDRH3P1'
    );
  });

  test('gives another address when the key order changes', () => {
    const swapped = readStacksPolicyForApproval({
      publicKeys: [knownKeyB, knownKeyA],
      threshold: 2,
      accountPublicKey: knownKeyB,
      mode: 'mainnet',
    });
    expect(swapped.address).not.toEqual('SM3CFXKD81GREH6MYFW4P9VKSSR2N525W3KDRH3P1');
    expect(swapped.address).toEqual(libraryAddress([knownKeyB, knownKeyA], 2, 'mainnet'));
  });

  test('reads any policy exactly', () => {
    fc.assert(
      fc.property(policyTruth, truth => {
        const reading = readTruth(truth);
        const keys = keysOf(truth);
        const hasBadKey = truth.badKey !== 'none';
        const isThresholdValid = truth.threshold === 'valid';
        const problems = [
          ...(hasBadKey ? ['invalid-key'] : []),
          ...(truth.repeatFirstKey ? ['repeated-key'] : []),
          ...(isThresholdValid ? [] : ['threshold-out-of-range']),
        ];
        const accountKey = publicKeyOf(accountSeed);
        expect(reading.problems).toEqual(problems);
        expect(reading.isAccountSigner).toEqual(truth.accountAt !== null);
        expect(reading.address).toEqual(
          hasBadKey || !isThresholdValid
            ? null
            : libraryAddress(keys, truth.validThreshold, truth.mode)
        );
        expect(reading.signers).toEqual(
          hasBadKey
            ? []
            : keys.map(key => ({
                publicKey: key.toLowerCase(),
                isAccount: key.toLowerCase() === accountKey,
              }))
        );
      }),
      { numRuns: 500 }
    );
  });

  test('never throws on any keys and threshold', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ unit: 'binary', maxLength: 140 }), { maxLength: 20 }),
        fc.oneof(fc.double(), fc.integer()),
        fc.string(),
        (publicKeys, threshold, accountPublicKey) => {
          const reading = readStacksPolicyForApproval({
            publicKeys,
            threshold,
            mode: 'mainnet',
            accountPublicKey,
          });
          expect(reading.address === null || reading.problems.length <= 1).toEqual(true);
        }
      ),
      { numRuns: 500 }
    );
  });
});
