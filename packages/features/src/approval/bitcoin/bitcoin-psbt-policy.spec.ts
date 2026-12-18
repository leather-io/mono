import * as btc from '@scure/btc-signer';
import { RawPSBTV0 } from '@scure/btc-signer/psbt';
import { concatBytes, sha256, signECDSA } from '@scure/btc-signer/utils';
import { bytesToHex, hexToBytes } from '@stacks/common';
import { describe, expect, test } from 'vitest';

import {
  compileWshDescriptor,
  finalizeWshDescriptorPsbt,
  getWshDescriptorAddress,
  instantiateBondDescriptor,
  makeNativeSegwitAccountKeychain,
  makeNativeSegwitAccountXpub as xpubOf,
} from '@leather.io/bitcoin';

import { describeApprovalContract } from '../approval-contract.test-utils';
import { createBitcoinPsbtApproval } from './bitcoin-psbt-approval';
import type {
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
} from './bitcoin-psbt-approval.types';

const accountSeed = 1;
const secondSeed = 2;
const thirdSeed = 3;
const counterpartySeed = 9;
const outsiderSeed = 7;

function addressKey(seed: number, changeIndex = 0, addressIndex = 0) {
  const { publicKey, privateKey } = makeNativeSegwitAccountKeychain(seed)
    .deriveChild(changeIndex)
    .deriveChild(addressIndex);
  if (!publicKey || !privateKey) throw new Error('expected a key pair');
  return { publicKey, privateKey };
}

function publicKeyHex(seed: number, changeIndex = 0, addressIndex = 0) {
  return bytesToHex(addressKey(seed, changeIndex, addressIndex).publicKey);
}

const accountKey = publicKeyHex(accountSeed);
const accountWpkh = btc.p2wpkh(hexToBytes(accountKey), btc.NETWORK);
const otherWpkh = btc.p2wpkh(hexToBytes(publicKeyHex(outsiderSeed)), btc.NETWORK);

const twoOfThree = `wsh(sortedmulti(2,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/0/0,${xpubOf(thirdSeed)}/0/0))`;
const rawKeyMulti = `wsh(multi(2,${accountKey},${xpubOf(secondSeed)}/0/0))`;
const changePathMulti = `wsh(sortedmulti(2,${xpubOf(accountSeed)}/1/5,${xpubOf(secondSeed)}/1/5))`;
const andPolicy = `wsh(and_v(v:pk(${xpubOf(accountSeed)}/0/0),pk(${xpubOf(secondSeed)}/0/0)))`;
const bondPreimage = new Uint8Array(32).fill(5);
const bondHash = bytesToHex(sha256(bondPreimage));
const bondUnlockHeight = 1_000;
const bondSequence = 0xfffffffe;
const bond = instantiateBondDescriptor({
  unlockHeight: bondUnlockHeight,
  hash: bondHash,
  counterpartyKey: publicKeyHex(counterpartySeed),
  threshold: 2,
  keyExpressions: [accountSeed, secondSeed, thirdSeed].map(seed => `${xpubOf(seed)}/0/0`),
});
const descriptorLimit = 8_000;

function wideDescriptor(originDepth: number) {
  const keys = Array.from(
    { length: 20 },
    (_, index) => `[aabbccdd${"/1'".repeat(originDepth)}]${xpubOf(index + 1)}/0/0`
  );
  return `wsh(sortedmulti(11,${keys.join(',')}))`;
}

function elapsedMs(run: () => unknown) {
  const start = performance.now();
  run();
  return performance.now() - start;
}

function savedPolicy(descriptor: string) {
  return { address: getWshDescriptorAddress(descriptor, 'mainnet'), descriptor };
}

const context: BitcoinPsbtApprovalContext = {
  requester: { source: 'external', origin: 'https://app.example', connection: 'connected' },
  signingAccount: { address: accountWpkh.address ?? '', index: 0, signer: 'software' },
  network: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' },
  bitcoinNetwork: 'mainnet',
  accountKeys: { nativeSegwit: accountKey },
  accountExtendedKey: xpubOf(accountSeed),
  savedPolicies: [savedPolicy(twoOfThree)],
  walletUtxos: [],
  referenceFeeRate: 1_000,
};

const unsavedContext: BitcoinPsbtApprovalContext = { ...context, savedPolicies: [] };

type InputUpdate = Parameters<btc.Transaction['addInput']>[0];

function previousTransaction(script: Uint8Array, amount: bigint, salt: number) {
  const raw = btc.RawTx.encode({
    version: 2,
    segwitFlag: false,
    inputs: [
      {
        txid: hexToBytes('cc'.repeat(32)),
        index: salt,
        finalScriptSig: new Uint8Array([0x51]),
        sequence: 0,
      },
    ],
    outputs: [{ script, amount }],
    lockTime: 0,
  });
  return { raw, txid: btc.Transaction.fromRaw(raw).id };
}

const salts = { next: 0 };

function provenInput(script: Uint8Array, amount: bigint, extra: InputUpdate = {}): InputUpdate {
  salts.next += 1;
  const previous = previousTransaction(script, amount, salts.next);
  return {
    txid: previous.txid,
    index: 0,
    nonWitnessUtxo: previous.raw,
    witnessUtxo: { script, amount },
    ...extra,
  };
}

function policyInput(descriptor: string, amount: bigint, extra: InputUpdate = {}) {
  const { scriptPubKey, witnessScript } = compileWshDescriptor(descriptor);
  return provenInput(scriptPubKey, amount, { witnessScript, ...extra });
}

function scriptOf(descriptor: string) {
  return compileWshDescriptor(descriptor).scriptPubKey;
}

interface Output {
  script: Uint8Array;
  amount: bigint;
}

interface TransactionShape {
  inputs: InputUpdate[];
  outputs: Output[];
  lockTime?: number;
}

function makeTransaction({ inputs, outputs, lockTime = 0 }: TransactionShape) {
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
    lockTime,
  });
  inputs.forEach(input => transaction.addInput(input));
  outputs.forEach(output => transaction.addOutput(output));
  return transaction;
}

function sign(
  transaction: btc.Transaction,
  seed: number,
  index = 0,
  sighashType: number = btc.SigHash.ALL
) {
  const { witnessScript, witnessUtxo } = transaction.getInput(index);
  if (!witnessScript || !witnessUtxo) throw new Error('expected a witness script input');
  const { publicKey, privateKey } = addressKey(seed);
  const hash = transaction.preimageWitnessV0(index, witnessScript, sighashType, witnessUtxo.amount);
  const signature = concatBytes(signECDSA(hash, privateKey), new Uint8Array([sighashType]));
  transaction.updateInput(index, { partialSig: [[publicKey, signature]] }, true);
  return transaction;
}

function hexOf(transaction: btc.Transaction) {
  return bytesToHex(transaction.toPSBT());
}

type RawInput = ReturnType<typeof RawPSBTV0.decode>['inputs'][number];

function editInput(hex: string, index: number, edit: (input: RawInput) => RawInput) {
  const decoded = RawPSBTV0.decode(hexToBytes(hex));
  const inputs = decoded.inputs.map((input, position) =>
    position === index ? edit(input) : input
  );
  return bytesToHex(RawPSBTV0.encode({ ...decoded, inputs }));
}

function approve(request: unknown, approvalContext = context) {
  const result = createBitcoinPsbtApproval(request, approvalContext);
  if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
  return result.approval;
}

function failure(request: unknown, approvalContext = context) {
  const result = createBitcoinPsbtApproval(request, approvalContext);
  return result.ok ? null : result.reason;
}

function blockReasons(approval: BitcoinPsbtApproval) {
  return approval.state.status === 'blocked' ? approval.state.reasons : [];
}

function warningReasons(approval: BitcoinPsbtApproval) {
  return approval.state.status === 'warned' ? approval.state.reasons : [];
}

