import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { createBase58check } from '@scure/base';
import { HDKey } from '@scure/bip32';
import * as btc from '@scure/btc-signer';
import { concatBytes, signECDSA } from '@scure/btc-signer/utils';
import { Psbt } from 'bitcoinjs-lib';
import { describe, expect, test } from 'vitest';

import { fingerprintAsNumberToHex } from '@leather.io/crypto';

import { instantiateBondDescriptor } from '../descriptors/bond-template';
import { compileWshDescriptor, getWshDescriptorAddress } from '../descriptors/wsh-descriptor';
import {
  makeNativeSegwitAddressPubkeyHex as keyHex,
  makeNativeSegwitAccountKeychain,
  makeNativeSegwitAddressPubkey,
  makeNativeSegwitAccountXpub as xpubOf,
} from '../mocks/key-mocks';
import { isAccountExtendedKey, readPsbtPolicyForApproval } from './psbt-approval-policy';
import type { ReadPsbtPolicyForApprovalArgs } from './psbt-approval-policy.types';
import { readPsbtForApproval } from './psbt-approval-reading';

const base58check = createBase58check(sha256);
const accountPath = "m/84'/0'/0'";
const accountSeed = 1;
const secondSeed = 2;
const thirdSeed = 3;
const descriptorLimit = 8_000;

function privateKeyOf(seed: number) {
  const { privateKey } = makeNativeSegwitAccountKeychain(seed).deriveChild(0).deriveChild(0);
  if (!privateKey) throw new Error('expected a private key');
  return privateKey;
}

function elapsedMs(run: () => unknown) {
  const start = performance.now();
  run();
  return performance.now() - start;
}

const accountKey = makeNativeSegwitAddressPubkey(accountSeed);
const otherScript = btc.p2wpkh(makeNativeSegwitAddressPubkey(8)).script;
const twoOfThree = `wsh(sortedmulti(2,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/0/0,${xpubOf(thirdSeed)}/0/0))`;

function stakerExpressions(seeds: number[]) {
  return seeds.map(seed => `${xpubOf(seed)}/0/0`);
}

function bondOf(seeds: number[], threshold: number) {
  return instantiateBondDescriptor({
    unlockHeight: 900_000,
    hash: 'ab'.repeat(32),
    counterpartyKey: keyHex(9),
    threshold,
    keyExpressions: stakerExpressions(seeds),
  });
}

function wideDescriptor(originDepth: number) {
  const keys = Array.from(
    { length: 20 },
    (_, index) => `[aabbccdd${"/1'".repeat(originDepth)}]${xpubOf(index + 1)}/0/0`
  );
  return `wsh(sortedmulti(11,${keys.join(',')}))`;
}

function savedPolicyOf(descriptor: string) {
  return { address: getWshDescriptorAddress(descriptor, 'mainnet'), descriptor };
}

type InputUpdate = Parameters<btc.Transaction['addInput']>[0];

function makeTransaction(inputs: InputUpdate[], lockTime = 0) {
  const transaction = new btc.Transaction({
    allowUnknownInputs: true,
    allowUnknownOutputs: true,
    disableScriptCheck: true,
    lockTime,
  });
  inputs.forEach(input => transaction.addInput(input));
  transaction.addOutput({ script: otherScript, amount: 1_000n });
  return transaction;
}

function policyInput(descriptor: string, salt = 0, extra: InputUpdate = {}): InputUpdate {
  const { scriptPubKey, witnessScript } = compileWshDescriptor(descriptor);
  return {
    txid: salt.toString(16).padStart(64, '0'),
    index: 0,
    witnessUtxo: { script: scriptPubKey, amount: 50_000n },
    witnessScript,
    ...extra,
  };
}

function sign(
  transaction: btc.Transaction,
  seed: number,
  index = 0,
  sighashType: number = btc.SigHash.ALL
) {
  const { witnessScript, witnessUtxo } = transaction.getInput(index);
  if (!witnessScript || !witnessUtxo) throw new Error('expected a witness script input');
  const hash = transaction.preimageWitnessV0(index, witnessScript, sighashType, witnessUtxo.amount);
  const signature = concatBytes(signECDSA(hash, privateKeyOf(seed)), new Uint8Array([sighashType]));
  transaction.updateInput(
    index,
    { partialSig: [[makeNativeSegwitAddressPubkey(seed), signature]] },
    true
  );
  return transaction;
}