function signableOf(approval: BitcoinPsbtApproval) {
  if (approval.state.status === 'blocked')
    throw new Error(`expected a signable, got ${approval.state.reasons.join(', ')}`);
  return approval.state.signable;
}

const lenientOptions = {
  allowUnknownInputs: true,
  allowUnknownOutputs: true,
  disableScriptCheck: true,
};

function finalizeOnceAccountSigns(
  transaction: btc.Transaction,
  descriptor: string,
  indexes?: number[]
) {
  const preimagePsbt = transaction.toPSBT();
  const signed = btc.Transaction.fromPSBT(preimagePsbt, lenientOptions);
  const script = bytesToHex(scriptOf(descriptor));
  Array.from({ length: signed.inputsLength }).forEach((_, index) => {
    const input = signed.getInput(index);
    const isPolicyInput = input.witnessUtxo && bytesToHex(input.witnessUtxo.script) === script;
    if (isPolicyInput && (indexes?.includes(index) ?? true)) sign(signed, accountSeed, index);
  });
  return finalizeWshDescriptorPsbt({ signedPsbt: signed.toPSBT(), preimagePsbt, descriptor });
}

function finalizesOnceAccountSigns(transaction: btc.Transaction, descriptor: string) {
  return finalizeOnceAccountSigns(transaction, descriptor).status;
}

function spendOf(descriptor: string, signers: number[] = [], lockTime = 0, sequence = 0xffffffff) {
  const transaction = makeTransaction({
    inputs: [policyInput(descriptor, 100_000n, { sequence })],
    outputs: [{ script: otherWpkh.script, amount: 99_000n }],
    lockTime,
  });
  signers.forEach(seed => sign(transaction, seed));
  return transaction;
}

describe('a multisig policy', () => {
  test('lets the first signer sign and shows the policy', () => {
    const transaction = spendOf(twoOfThree);
    const approval = approve({ hex: hexOf(transaction), descriptor: twoOfThree });
    const { witnessScript } = compileWshDescriptor(twoOfThree);
    expect(approval.state).toEqual({
      status: 'ready',
      notes: [],
      signable: {
        psbtHex: hexOf(transaction),
        inputsToSign: [],
        broadcast: false,
        policy: {
          descriptor: twoOfThree,
          ledgerDescriptor: null,
          inputsToSign: [
            {
              index: 0,
              publicKey: accountKey,
              changeIndex: 0,
              addressIndex: 0,
              sighashType: 0x01,
              witnessScript: bytesToHex(witnessScript),
            },
          ],
        },
      },
    });
    expect(approval.policy).toEqual({
      address: getWshDescriptorAddress(twoOfThree, 'mainnet'),
      script: { kind: 'multisig', threshold: 2, keyCount: 3 },
      trust: { status: 'saved' },
      signaturesPresent: 0,
      signers: [accountSeed, secondSeed, thirdSeed].map(seed => ({
        publicKey: publicKeyHex(seed),
        role: 'signer',
        isAccount: seed === accountSeed,
        hasSigned: false,
      })),
      completion: 'incomplete',
      totals: {
        spend: { status: 'known', sats: 100_000n },
        returned: { status: 'known', sats: 0n },
        outflow: { status: 'known', direction: 'pays', sats: 100_000n },
      },
      broadcastRequested: false,
    });
    expect(approval.inputs[0]).toMatchObject({
      owner: 'policy',
      spend: { kind: 'policy' },
      signing: { status: 'will-sign', sighash: 'all' },
      prevout: { amount: { status: 'known', sats: 100_000n, source: 'previous-transaction' } },
    });
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 1_000n });
    expect(approval.totals.accountSpend).toEqual({ status: 'known', sats: 0n });
    expect(finalizesOnceAccountSigns(transaction, twoOfThree)).toEqual('unsatisfied');
  });

  test('says the transaction completes when the account is the last signer', () => {
    const transaction = spendOf(twoOfThree, [thirdSeed]);
    const approval = approve({ hex: hexOf(transaction), descriptor: twoOfThree });
    expect(approval.state.status).toEqual('ready');
    expect(approval.policy).toMatchObject({ signaturesPresent: 1, completion: 'complete' });
    expect(approval.policy?.signers.map(signer => signer.hasSigned)).toEqual([false, false, true]);
    expect(finalizesOnceAccountSigns(transaction, twoOfThree)).toEqual('finalized');
  });

  test('blocks when the account has already signed', () => {
    const transaction = spendOf(twoOfThree, [accountSeed]);
    const approval = approve({ hex: hexOf(transaction), descriptor: twoOfThree });
    expect(blockReasons(approval)).toEqual(['signer-already-signed']);
    expect(approval.policy?.signaturesPresent).toEqual(1);
    expect(approval.policy?.signers.map(signer => signer.hasSigned)).toEqual([true, false, false]);
  });

  test('promises no broadcast for a fully signed psbt, which stays blocked', () => {
    const transaction = spendOf(twoOfThree, [accountSeed, secondSeed]);
    const approval = approve({ hex: hexOf(transaction), descriptor: twoOfThree, broadcast: true });
    expect(blockReasons(approval)).toEqual(['signer-already-signed']);
    expect(approval.policy).toMatchObject({ completion: 'complete', broadcastRequested: true });
    expect(approval.broadcast).toEqual(false);
  });

  test('signs only the inputs the account has not signed yet', () => {
    const transaction = makeTransaction({
      inputs: [policyInput(twoOfThree, 60_000n), policyInput(twoOfThree, 50_000n)],
      outputs: [{ script: otherWpkh.script, amount: 109_000n }],
    });
    sign(transaction, accountSeed, 0);
    sign(transaction, secondSeed, 0);
    sign(transaction, secondSeed, 1);
    const approval = approve({ hex: hexOf(transaction), descriptor: twoOfThree });
    expect(signableOf(approval).policy?.inputsToSign.map(input => input.index)).toEqual([1]);
    expect(approval.policy).toMatchObject({ signaturesPresent: 1, completion: 'complete' });
    expect(approval.policy?.signers.map(signer => signer.hasSigned)).toEqual([false, true, false]);
  });

  test('reads a plain multi with the account as a raw public key', () => {
    const transaction = spendOf(rawKeyMulti, [secondSeed]);
    const approval = approve({ hex: hexOf(transaction), descriptor: rawKeyMulti }, unsavedContext);
    expect(warningReasons(approval)).toEqual(['vault-signer-unverified']);
    expect(approval.policy).toMatchObject({
      script: { kind: 'multisig', threshold: 2, keyCount: 2 },
      trust: { status: 'unverified' },
      completion: 'complete',
    });
    expect(signableOf(approval).policy?.inputsToSign).toMatchObject([
      { publicKey: accountKey, changeIndex: 0, addressIndex: 0 },
    ]);
  });

  test('carries the change and address index of the key', () => {
    const transaction = spendOf(changePathMulti);
    const approval = approve(
      { hex: hexOf(transaction), descriptor: changePathMulti },
      unsavedContext
    );
    expect(signableOf(approval).policy?.inputsToSign).toMatchObject([
      { publicKey: publicKeyHex(accountSeed, 1, 5), changeIndex: 1, addressIndex: 5 },
    ]);
  });

  test('does not promise completion when there are too many ways to pick the signatures', () => {
    const seeds = Array.from({ length: 19 }, (_, index) => index + 2);
    const keys = [accountSeed, ...seeds].map(seed => `${xpubOf(seed)}/0/0`);
    const wide = `wsh(sortedmulti(10,${keys.join(',')}))`;
    const transaction = spendOf(wide, seeds.slice(0, 14));
    const approval = approve(
      { hex: hexOf(transaction), descriptor: wide, broadcast: true },
      unsavedContext
    );
    expect(approval.policy).toMatchObject({ signaturesPresent: 14, completion: 'unknown' });
    expect(approval.broadcast).toEqual(false);
    expect(finalizesOnceAccountSigns(transaction, wide)).toEqual('unsatisfied');
  });
});