function readPolicy(
  psbt: Uint8Array,
  descriptor: string,
  overrides: Partial<ReadPsbtPolicyForApprovalArgs> = {}
) {
  const read = readPsbtForApproval({
    psbt,
    network: 'mainnet',
    accountKeys: { nativeSegwit: accountKey, taproot: null },
  });
  if (!read.ok) throw new Error(`expected a reading, got ${read.reason}`);
  return readPsbtPolicyForApproval({
    psbt,
    reading: read.reading,
    descriptor,
    network: 'mainnet',
    accountExtendedKey: xpubOf(accountSeed),
    savedPolicies: [],
    ...overrides,
  });
}

function policyOf(psbt: Uint8Array, descriptor: string, overrides = {}) {
  const result = readPolicy(psbt, descriptor, overrides);
  if (result.status !== 'read') throw new Error(`expected a policy, got ${result.reason}`);
  return result.policy;
}

const unsigned = makeTransaction([policyInput(twoOfThree)]).toPSBT();

describe('the account extended key', () => {
  test('belongs to the account when its first address key is the account key', () => {
    expect(isAccountExtendedKey(xpubOf(accountSeed), accountKey)).toEqual(true);
    expect(isAccountExtendedKey(xpubOf(secondSeed), accountKey)).toEqual(false);
    expect(isAccountExtendedKey(xpubOf(accountSeed), null)).toEqual(false);
  });

  test('must be a public key at account depth', () => {
    const keychain = makeNativeSegwitAccountKeychain(accountSeed);
    const addressLevel = keychain.deriveChild(0).publicExtendedKey;
    expect(isAccountExtendedKey(keychain.privateExtendedKey, accountKey)).toEqual(false);
    expect(isAccountExtendedKey(addressLevel, accountKey)).toEqual(false);
    expect(isAccountExtendedKey('not a key', accountKey)).toEqual(false);
    expect(readPolicy(unsigned, twoOfThree, { accountExtendedKey: addressLevel })).toEqual({
      status: 'failed',
      reason: 'invalid-account-key',
    });
  });
});

describe('reading a descriptor', () => {
  const refusal = { status: 'refused', reason: 'descriptor-signing-unsupported' };

  test('reads the policy, its keys and the account key', () => {
    const policy = policyOf(unsigned, twoOfThree);
    const { scriptPubKey, witnessScript } = compileWshDescriptor(twoOfThree);
    expect(policy).toMatchObject({
      address: getWshDescriptorAddress(twoOfThree, 'mainnet'),
      scriptHex: bytesToHex(scriptPubKey),
      witnessScriptHex: bytesToHex(witnessScript),
      script: { kind: 'multisig', threshold: 2, keyCount: 3 },
      trust: { status: 'unverified' },
      keys: [accountSeed, secondSeed, thirdSeed].map(seed => ({
        publicKey: keyHex(seed),
        role: 'signer',
      })),
      accountKey: { publicKey: bytesToHex(accountKey), changeIndex: 0, addressIndex: 0 },
    });
    expect(policy.inputs).toEqual([
      {
        index: 0,
        hasOtherWitnessScript: false,
        validSigners: [],
        otherSighashTypes: [],
        hasAccountSignature: false,
        hasSignatureOutsidePolicy: false,
        canFinalizeNow: false,
        canFinalizeWithAccount: false,
      },
    ]);
  });

  test('reads a twenty key policy just under the length limit and refuses one over it', () => {
    const under = wideDescriptor(91);
    const over = wideDescriptor(92);
    expect(under.length).toBeLessThanOrEqual(descriptorLimit);
    expect(over.length).toBeGreaterThan(descriptorLimit);
    const psbt = makeTransaction([policyInput(under)]).toPSBT();
    expect(policyOf(psbt, under).script).toEqual({ kind: 'multisig', threshold: 11, keyCount: 20 });
    expect(compileWshDescriptor(over).keys).toHaveLength(20);
    expect(readPolicy(unsigned, over)).toEqual(refusal);
  });

  test('refuses taproot, single key and uncompilable descriptors', () => {
    expect(readPolicy(unsigned, `tr(${xpubOf(accountSeed)}/0/0)`)).toEqual(refusal);
    expect(readPolicy(unsigned, `wsh(pkh(${xpubOf(accountSeed)}/0/0))`)).toEqual(refusal);
    expect(readPolicy(unsigned, 'wsh(multi(2,a,b))')).toEqual(refusal);
  });

  test('refuses a key path longer than two parts without deriving it', () => {
    const short = `wsh(sortedmulti(1,${xpubOf(accountSeed)}/0/0/0,${xpubOf(secondSeed)}/0/0/0))`;
    const long = `wsh(sortedmulti(1,${xpubOf(accountSeed)}${'/1'.repeat(3_900)}))`;
    expect(long.length).toBeLessThanOrEqual(descriptorLimit);
    expect(readPolicy(unsigned, short)).toEqual(refusal);
    const elapsed = elapsedMs(() => expect(readPolicy(unsigned, long)).toEqual(refusal));
    expect(elapsed).toBeLessThan(200);
  });

  test('refuses keys of another network and a policy without the account', () => {
    const withoutAccount = `wsh(multi(1,${xpubOf(secondSeed)}/0/0,${xpubOf(thirdSeed)}/0/0))`;
    expect(readPolicy(unsigned, twoOfThree, { network: 'testnet' })).toEqual({
      status: 'refused',
      reason: 'network-mismatch',
    });
    expect(readPolicy(unsigned, withoutAccount)).toEqual({
      status: 'refused',
      reason: 'signer-not-in-vault',
    });
  });

  test('matches inputs by the proven script and flags another witness script', () => {
    const other = `wsh(multi(1,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/0/0))`;
    const psbt = makeTransaction([
      policyInput(other, 1),
      policyInput(twoOfThree, 2, { witnessScript: compileWshDescriptor(other).witnessScript }),
      policyInput(twoOfThree, 3, { witnessScript: undefined }),
    ]).toPSBT();
    const policy = policyOf(psbt, twoOfThree);
    expect(policy.inputs.map(input => [input.index, input.hasOtherWitnessScript])).toEqual([
      [1, true],
      [2, false],
    ]);
  });
});