describe('a bond policy', () => {
  function bondSpend(signers: number[], lockTime: number, withPreimage = false) {
    const transaction = makeTransaction({
      inputs: [
        policyInput(bond, 100_000n, {
          sequence: bondSequence,
          ...(withPreimage ? { sha256: [[hexToBytes(bondHash), bondPreimage]] } : {}),
        }),
      ],
      outputs: [{ script: otherWpkh.script, amount: 99_000n }],
      lockTime,
    });
    signers.forEach(seed => sign(transaction, seed));
    return transaction;
  }

  test('is trusted as a bond of the saved policy', () => {
    const approval = approve({ hex: hexOf(bondSpend([], 0)), descriptor: bond });
    expect(approval.state.status).toEqual('ready');
    expect(approval.policy).toMatchObject({
      address: getWshDescriptorAddress(bond, 'mainnet'),
      script: {
        kind: 'bond',
        threshold: 2,
        keyCount: 3,
        unlockHeight: bondUnlockHeight,
        hash: bondHash,
        counterpartyKey: publicKeyHex(counterpartySeed),
      },
      trust: {
        status: 'bond-of-saved',
        savedPolicyAddress: getWshDescriptorAddress(twoOfThree, 'mainnet'),
      },
    });
    expect(approval.policy?.signers.map(signer => [signer.publicKey, signer.role])).toEqual([
      [publicKeyHex(counterpartySeed), 'counterparty'],
      [publicKeyHex(accountSeed), 'signer'],
      [publicKeyHex(secondSeed), 'signer'],
      [publicKeyHex(thirdSeed), 'signer'],
    ]);
  });

  test('is not trusted without the saved policy', () => {
    const approval = approve({ hex: hexOf(bondSpend([], 0)), descriptor: bond }, unsavedContext);
    expect(warningReasons(approval)).toEqual(['vault-signer-unverified']);
    expect(approval.policy?.trust).toEqual({ status: 'unverified' });
  });

  test.each([
    ['has other keys', `wsh(sortedmulti(2,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/0/0))`],
    [
      'is not a plain multisig',
      `wsh(and_v(v:older(1),multi(2,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/0/0,${xpubOf(thirdSeed)}/0/0)))`,
    ],
  ])('is not trusted when the saved policy %s', (_, savedDescriptor) => {
    const approval = approve(
      { hex: hexOf(bondSpend([], 0)), descriptor: bond },
      { ...context, savedPolicies: [savedPolicy(savedDescriptor)] }
    );
    expect(approval.policy?.trust).toEqual({ status: 'unverified' });
  });

  test.each([
    { name: 'after the unlock height', lockTime: bondUnlockHeight, signers: [secondSeed] },
    { name: 'before the unlock height', lockTime: 0, signers: [secondSeed] },
    {
      name: 'before the unlock height with the counterparty',
      lockTime: 0,
      signers: [secondSeed, counterpartySeed],
      withPreimage: true,
    },
    {
      name: 'after the unlock height with the counterparty',
      lockTime: bondUnlockHeight,
      signers: [secondSeed, counterpartySeed],
      withPreimage: true,
    },
    {
      name: 'with the counterparty signature but no preimage',
      lockTime: 0,
      signers: [secondSeed, counterpartySeed],
    },
    { name: 'with one staker signature missing', lockTime: bondUnlockHeight, signers: [] },
  ])('predicts what the wallet can finalize $name', ({ lockTime, signers, withPreimage }) => {
    const transaction = bondSpend(signers, lockTime, withPreimage);
    const approval = approve({ hex: hexOf(transaction), descriptor: bond, broadcast: true });
    const finalizes = finalizesOnceAccountSigns(transaction, bond) === 'finalized';
    expect(approval.policy?.completion).toEqual(finalizes ? 'complete' : 'incomplete');
    expect(approval.broadcast).toEqual(finalizes);
    expect(approval.transaction.lockTime).toEqual(
      lockTime === 0 ? { kind: 'none' } : { kind: 'block-height', height: lockTime }
    );
  });

  test('counts only staker signatures against the threshold', () => {
    const transaction = bondSpend([secondSeed, counterpartySeed], bondUnlockHeight);
    const approval = approve({ hex: hexOf(transaction), descriptor: bond });
    expect(approval.policy).toMatchObject({
      script: { threshold: 2 },
      signaturesPresent: 1,
      signers: [
        { role: 'counterparty', hasSigned: true },
        { role: 'signer', isAccount: true, hasSigned: false },
        { role: 'signer', hasSigned: true },
        { role: 'signer', hasSigned: false },
      ],
    });
  });
});

describe('other miniscript', () => {
  test.each([
    ['multi', 20, 'multisig'],
    ['sortedmulti', 20, 'multisig'],
    ['multi', 21, 'miniscript'],
    ['sortedmulti', 21, 'miniscript'],
  ])('reads a %s of %i keys as %s', (template, keyCount, kind) => {
    const otherKeys = Array.from({ length: keyCount - 1 }, (_, index) => publicKeyHex(index + 20));
    const descriptor = `wsh(${template}(2,${[accountKey, ...otherKeys].join(',')}))`;
    const approval = approve({ hex: hexOf(spendOf(descriptor)), descriptor }, unsavedContext);
    expect(approval.policy?.script.kind).toEqual(kind);
  });

  test('is signed as miniscript with the keys listed, without a completion promise', () => {
    const transaction = spendOf(andPolicy, [secondSeed]);
    const approval = approve(
      { hex: hexOf(transaction), descriptor: andPolicy, broadcast: true },
      unsavedContext
    );
    expect(warningReasons(approval)).toEqual(['vault-signer-unverified']);
    expect(approval.policy).toMatchObject({
      script: { kind: 'miniscript' },
      completion: 'unknown',
      signaturesPresent: 1,
      signers: [
        { publicKey: accountKey, role: 'signer', isAccount: true, hasSigned: false },
        { publicKey: publicKeyHex(secondSeed), role: 'signer', isAccount: false, hasSigned: true },
      ],
    });
    expect(approval.broadcast).toEqual(false);
    expect(signableOf(approval).broadcast).toEqual(false);
  });

  test('is trusted when it is a saved policy', () => {
    const approval = approve(
      { hex: hexOf(spendOf(andPolicy)), descriptor: andPolicy },
      { ...context, savedPolicies: [savedPolicy(andPolicy)] }
    );
    expect(approval.state.status).toEqual('ready');
    expect(approval.policy?.trust).toEqual({ status: 'saved' });
  });

  test('reads a wide threshold script quickly', () => {
    const others = Array.from({ length: 21 }, (_, index) => `s:pk(${publicKeyHex(20 + index)})`);
    const wide = `wsh(thresh(2,pk(${xpubOf(accountSeed)}/0/0),${others.join(',')}))`;
    const request = { hex: hexOf(spendOf(wide, [20])), descriptor: wide, broadcast: true };
    const elapsed = elapsedMs(() => {
      const approval = approve(request, unsavedContext);
      expect(approval.state.status).toEqual('warned');
      expect(approval.policy?.completion).toEqual('unknown');
      expect(approval.broadcast).toEqual(false);
    });
    expect(elapsed).toBeLessThan(500);
  });
});

describe('descriptors that cannot be signed', () => {
  const hex = hexOf(spendOf(twoOfThree));

  test('blocks keys of another network', () => {
    const testnetWpkh = btc.p2wpkh(hexToBytes(accountKey), btc.TEST_NETWORK);
    const approval = approve(
      { hex, descriptor: twoOfThree },
      {
        ...context,
        signingAccount: { ...context.signingAccount, address: testnetWpkh.address ?? '' },
        network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
        bitcoinNetwork: 'testnet',
        savedPolicies: [],
      }
    );
    expect(blockReasons(approval)).toEqual(['network-mismatch']);
    expect(approval.policy).toEqual(null);
  });

  test('blocks a descriptor without the account key', () => {
    const descriptor = `wsh(sortedmulti(2,${xpubOf(secondSeed)}/0/0,${xpubOf(thirdSeed)}/0/0))`;
    const approval = approve({ hex: hexOf(spendOf(descriptor)), descriptor });
    expect(blockReasons(approval)).toEqual(['signer-not-in-vault']);
  });

  test('blocks an account key at another address index', () => {
    const descriptor = `wsh(multi(2,${publicKeyHex(accountSeed, 0, 1)},${xpubOf(secondSeed)}/0/0))`;
    const approval = approve({ hex: hexOf(spendOf(descriptor)), descriptor });
    expect(blockReasons(approval)).toEqual(['signer-not-in-vault']);
  });

  test.each([
    ['a single key script code', `wsh(pkh(${xpubOf(accountSeed)}/0/0))`],
    ['a descriptor that is not wsh', `wpkh(${xpubOf(accountSeed)}/0/0)`],
    ['a descriptor that does not compile', 'wsh(pk(x))'],
    ['mixed key paths', `wsh(multi(2,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/1/0))`],
    ['a deep key path', `wsh(multi(2,${xpubOf(accountSeed)}/0/0/0,${xpubOf(secondSeed)}/0/0/0))`],
    ['a descriptor over the length limit', wideDescriptor(92)],
  ])('blocks %s', (_, descriptor) => {
    const approval = approve({ hex, descriptor });
    expect(blockReasons(approval)).toEqual(['descriptor-signing-unsupported']);
    expect(approval.policy).toEqual(null);
  });

  test('reads a descriptor at the length limit, and the longer one does compile', () => {
    const atLimit = wideDescriptor(91);
    expect(atLimit.length).toEqual(descriptorLimit);
    expect(wideDescriptor(92).length).toBeGreaterThan(descriptorLimit);
    expect(compileWshDescriptor(wideDescriptor(92)).keys).toHaveLength(20);
    const approval = approve({ hex, descriptor: atLimit });
    expect(blockReasons(approval)).toEqual(['nothing-to-sign']);
    expect(approval.policy?.script).toEqual({ kind: 'multisig', threshold: 11, keyCount: 20 });
  });

  test('refuses a very long key path quickly', () => {
    const descriptor = `wsh(sortedmulti(1,${xpubOf(accountSeed)}${'/1'.repeat(3_900)}))`;
    expect(descriptor.length).toBeLessThanOrEqual(descriptorLimit);
    const elapsed = elapsedMs(() =>
      expect(blockReasons(approve({ hex, descriptor }))).toEqual(['descriptor-signing-unsupported'])
    );
    expect(elapsed).toBeLessThan(300);
  });

  test('keeps a descriptor block reason in the shared order', () => {
    const approval = approve(
      { hex, descriptor: 'wsh(pk(x))', account: 1 },
      {
        ...context,
        requester: {
          source: 'external',
          origin: 'https://app.example',
          connection: 'not-connected',
        },
      }
    );
    expect(blockReasons(approval)).toEqual([
      'requester-not-connected',
      'account-mismatch',
      'descriptor-signing-unsupported',
    ]);
  });

  test('fails when the wallet gives no extended key', () => {
    const withoutKey = { ...context, accountExtendedKey: undefined };
    expect(failure({ hex, descriptor: twoOfThree }, withoutKey)).toEqual(
      'missing-account-extended-key'
    );
    expect(failure({ hex }, withoutKey)).toEqual(null);
  });

  test('fails on an extended key of another account, with or without a descriptor', () => {
    const otherContext = { ...context, accountExtendedKey: xpubOf(secondSeed) };
    expect(failure({ hex, descriptor: twoOfThree }, otherContext)).toEqual('invalid-account-key');
    expect(failure({ hex }, otherContext)).toEqual('invalid-account-key');
    expect(failure({ hex }, { ...context, accountExtendedKey: 'xpub' })).toEqual(
      'invalid-account-key'
    );
  });

  test('checks the extended key against the native segwit key only when there is one', () => {
    const taprootOnly = {
      ...context,
      accountKeys: { taproot: accountKey },
      accountExtendedKey: xpubOf(secondSeed),
    };
    expect(failure({ hex }, taprootOnly)).toEqual(null);
    expect(failure({ hex, descriptor: twoOfThree }, taprootOnly)).toEqual('invalid-account-key');
  });

  test('fails on a saved policy the wallet cannot read', () => {
    const request = { hex, descriptor: twoOfThree };
    const unreadable = { address: savedPolicy(twoOfThree).address, descriptor: 'wsh(pk(x))' };
    const tooMany = Array.from({ length: 21 }, () => savedPolicy(twoOfThree));
    expect(failure(request, { ...context, savedPolicies: [unreadable] })).toEqual(
      'invalid-saved-policy'
    );
    expect(failure(request, { ...context, savedPolicies: tooMany })).toEqual(
      'invalid-saved-policy'
    );
    expect(failure(request, { ...context, savedPolicies: tooMany.slice(1) })).toEqual(null);
    expect(approve({ hex }, { ...context, savedPolicies: [unreadable] }).policy).toEqual(null);
  });
});

describe('proof of policy inputs', () => {
  const policyScript = scriptOf(twoOfThree);
  const txid = 'aa'.repeat(32);
  const { witnessScript } = compileWshDescriptor(twoOfThree);

  function claimedSpend(amount: bigint) {
    return hexOf(
      makeTransaction({
        inputs: [{ txid, index: 0, witnessUtxo: { script: policyScript, amount }, witnessScript }],
        outputs: [{ script: otherWpkh.script, amount: 99_000n }],
      })
    );
  }

  const walletContext = {
    ...context,
    walletUtxos: [{ txid, vout: 0, sats: 100_000n, script: bytesToHex(policyScript) }],
  };

  test('blocks a policy input that nothing proves', () => {
    const approval = approve({ hex: claimedSpend(100_000n), descriptor: twoOfThree });
    expect(blockReasons(approval)).toEqual(['unproven-account-input']);
  });

  test('accepts a policy input that a wallet coin proves', () => {
    const approval = approve(
      { hex: claimedSpend(100_000n), descriptor: twoOfThree },
      walletContext
    );
    expect(approval.state.status).toEqual('ready');
    expect(approval.inputs[0]).toMatchObject({
      owner: 'policy',
      prevout: { amount: { status: 'known', sats: 100_000n, source: 'wallet-utxo' } },
    });
  });

  test('blocks a claimed amount that differs from the wallet coin', () => {
    const approval = approve(
      { hex: claimedSpend(100_001n), descriptor: twoOfThree },
      walletContext
    );
    expect(blockReasons(approval)).toEqual(['wallet-utxo-mismatch']);
  });

  test('blocks a wallet coin of the policy that comes without data', () => {
    const hex = hexOf(
      makeTransaction({
        inputs: [{ txid, index: 0 }],
        outputs: [{ script: otherWpkh.script, amount: 99_000n }],
      })
    );
    const approval = approve({ hex, descriptor: twoOfThree }, walletContext);
    expect(blockReasons(approval)).toEqual(['input-data-missing']);
  });

  test('blocks a witness script that is not the one of the descriptor', () => {
    const other = compileWshDescriptor(rawKeyMulti).witnessScript;
    const hex = editInput(hexOf(spendOf(twoOfThree)), 0, input => ({
      ...input,
      witnessScript: other,
    }));
    const approval = approve({ hex, descriptor: twoOfThree });
    expect(blockReasons(approval)).toEqual(['inconsistent-input-scripts']);
  });

  test('finds nothing to sign when no input is locked by the descriptor', () => {
    const hex = hexOf(
      makeTransaction({
        inputs: [provenInput(accountWpkh.script, 100_000n)],
        outputs: [{ script: otherWpkh.script, amount: 99_000n }],
      })
    );
    const approval = approve({ hex, descriptor: twoOfThree });
    expect(blockReasons(approval)).toEqual(['nothing-to-sign']);
    expect(approval.policy?.completion).toEqual('incomplete');
  });
});