describe('trust', () => {
  const saved = savedPolicyOf(twoOfThree);
  const stakers = [accountSeed, secondSeed, thirdSeed];
  const bond = bondOf(stakers, 2);

  function bondTrust(descriptor: string, savedDescriptor = twoOfThree) {
    const psbt = makeTransaction([policyInput(descriptor)]).toPSBT();
    return policyOf(psbt, descriptor, { savedPolicies: [savedPolicyOf(savedDescriptor)] }).trust;
  }

  test('trusts a saved policy by its script', () => {
    const rewritten = `wsh(sortedmulti(2,${xpubOf(thirdSeed)}/0/0,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/0/0))`;
    const policy = policyOf(unsigned, rewritten, { savedPolicies: [saved] });
    expect(policy.trust).toEqual({ status: 'saved' });
  });

  test('trusts a bond rebuilt from the keys of a saved policy', () => {
    const psbt = makeTransaction([policyInput(bond)]).toPSBT();
    const policy = policyOf(psbt, bond, { savedPolicies: [saved] });
    expect(policy.script).toEqual({
      kind: 'bond',
      threshold: 2,
      keyCount: 3,
      unlockHeight: 900_000,
      hash: 'ab'.repeat(32),
      counterpartyKey: keyHex(9),
    });
    expect(policy.keys.map(key => key.role)).toEqual([
      'counterparty',
      'signer',
      'signer',
      'signer',
    ]);
    expect(policy.trust).toEqual({ status: 'bond-of-saved', savedPolicyAddress: saved.address });
    expect(policy.address).not.toEqual(saved.address);
  });

  test('does not trust a bond with another threshold or key set', () => {
    expect(bondTrust(bondOf(stakers, 1))).toEqual({ status: 'unverified' });
    expect(bondTrust(bondOf([accountSeed, secondSeed, 4], 2))).toEqual({ status: 'unverified' });
    expect(bondTrust(bondOf([accountSeed, secondSeed], 2))).toEqual({ status: 'unverified' });
  });

  test('does not trust a bond of a saved policy that is not a plain multisig', () => {
    const [first, second] = stakerExpressions([accountSeed, secondSeed]);
    const timedPolicy = `wsh(and_v(v:older(1),multi(2,${first},${second})))`;
    expect(bondTrust(bondOf([accountSeed, secondSeed], 1), timedPolicy)).toEqual({
      status: 'unverified',
    });
    expect(bondTrust(bondOf([accountSeed, secondSeed], 2), timedPolicy)).toEqual({
      status: 'unverified',
    });
  });

  test('fails on saved policies the wallet cannot trust', () => {
    const failure = { status: 'failed', reason: 'invalid-saved-policy' };
    const wrongAddress = { ...saved, address: getWshDescriptorAddress(twoOfThree, 'testnet') };
    const tooLong = savedPolicyOf(wideDescriptor(92));
    const justEnough = Array.from({ length: 20 }, () => saved);
    expect(readPolicy(unsigned, twoOfThree, { savedPolicies: [wrongAddress] })).toEqual(failure);
    expect(readPolicy(unsigned, twoOfThree, { savedPolicies: [tooLong] })).toEqual(failure);
    expect(readPolicy(unsigned, twoOfThree, { savedPolicies: justEnough }).status).toEqual('read');
    expect(readPolicy(unsigned, twoOfThree, { savedPolicies: [...justEnough, saved] })).toEqual(
      failure
    );
  });

  test('reads the request descriptor before the saved policies', () => {
    const unreadable = { address: saved.address, descriptor: 'wsh(pk(x))' };
    expect(readPolicy(unsigned, 'wsh(pk(x))', { savedPolicies: [unreadable] })).toEqual({
      status: 'refused',
      reason: 'descriptor-signing-unsupported',
    });
  });

  test('checks a bond against twenty wide saved policies in bounded time', () => {
    const savedPolicies = Array.from({ length: 20 }, (_, policyNumber) => {
      const keys = Array.from(
        { length: 20 },
        (_key, index) => `[aabbccdd/48'/0'/0'/2']${xpubOf(30 + index)}/0/${policyNumber}`
      );
      return savedPolicyOf(`wsh(sortedmulti(10,${keys.join(',')}))`);
    });
    const psbt = makeTransaction([policyInput(bond)]).toPSBT();
    const elapsed = elapsedMs(() =>
      expect(policyOf(psbt, bond, { savedPolicies }).trust).toEqual({ status: 'unverified' })
    );
    expect(elapsed).toBeLessThan(2_000);
  });
});