describe('wallet coins that are not the account’s own', () => {
  const otherPolicyScript = scriptOf(rawKeyMulti);
  const txid = 'ab'.repeat(32);
  const otherPolicyCoin = {
    txid,
    index: 0,
    witnessUtxo: { script: otherPolicyScript, amount: 50_000n },
  };
  const walletUtxos = [{ txid, vout: 0, sats: 50_000n, script: bytesToHex(otherPolicyScript) }];

  test('are proven but not counted as the account’s, without a descriptor', () => {
    const hex = hexOf(
      makeTransaction({
        inputs: [provenInput(accountWpkh.script, 100_000n), otherPolicyCoin],
        outputs: [{ script: otherWpkh.script, amount: 149_000n }],
      })
    );
    const approval = approve({ hex }, { ...context, walletUtxos });
    expect(approval.state.status).toEqual('ready');
    expect(approval.inputs.map(input => input.owner)).toEqual(['account', 'other']);
    expect(approval.inputs[1]?.prevout?.amount).toEqual({
      status: 'known',
      sats: 50_000n,
      source: 'wallet-utxo',
    });
    expect(approval.totals.accountSpend).toEqual({ status: 'known', sats: 100_000n });
    expect(approval.totals.fee).toEqual({ status: 'known', sats: 1_000n });
  });

  test('are proven but belong to neither the account nor the policy, with a descriptor', () => {
    const hex = hexOf(
      makeTransaction({
        inputs: [policyInput(twoOfThree, 100_000n), otherPolicyCoin],
        outputs: [{ script: otherWpkh.script, amount: 149_000n }],
      })
    );
    const approval = approve({ hex, descriptor: twoOfThree }, { ...context, walletUtxos });
    expect(approval.state.status).toEqual('ready');
    expect(approval.inputs.map(input => input.owner)).toEqual(['policy', 'other']);
    expect(approval.policy?.totals.spend).toEqual({ status: 'known', sats: 100_000n });
    expect(approval.totals.accountSpend).toEqual({ status: 'known', sats: 0n });
  });
});

describe('partial signatures', () => {
  function signatureOf(transaction: btc.Transaction, index = 0) {
    const [entry] = transaction.getInput(index).partialSig ?? [];
    if (!entry) throw new Error('expected a signature');
    return entry;
  }

  function withSignature(key: string, signature: Uint8Array) {
    return editInput(hexOf(spendOf(twoOfThree)), 0, input => ({
      ...input,
      partialSig: [[hexToBytes(key), signature]],
    }));
  }

  test('blocks a signature made for another transaction', () => {
    const otherSpend = makeTransaction({
      inputs: [policyInput(twoOfThree, 100_000n)],
      outputs: [{ script: otherWpkh.script, amount: 98_000n }],
    });
    const [, signature] = signatureOf(sign(otherSpend, secondSeed));
    const approval = approve({
      hex: withSignature(publicKeyHex(secondSeed), signature),
      descriptor: twoOfThree,
    });
    expect(blockReasons(approval)).toEqual(['signature-outside-vault']);
    expect(approval.policy).toMatchObject({ signaturesPresent: 0, completion: 'incomplete' });
  });

  test.each([
    ['by a key that is not in the policy', publicKeyHex(outsiderSeed)],
    ['that is not a signature', publicKeyHex(secondSeed)],
    ['that is broken, under the account key', accountKey],
  ])('blocks a signature %s', (_, key) => {
    const outsiderPolicy = `wsh(multi(1,${publicKeyHex(outsiderSeed)},${accountKey}))`;
    const [, outsiderSignature] = signatureOf(sign(spendOf(outsiderPolicy), outsiderSeed));
    const signature =
      key === publicKeyHex(outsiderSeed) ? outsiderSignature : new Uint8Array(71).fill(1);
    const approval = approve({ hex: withSignature(key, signature), descriptor: twoOfThree });
    expect(blockReasons(approval)).toEqual(['signature-outside-vault']);
    expect(approval.policy?.signers.map(signer => signer.hasSigned)).toEqual([false, false, false]);
  });
});

describe('sighash on policy inputs', () => {
  function spendWithSighash(sighashType: number | undefined) {
    return hexOf(
      makeTransaction({
        inputs: [policyInput(twoOfThree, 100_000n, { sighashType })],
        outputs: [{ script: otherWpkh.script, amount: 99_000n }],
      })
    );
  }

  test.each([
    ['unset', undefined],
    ['zero', 0x00],
    ['all', 0x01],
  ])('signs with all when the sighash is %s', (_, sighashType) => {
    const approval = approve({ hex: spendWithSighash(sighashType), descriptor: twoOfThree });
    expect(approval.state.status).toEqual('ready');
    expect(signableOf(approval).policy?.inputsToSign).toMatchObject([{ sighashType: 0x01 }]);
  });

  test.each([
    ['single', 0x03, [0x02, 0x03, 0x81], ['disallowed-sighash']],
    ['single that the request does not allow', 0x03, undefined, ['disallowed-sighash']],
    ['all with anyone-can-pay', 0x81, [0x02, 0x03, 0x81], ['disallowed-sighash']],
    ['none', 0x02, [0x02, 0x03, 0x81], ['sighash-none']],
    ['an unknown type', 0x04, [0x02, 0x03, 0x81], ['invalid-sighash']],
  ])('blocks %s', (_, sighashType, allowedSighash, reasons) => {
    const approval = approve({
      hex: spendWithSighash(sighashType),
      descriptor: twoOfThree,
      allowedSighash,
    });
    expect(blockReasons(approval)).toEqual(reasons);
  });
});

describe('co-signer signatures that do not commit to the whole transaction', () => {
  const lowerSeeds = Array.from({ length: 80 }, (_, index) => index + 10).filter(
    seed => publicKeyHex(seed) < accountKey
  );
  const [firstLower = 0, secondLower = 0] = lowerSeeds;
  const accountLast = `wsh(sortedmulti(2,${xpubOf(accountSeed)}/0/0,${xpubOf(firstLower)}/0/0,${xpubOf(secondLower)}/0/0))`;
  const accountLastContext = { ...context, savedPolicies: [savedPolicy(accountLast)] };

  function partlyCommitted(sighashType: number) {
    const transaction = spendOf(accountLast);
    sign(transaction, firstLower, 0, sighashType);
    sign(transaction, secondLower, 0, sighashType);
    return transaction;
  }

  function finalWitnessSighashes(transaction: btc.Transaction) {
    const finalized = finalizeOnceAccountSigns(transaction, accountLast);
    if (finalized.status !== 'finalized') throw new Error('expected a finalized transaction');
    const final = btc.Transaction.fromRaw(hexToBytes(finalized.rawTx), lenientOptions);
    const witness = final.getInput(0).finalScriptWitness ?? [];
    return witness.slice(1, -1).map(item => item.at(-1));
  }

  test.each([
    ['single', 0x03, ['sighash-single']],
    ['all with anyone-can-pay', 0x81, ['sighash-anyone-can-pay']],
    ['single with anyone-can-pay', 0x83, ['sighash-single', 'sighash-anyone-can-pay']],
  ])('warn and are not counted: %s', (_, sighashType, reasons) => {
    const transaction = partlyCommitted(sighashType);
    const approval = approve(
      { hex: hexOf(transaction), descriptor: accountLast, broadcast: true },
      accountLastContext
    );
    expect(warningReasons(approval)).toEqual(reasons);
    expect(approval.policy).toMatchObject({ signaturesPresent: 0, completion: 'incomplete' });
    expect(approval.policy?.signers.map(signer => signer.hasSigned)).toEqual([false, false, false]);
    expect(approval.broadcast).toEqual(false);
    expect(signableOf(approval).broadcast).toEqual(false);
    expect(finalWitnessSighashes(transaction)).toEqual([sighashType, sighashType]);
  });

  test.each([
    ['none', 0x02],
    ['none with anyone-can-pay', 0x82],
  ])('block: %s', (_, sighashType) => {
    const approval = approve(
      { hex: hexOf(partlyCommitted(sighashType)), descriptor: accountLast, broadcast: true },
      accountLastContext
    );
    expect(blockReasons(approval)).toEqual(['sighash-none']);
    expect(approval.broadcast).toEqual(false);
  });

  test('keep an input incomplete even when enough full signatures are there', () => {
    const transaction = spendOf(twoOfThree, [secondSeed]);
    sign(transaction, thirdSeed, 0, btc.SigHash.SINGLE);
    const approval = approve({ hex: hexOf(transaction), descriptor: twoOfThree, broadcast: true });
    expect(warningReasons(approval)).toEqual(['sighash-single']);
    expect(approval.policy).toMatchObject({ signaturesPresent: 1, completion: 'incomplete' });
    expect(approval.broadcast).toEqual(false);
  });
});