describe('signatures', () => {
  test('counts valid signatures of policy keys and predicts finalization', () => {
    const transaction = sign(makeTransaction([policyInput(twoOfThree)]), secondSeed);
    expect(policyOf(transaction.toPSBT(), twoOfThree).inputs[0]).toMatchObject({
      validSigners: [keyHex(secondSeed)],
      hasAccountSignature: false,
      hasSignatureOutsidePolicy: false,
      canFinalizeNow: false,
      canFinalizeWithAccount: true,
    });
    sign(transaction, accountSeed);
    expect(policyOf(transaction.toPSBT(), twoOfThree).inputs[0]).toMatchObject({
      hasAccountSignature: true,
      canFinalizeNow: true,
      canFinalizeWithAccount: true,
    });
  });

  test('checks each signature against the amount of its own input', () => {
    const transaction = makeTransaction([policyInput(twoOfThree, 1), policyInput(twoOfThree, 2)]);
    sign(transaction, secondSeed, 0);
    const [entry] = transaction.getInput(0).partialSig ?? [];
    if (!entry) throw new Error('expected a signature');
    transaction.updateInput(1, { partialSig: [entry] }, true);
    const policy = policyOf(transaction.toPSBT(), twoOfThree);
    expect(policy.inputs.map(input => input.hasSignatureOutsidePolicy)).toEqual([false, true]);
  });

  test.each([0x02, 0x03, 0x81, 0x82, 0x83])(
    'verifies a signature with sighash %d but does not count it',
    sighashType => {
      const transaction = makeTransaction([policyInput(twoOfThree, 1), policyInput(twoOfThree, 2)]);
      sign(transaction, secondSeed, 0, sighashType);
      sign(transaction, thirdSeed, 1, sighashType);
      sign(transaction, secondSeed, 1);
      const policy = policyOf(transaction.toPSBT(), twoOfThree);
      expect(policy.inputs).toMatchObject([
        { validSigners: [], otherSighashTypes: [sighashType], hasSignatureOutsidePolicy: false },
        {
          validSigners: [keyHex(secondSeed)],
          otherSighashTypes: [sighashType],
          hasSignatureOutsidePolicy: false,
          canFinalizeNow: false,
          canFinalizeWithAccount: false,
        },
      ]);
    }
  );

  test('signs again over an own signature that does not commit to everything', () => {
    const transaction = makeTransaction([policyInput(twoOfThree)]);
    sign(transaction, accountSeed, 0, btc.SigHash.SINGLE);
    expect(policyOf(transaction.toPSBT(), twoOfThree).inputs[0]).toMatchObject({
      hasAccountSignature: false,
      otherSighashTypes: [btc.SigHash.SINGLE],
    });
  });

  test('never finalizes a finalized input', () => {
    const finalized = sign(sign(makeTransaction([policyInput(twoOfThree)]), secondSeed), thirdSeed);
    finalized.finalizeIdx(0);
    expect(policyOf(finalized.toPSBT(), twoOfThree).inputs[0]).toMatchObject({
      canFinalizeNow: false,
      canFinalizeWithAccount: false,
    });
  });

  test('does not predict when there are too many ways to pick the signatures', () => {
    const seeds = Array.from({ length: 19 }, (_, index) => index + 2);
    const wide = `wsh(sortedmulti(10,${stakerExpressions([accountSeed, ...seeds]).join(',')}))`;
    const transaction = makeTransaction([policyInput(wide, 1), policyInput(wide, 2)]);
    seeds.slice(0, 9).forEach(seed => sign(transaction, seed, 0));
    seeds.slice(0, 14).forEach(seed => sign(transaction, seed, 1));
    const predictions = policyOf(transaction.toPSBT(), wide).inputs.map(input => [
      input.canFinalizeNow,
      input.canFinalizeWithAccount,
    ]);
    expect(predictions).toEqual([
      [false, true],
      [null, null],
    ]);
  });

  test('never runs the satisfier on free miniscript', () => {
    const others = Array.from({ length: 21 }, (_, index) => `s:pk(${keyHex(20 + index)})`);
    const wide = `wsh(thresh(2,pk(${xpubOf(accountSeed)}/0/0),${others.join(',')}))`;
    const transaction = sign(makeTransaction([policyInput(wide)]), 20);
    const psbt = transaction.toPSBT();
    const elapsed = elapsedMs(() =>
      expect(policyOf(psbt, wide)).toMatchObject({
        script: { kind: 'miniscript' },
        inputs: [
          { validSigners: [keyHex(20)], canFinalizeNow: null, canFinalizeWithAccount: null },
        ],
      })
    );
    expect(elapsed).toBeLessThan(500);
  });
});