describe('sign index requests and mixed inputs', () => {
  function mixedSpend() {
    return makeTransaction({
      inputs: [
        policyInput(twoOfThree, 60_000n),
        provenInput(accountWpkh.script, 30_000n),
        policyInput(twoOfThree, 50_000n),
      ],
      outputs: [
        { script: otherWpkh.script, amount: 100_000n },
        { script: scriptOf(twoOfThree), amount: 25_000n },
        { script: accountWpkh.script, amount: 14_000n },
      ],
    });
  }

  test('signs the policy inputs and leaves the own input alone', () => {
    const approval = approve({ hex: hexOf(mixedSpend()), descriptor: twoOfThree });
    expect(approval.state.status).toEqual('ready');
    expect(signableOf(approval).inputsToSign).toEqual([]);
    expect(signableOf(approval).policy?.inputsToSign.map(input => input.index)).toEqual([0, 2]);
    expect(approval.inputs.map(input => [input.owner, input.signing.status])).toEqual([
      ['policy', 'will-sign'],
      ['account', 'will-not-sign'],
      ['policy', 'will-sign'],
    ]);
    expect(approval.outputs.map(output => output.owner)).toEqual(['other', 'policy', 'account']);
  });

  test('keeps the policy totals apart from the account totals', () => {
    const approval = approve({ hex: hexOf(mixedSpend()), descriptor: twoOfThree });
    expect(approval.policy?.totals).toEqual({
      spend: { status: 'known', sats: 110_000n },
      returned: { status: 'known', sats: 25_000n },
      outflow: { status: 'known', direction: 'pays', sats: 85_000n },
    });
    expect(approval.totals).toMatchObject({
      accountSpend: { status: 'known', sats: 30_000n },
      accountReturn: { status: 'known', sats: 14_000n },
      accountOutflow: { status: 'known', direction: 'pays', sats: 16_000n },
      fee: { status: 'known', sats: 1_000n },
    });
  });

  test('restricts the plan to the requested policy inputs', () => {
    const approval = approve({ hex: hexOf(mixedSpend()), descriptor: twoOfThree, signAtIndex: 2 });
    expect(signableOf(approval).policy?.inputsToSign.map(input => input.index)).toEqual([2]);
    expect(approval.inputs.map(input => input.signing.status)).toEqual([
      'will-not-sign',
      'will-not-sign',
      'will-sign',
    ]);
  });

  test('blocks an index that is not a policy input', () => {
    const request = { hex: hexOf(mixedSpend()), descriptor: twoOfThree };
    expect(blockReasons(approve({ ...request, signAtIndex: [1] }))).toEqual([
      'sign-index-not-owned',
      'nothing-to-sign',
    ]);
    expect(blockReasons(approve({ ...request, signAtIndex: [0, 1] }))).toEqual([
      'sign-index-not-owned',
    ]);
    expect(blockReasons(approve({ ...request, signAtIndex: [9] }))).toEqual([
      'sign-index-out-of-range',
      'nothing-to-sign',
    ]);
  });

  test('never promises a broadcast while another input is unsigned', () => {
    const transaction = mixedSpend();
    sign(transaction, secondSeed, 0);
    sign(transaction, secondSeed, 2);
    const approval = approve({ hex: hexOf(transaction), descriptor: twoOfThree, broadcast: true });
    expect(approval.state.status).toEqual('ready');
    expect(approval.policy).toMatchObject({ completion: 'incomplete', broadcastRequested: true });
    expect(approval.broadcast).toEqual(false);
    expect(signableOf(approval).broadcast).toEqual(false);
    expect(finalizesOnceAccountSigns(transaction, twoOfThree)).toEqual('unsatisfied');
  });

  test('says the transaction is incomplete when an unplanned policy input lacks signatures', () => {
    const transaction = mixedSpend();
    sign(transaction, secondSeed, 2);
    const approval = approve({
      hex: hexOf(transaction),
      descriptor: twoOfThree,
      signAtIndex: 2,
      broadcast: true,
    });
    expect(approval.policy?.completion).toEqual('incomplete');
    expect(approval.broadcast).toEqual(false);
  });
});

describe('broadcast', () => {
  test.each([
    {
      name: 'happens when requested and the account completes the policy',
      signers: [secondSeed],
      requested: true,
      completion: 'complete',
      broadcast: true,
    },
    {
      name: 'does not block and does not happen while signatures are missing',
      signers: [],
      requested: true,
      completion: 'incomplete',
      broadcast: false,
    },
    {
      name: 'does not happen when it was not requested',
      signers: [secondSeed],
      requested: false,
      completion: 'complete',
      broadcast: false,
    },
  ])('$name', ({ signers, requested, completion, broadcast }) => {
    const approval = approve({
      hex: hexOf(spendOf(twoOfThree, signers)),
      descriptor: twoOfThree,
      broadcast: requested,
    });
    expect(approval.state.status).toEqual('ready');
    expect(approval.policy).toMatchObject({ completion, broadcastRequested: requested });
    expect(approval.broadcast).toEqual(broadcast);
    expect(signableOf(approval).broadcast).toEqual(broadcast);
  });
});