describe('a bond', () => {
  const stakers = [accountSeed, 2, 3, 4, 5, 6, 7];
  const bond = bondOf(stakers, 1);
  const unlocked = 900_000;
  const bondSequence = 0xfffffffe;

  function bondInput(salt: number, extra: InputUpdate = {}) {
    return policyInput(bond, salt, { sequence: bondSequence, ...extra });
  }

  function junkPreimages(count: number, isMatching: boolean) {
    return Array.from({ length: count }, (_, index): [Uint8Array, Uint8Array] => {
      const preimage = new Uint8Array(32).fill(index % 256);
      preimage[0] = index >> 8;
      return [sha256(preimage), isMatching ? preimage : new Uint8Array(32).fill(0xff)];
    });
  }

  test('follows the lock time once enough stakers have signed', () => {
    const early = sign(makeTransaction([bondInput(1)]), 2);
    const late = sign(makeTransaction([bondInput(1)], unlocked), 2);
    expect(policyOf(early.toPSBT(), bond).inputs[0]?.canFinalizeNow).toEqual(false);
    expect(policyOf(late.toPSBT(), bond).inputs[0]?.canFinalizeNow).toEqual(true);
    const counterpartyOnly = sign(makeTransaction([bondInput(1)], unlocked), 9);
    expect(policyOf(counterpartyOnly.toPSBT(), bond).inputs[0]).toMatchObject({
      validSigners: [keyHex(9)],
      canFinalizeNow: false,
      canFinalizeWithAccount: true,
    });
  });

  test('stops predicting after too many signer sets', () => {
    const signers = stakers.slice(1);
    const transaction = makeTransaction(
      Array.from({ length: 20 }, (_, index) => bondInput(index + 1)),
      unlocked
    );
    Array.from({ length: 20 }).forEach((_, index) =>
      signers
        .filter((_seed, bit) => ((index + 1) >> bit) % 2 === 1)
        .forEach(seed => sign(transaction, seed, index))
    );
    const predictions = policyOf(transaction.toPSBT(), bond).inputs.map(
      input => input.canFinalizeWithAccount
    );
    expect(predictions.slice(0, 4)).toEqual([true, true, true, true]);
    expect(predictions.at(-1)).toEqual(null);
  });

  test('stops predicting after too many preimages and ignores the ones that do not match', () => {
    const flooded = sign(
      makeTransaction([bondInput(1, { sha256: junkPreimages(257, true) })], unlocked),
      2
    );
    expect(policyOf(flooded.toPSBT(), bond).inputs[0]?.canFinalizeWithAccount).toEqual(null);
    const mismatched = sign(
      makeTransaction([bondInput(1, { sha256: junkPreimages(257, false) })], unlocked),
      2
    );
    expect(policyOf(mismatched.toPSBT(), bond).inputs[0]?.canFinalizeWithAccount).toEqual(true);
  });
});