describe('amounts', () => {
  test('counts a payment from the policy to the own address as received', () => {
    const hex = hexOf(
      makeTransaction({
        inputs: [policyInput(twoOfThree, 100_000n)],
        outputs: [{ script: accountWpkh.script, amount: 99_000n }],
      })
    );
    const approval = approve({ hex, descriptor: twoOfThree });
    expect(approval.state.status).toEqual('ready');
    expect(approval.totals.accountOutflow).toEqual({
      status: 'known',
      direction: 'receives',
      sats: 99_000n,
    });
    expect(approval.policy?.totals.outflow).toEqual({
      status: 'known',
      direction: 'pays',
      sats: 100_000n,
    });
  });

  test('warns about a high fee when the policy pays the own address', () => {
    const hex = hexOf(
      makeTransaction({
        inputs: [policyInput(twoOfThree, 100_000_000n)],
        outputs: [{ script: accountWpkh.script, amount: 50_000_000n }],
      })
    );
    expect(warningReasons(approve({ hex, descriptor: twoOfThree }))).toEqual(['high-fee']);
  });

  test.each([
    { name: 'multisig', descriptor: twoOfThree, lockTime: 0, sequence: 0xffffffff, width: 2 },
    {
      name: 'bond',
      descriptor: bond,
      lockTime: bondUnlockHeight,
      sequence: bondSequence,
      width: 3,
    },
    { name: 'miniscript', descriptor: andPolicy, lockTime: 0, sequence: 0xffffffff, width: 10 },
  ])(
    'bounds the fee rate by the size of the real $name witness',
    ({ descriptor, lockTime, sequence, width }) => {
      const transaction = spendOf(descriptor, [secondSeed], lockTime, sequence);
      const approval = approve({ hex: hexOf(transaction), descriptor });
      const { feeRate } = approval.totals;
      if (feeRate.status !== 'bounded') throw new Error('expected a bounded fee rate');
      const finalized = finalizeOnceAccountSigns(transaction, descriptor);
      if (finalized.status !== 'finalized') throw new Error('expected a finalized transaction');
      const { vsize } = btc.Transaction.fromRaw(hexToBytes(finalized.rawTx), lenientOptions);
      const actual = 1_000 / vsize;
      expect(feeRate.atLeastSatsPerVbyte).toBeLessThanOrEqual(actual);
      expect(feeRate.atMostSatsPerVbyte).toBeGreaterThanOrEqual(actual);
      expect(feeRate.atMostSatsPerVbyte - feeRate.atLeastSatsPerVbyte).toBeLessThan(width);
    }
  );

  test('keeps the same fee rate range when only some policy inputs are signed', () => {
    const transaction = makeTransaction({
      inputs: [policyInput(twoOfThree, 60_000n), policyInput(twoOfThree, 50_000n)],
      outputs: [{ script: otherWpkh.script, amount: 109_000n }],
    });
    const request = { hex: hexOf(transaction), descriptor: twoOfThree };
    const firstRound = approve(request).totals.feeRate;
    const oneIndex = approve({ ...request, signAtIndex: 0 }).totals.feeRate;
    sign(transaction, accountSeed, 0);
    const secondRound = approve({ ...request, hex: hexOf(transaction) }).totals.feeRate;
    expect(firstRound.status).toEqual('bounded');
    expect(oneIndex).toEqual(firstRound);
    expect(secondRound).toEqual(firstRound);
  });

  test('warns about amounts when another input is not proven', () => {
    const hex = hexOf(
      makeTransaction({
        inputs: [
          policyInput(twoOfThree, 100_000n),
          {
            txid: 'bb'.repeat(32),
            index: 0,
            witnessUtxo: { script: otherWpkh.script, amount: 5n },
          },
        ],
        outputs: [{ script: otherWpkh.script, amount: 99_000n }],
      })
    );
    const approval = approve({ hex, descriptor: twoOfThree });
    expect(warningReasons(approval)).toEqual(['unverified-amount']);
    expect(approval.policy?.totals.spend).toEqual({ status: 'unknown' });
  });
});

describe('ledger', () => {
  const ledgerContext: BitcoinPsbtApprovalContext = {
    ...unsavedContext,
    signingAccount: { ...context.signingAccount, signer: 'ledger' },
  };
  const hardened = 0x80000000;
  const accountPath = [hardened + 84, hardened, hardened];
  const rawCosigner = `wsh(multi(2,${xpubOf(accountSeed)}/0/0,${publicKeyHex(secondSeed)}))`;
  const cosignerKey = hexToBytes(publicKeyHex(secondSeed));

  function serializeExtendedKey(seed: number) {
    const keychain = makeNativeSegwitAccountKeychain(seed);
    const { chainCode, publicKey } = keychain;
    if (!chainCode || !publicKey) throw new Error('expected a public keychain');
    const bytes = new Uint8Array(78);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, keychain.versions.public);
    bytes[4] = keychain.depth;
    view.setUint32(5, keychain.parentFingerprint);
    view.setUint32(9, keychain.index);
    bytes.set(chainCode, 13);
    bytes.set(publicKey, 45);
    return bytes;
  }

  function cosignerSpend(
    inputCount: number,
    extendedKeySeeds: number[],
    firstAddressIndex: number
  ) {
    const transaction = makeTransaction({
      inputs: Array.from({ length: inputCount }, (_, index) =>
        policyInput(rawCosigner, 10_000n, {
          bip32Derivation: [
            [cosignerKey, { fingerprint: 1, path: [...accountPath, 0, firstAddressIndex + index] }],
          ],
        })
      ),
      outputs: [{ script: otherWpkh.script, amount: 9_000n }],
    });
    const decoded = RawPSBTV0.decode(transaction.toPSBT());
    const xpub = extendedKeySeeds.map(
      (seed): [Uint8Array, { fingerprint: number; path: number[] }] => [
        serializeExtendedKey(seed),
        { fingerprint: 1, path: accountPath },
      ]
    );
    const psbt = RawPSBTV0.encode({ ...decoded, global: { ...decoded.global, xpub } });
    return { hex: bytesToHex(psbt), descriptor: rawCosigner };
  }

  test('carries the descriptor the device can sign', () => {
    const approval = approve(
      { hex: hexOf(spendOf(twoOfThree)), descriptor: twoOfThree },
      ledgerContext
    );
    expect(signableOf(approval).policy?.ledgerDescriptor).toEqual(twoOfThree);
  });

  test('resolves a raw co-signer key from the data in the psbt', () => {
    const approval = approve(cosignerSpend(1, [secondSeed], 0), ledgerContext);
    expect(signableOf(approval).policy?.ledgerDescriptor).toEqual(
      `wsh(multi(2,${xpubOf(accountSeed)}/0/0,${xpubOf(secondSeed)}/0/0))`
    );
  });

  test('blocks a co-signer key the device cannot resolve', () => {
    const request = { hex: hexOf(spendOf(rawCosigner)), descriptor: rawCosigner };
    expect(blockReasons(approve(request, ledgerContext))).toEqual(['ledger-unsupported-spend']);
    expect(signableOf(approve(request, unsavedContext)).policy?.ledgerDescriptor).toEqual(null);
  });

  test('blocks a bond, whose counterparty key the device cannot resolve', () => {
    const request = { hex: hexOf(spendOf(bond, [], 0, bondSequence)), descriptor: bond };
    expect(blockReasons(approve(request, ledgerContext))).toEqual(['ledger-unsupported-spend']);
  });

  test('does not look for the device descriptor when the request is blocked anyway', () => {
    const transaction = spendOf(rawCosigner, [accountSeed]);
    const request = { hex: hexOf(transaction), descriptor: rawCosigner };
    expect(blockReasons(approve(request, ledgerContext))).toEqual(['signer-already-signed']);
  });

  test('gives up quickly on many key hints that lead nowhere', () => {
    const wrongSeeds = Array.from({ length: 100 }, (_, index) => 100 + index);
    const request = cosignerSpend(100, wrongSeeds, 1);
    const elapsed = elapsedMs(() =>
      expect(blockReasons(approve(request, ledgerContext))).toEqual(['ledger-unsupported-spend'])
    );
    expect(elapsed).toBeLessThan(1_000);
  });
});

describe('signature checks on a large transaction', () => {
  test('hash the outputs once, not once per signature', () => {
    const cosignerSeed = 32;
    const descriptor = `wsh(multi(2,${xpubOf(accountSeed)}/0/0,${publicKeyHex(cosignerSeed)}))`;
    const { scriptPubKey, witnessScript } = compileWshDescriptor(descriptor);
    const largeScript = new Uint8Array(1_000).fill(0x51);
    largeScript[0] = 0x6a;
    const inputCount = 120;
    const transaction = makeTransaction({
      inputs: Array.from({ length: inputCount }, (_, index) => ({
        txid: (index + 1).toString(16).padStart(64, '0'),
        index: 0,
        witnessUtxo: { script: scriptPubKey, amount: 10_000n },
        witnessScript,
      })),
      outputs: Array.from({ length: 2_000 }, () => ({ script: largeScript, amount: 0n })),
    });
    Array.from({ length: inputCount }).forEach((_, index) =>
      sign(transaction, cosignerSeed, index)
    );
    const hex = hexOf(transaction);
    const plainElapsed = elapsedMs(() => createBitcoinPsbtApproval({ hex }, unsavedContext));
    const policyElapsed = elapsedMs(() =>
      expect(blockReasons(approve({ hex, descriptor }, unsavedContext))).toEqual([
        'unproven-account-input',
      ])
    );
    expect(policyElapsed - plainElapsed).toBeLessThan(700);
  }, 60_000);
});