describe('signature work', () => {
  test('fails when a psbt carries more signatures than the reader will check', () => {
    const transaction = makeTransaction(
      Array.from({ length: 201 }, (_, index) => policyInput(twoOfThree, index + 1))
    );
    const [entry] = sign(transaction, secondSeed).getInput(0).partialSig ?? [];
    if (!entry) throw new Error('expected a signature');
    const third: [Uint8Array, Uint8Array] = [makeNativeSegwitAddressPubkey(thirdSeed), entry[1]];
    Array.from({ length: 200 }).forEach((_, index) =>
      transaction.updateInput(index, { partialSig: [entry, third] }, true)
    );
    expect(readPolicy(transaction.toPSBT(), twoOfThree).status).toEqual('read');
    transaction.updateInput(200, { partialSig: [entry] }, true);
    expect(readPolicy(transaction.toPSBT(), twoOfThree)).toEqual({
      status: 'failed',
      reason: 'psbt-too-complex',
    });
  });
});

describe('the ledger descriptor', () => {
  const cosignerRoot = HDKey.fromMasterSeed(new Uint8Array(32).fill(secondSeed));
  const cosignerFingerprint = hexToBytes(fingerprintAsNumberToHex(cosignerRoot.fingerprint));
  const rawCosigner = `wsh(multi(2,${keyHex(secondSeed)},${xpubOf(accountSeed)}/0/0))`;
  const resolvedCosigner = `wsh(multi(2,${xpubOf(secondSeed)}/0/0,${xpubOf(accountSeed)}/0/0))`;

  function withCosignerHints(psbt: Uint8Array) {
    const decoded = Psbt.fromBuffer(psbt);
    decoded.updateGlobal({
      globalXpub: [
        {
          extendedPubkey: base58check.decode(xpubOf(secondSeed)),
          masterFingerprint: cosignerFingerprint,
          path: accountPath,
        },
      ],
    });
    Array.from({ length: decoded.inputCount }).forEach((_, index) => {
      const addressIndex = decoded.inputCount - 1 - index;
      decoded.updateInput(index, {
        bip32Derivation: [
          {
            masterFingerprint: cosignerFingerprint,
            pubkey: makeNativeSegwitAddressPubkey(secondSeed),
            path: `${accountPath}/0/${addressIndex}`,
          },
        ],
      });
    });
    return decoded.toBuffer();
  }

  function psbtOf(inputCount: number) {
    return makeTransaction(
      Array.from({ length: inputCount }, (_, index) => policyInput(rawCosigner, index + 1))
    ).toPSBT();
  }

  const psbt = psbtOf(1);

  test('is the descriptor itself when every co-signer key is extended', () => {
    expect(policyOf(unsigned, twoOfThree).resolveLedgerDescriptor()).toEqual(twoOfThree);
  });

  test('resolves a raw co-signer key from the psbt and is null without the data', () => {
    const resolved = policyOf(withCosignerHints(psbt), rawCosigner);
    expect(resolved.resolveLedgerDescriptor()).toEqual(resolvedCosigner);
    expect(policyOf(psbt, rawCosigner).resolveLedgerDescriptor()).toEqual(null);
  });

  test('gives up after a fixed number of key derivations', () => {
    const within = policyOf(withCosignerHints(psbtOf(64)), rawCosigner);
    const beyond = policyOf(withCosignerHints(psbtOf(65)), rawCosigner);
    expect(within.resolveLedgerDescriptor()).toEqual(resolvedCosigner);
    expect(beyond.resolveLedgerDescriptor()).toEqual(null);
  });
});