describe('a request without a descriptor', () => {
  const hex = hexOf(
    makeTransaction({
      inputs: [provenInput(accountWpkh.script, 100_000n), policyInput(twoOfThree, 50_000n)],
      outputs: [{ script: otherWpkh.script, amount: 149_000n }],
    })
  );

  test('has no policy and signs only with the single key', () => {
    const approval = approve({ hex });
    expect(approval.policy).toEqual(null);
    expect(Object.keys(signableOf(approval))).toEqual(['psbtHex', 'inputsToSign', 'broadcast']);
    expect(signableOf(approval).inputsToSign.map(input => input.index)).toEqual([0]);
    expect(approval.inputs.map(input => input.owner)).toEqual(['account', 'other']);
  });
});

describeApprovalContract({
  name: 'bitcoin policy psbt',
  context,
  approve(approvalContext) {
    return createBitcoinPsbtApproval(
      { hex: hexOf(spendOf(twoOfThree)), descriptor: twoOfThree },
      approvalContext
    );
  },
  otherAccountContext: {
    ...context,
    signingAccount: { ...context.signingAccount, address: otherWpkh.address ?? '' },
  },
  otherAccountReason: 'account-mismatch',
  otherNetworkContext: { ...context, network: { id: 'testnet', name: 'Testnet', mode: 'testnet' } },
});

describe('policy signature invariant', () => {
  const descriptors = [twoOfThree, rawKeyMulti, changePathMulti, andPolicy, bond];
  const state = { seed: 97 };

  function random(limit: number) {
    state.seed = (state.seed + 0x6d2b79f5) | 0;
    const mixed = Math.imul(state.seed ^ (state.seed >>> 15), 1 | state.seed);
    const scrambled = mixed ^ (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed));
    return ((scrambled ^ (scrambled >>> 14)) >>> 0) % limit;
  }

  function pick<T>(items: T[]): T {
    const item = items[random(items.length)];
    if (item === undefined) throw new Error('empty choice');
    return item;
  }

  function randomInput(descriptor: string) {
    const kind = pick(['policy', 'policy', 'own', 'other', 'other-policy', 'claimed']);
    const amount = BigInt(20_000 + random(50_000));
    const sighashType = pick([null, null, null, 0x01, 0x03, 0x81]);
    const extra = sighashType === null ? {} : { sighashType };
    if (kind === 'policy') return policyInput(descriptor, amount, extra);
    if (kind === 'own') return provenInput(accountWpkh.script, amount);
    if (kind === 'other') return provenInput(otherWpkh.script, amount);
    if (kind === 'other-policy') return policyInput(pick(descriptors), amount, extra);
    return {
      txid: random(1_000_000).toString(16).padStart(64, '0'),
      index: 0,
      witnessUtxo: { script: scriptOf(descriptor), amount },
    };
  }

  test('plans only inputs the descriptor locks, with a key of its script', () => {
    const signed = { count: 0 };
    Array.from({ length: 300 }).forEach(() => {
      const descriptor = pick(descriptors);
      const inputs = Array.from({ length: 1 + random(4) }, () => randomInput(descriptor));
      const transaction = makeTransaction({
        inputs,
        outputs: [{ script: otherWpkh.script, amount: 10_000n }],
      });
      const signAtIndex = random(3) === 0 ? [random(inputs.length + 1)] : undefined;
      const result = createBitcoinPsbtApproval(
        { hex: hexOf(transaction), descriptor, signAtIndex, allowedSighash: [0x03, 0x81] },
        unsavedContext
      );
      if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
      const { state: approvalState } = result.approval;
      if (approvalState.status === 'blocked') return;
      const compiled = compileWshDescriptor(descriptor);
      const { policy } = approvalState.signable;
      expect(approvalState.signable.inputsToSign).toEqual([]);
      expect(policy?.inputsToSign.length).toBeGreaterThan(0);
      policy?.inputsToSign.forEach(planned => {
        signed.count += 1;
        const input = transaction.getInput(planned.index);
        expect(input.nonWitnessUtxo).toBeDefined();
        expect(bytesToHex(input.witnessUtxo?.script ?? new Uint8Array())).toEqual(
          bytesToHex(compiled.scriptPubKey)
        );
        expect(planned.witnessScript).toEqual(bytesToHex(compiled.witnessScript));
        expect(bytesToHex(sha256(hexToBytes(planned.witnessScript)))).toEqual(
          bytesToHex(compiled.scriptPubKey.slice(2))
        );
        expect(planned.witnessScript).toContain(planned.publicKey);
        expect(planned.publicKey).toEqual(
          publicKeyHex(accountSeed, planned.changeIndex, planned.addressIndex)
        );
        expect(planned.sighashType).toEqual(0x01);
      });
    });
    expect(signed.count).toBeGreaterThan(50);
  });

  interface SignedPolicy {
    descriptor: string;
    cosigners: number[];
  }

  const signedPolicies: SignedPolicy[] = [
    { descriptor: twoOfThree, cosigners: [secondSeed, thirdSeed] },
    { descriptor: rawKeyMulti, cosigners: [secondSeed] },
    { descriptor: bond, cosigners: [secondSeed, thirdSeed, counterpartySeed] },
  ];

  const signatureSighashes = [...Array.from({ length: 12 }, () => 0x01), 0x03, 0x81, 0x82];

  function randomSignedSpend({ descriptor, cosigners }: SignedPolicy) {
    const policyInputs = Array.from({ length: 1 + random(3) }, () =>
      policyInput(descriptor, BigInt(20_000 + random(50_000)), {
        sequence: bondSequence,
        sha256: [[hexToBytes(bondHash), bondPreimage]],
      })
    );
    const otherInputs = random(5) === 0 ? [provenInput(otherWpkh.script, 30_000n)] : [];
    const transaction = makeTransaction({
      inputs: [...policyInputs, ...otherInputs],
      outputs: [{ script: otherWpkh.script, amount: 10_000n }],
      lockTime: pick([0, bondUnlockHeight, bondUnlockHeight]),
    });
    policyInputs.forEach((_, index) =>
      [...cosigners, accountSeed]
        .filter(seed => (seed === accountSeed ? random(6) === 0 : random(3) > 0))
        .forEach(seed => sign(transaction, seed, index, pick(signatureSighashes)))
    );
    return transaction;
  }

  test('promises a broadcast only when the wallet can finalize, and never when blocked', () => {
    const seen = { broadcast: 0, blocked: 0, withheld: 0 };
    Array.from({ length: 150 }).forEach(() => {
      const policy = pick(signedPolicies);
      const transaction = randomSignedSpend(policy);
      const signAtIndex = random(4) === 0 ? [random(transaction.inputsLength)] : undefined;
      const { descriptor } = policy;
      const approval = approve({
        hex: hexOf(transaction),
        descriptor,
        signAtIndex,
        broadcast: true,
      });
      if (approval.state.status === 'blocked') {
        seen.blocked += 1;
        expect(approval.broadcast).toEqual(false);
        return;
      }
      const { signable } = approval.state;
      expect(signable.broadcast).toEqual(approval.broadcast);
      if (!approval.broadcast) {
        seen.withheld += 1;
        return;
      }
      seen.broadcast += 1;
      const planned = signable.policy?.inputsToSign.map(input => input.index) ?? [];
      const finalized = finalizeOnceAccountSigns(transaction, descriptor, planned);
      if (finalized.status !== 'finalized') throw new Error('expected a finalized transaction');
      const final = btc.Transaction.fromRaw(hexToBytes(finalized.rawTx), lenientOptions);
      Array.from({ length: final.inputsLength }).forEach((_, index) => {
        const witness = final.getInput(index).finalScriptWitness ?? [];
        const signatures = witness.slice(0, -1).filter(item => item.length > 60);
        expect(signatures.every(signature => signature.at(-1) === 0x01)).toEqual(true);
      });
    });
    expect(seen.broadcast).toBeGreaterThan(20);
    expect(seen.blocked).toBeGreaterThan(20);
    expect(seen.withheld).toBeGreaterThan(20);
  });
});
