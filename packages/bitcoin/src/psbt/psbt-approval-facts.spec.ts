import { hexToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { readPsbtFacts } from './psbt-approval-facts';
import {
  type InputUpdate,
  type TaprootOutput,
  accountTaproot,
  accountWpkh,
  addNumberedInput,
  buildReaderCase,
  failureOf,
  makePsbt,
  nativeSegwitKey,
  network,
  otherWpkh,
  otherXOnly,
  previousTransaction,
  psbtWithOutputs,
  psbtWithSignatures,
  read,
  readerDrafts,
  secondTxid,
  sizedPreviousTransaction,
  sizedPsbt,
  taprootXOnly,
  transactionWithInputs,
  treeOf,
  witnessInput,
} from './psbt-approval-facts.test-utils';
import type { PsbtApprovalFactsFailure, ReadPsbtFactsArgs } from './psbt-approval-reading.types';

function treeInput(tree: TaprootOutput): InputUpdate {
  return {
    ...witnessInput(tree.script),
    tapInternalKey: tree.tapInternalKey,
    tapMerkleRoot: tree.tapMerkleRoot,
    tapLeafScript: tree.tapLeafScript,
  };
}

function readInputs(inputs: InputUpdate[], args: Partial<ReadPsbtFactsArgs> = {}) {
  const result = read(makePsbt({ inputs }), args);
  if (!result.ok) throw new Error(`expected a reading, got ${result.reason}`);
  return result.reading.inputs;
}

describe(readPsbtFacts.name, () => {
  test('fails without throwing when the arguments cannot be read', () => {
    const args: ReadPsbtFactsArgs = {
      psbt: new Uint8Array(),
      network: 'testnet',
      get accountKeys(): ReadPsbtFactsArgs['accountKeys'] {
        throw new Error('read');
      },
    };
    expect(readPsbtFacts(args)).toEqual({ ok: false, reason: 'internal-error' });
  });

  test('reads the transaction, the account addresses and each output', () => {
    const runestone = new Uint8Array([0x6a, 0x5d, 0x02, 0x00, 0x01]);
    const result = read(
      makePsbt({
        inputs: [witnessInput(accountWpkh.script)],
        outputs: [otherWpkh.script, accountTaproot.script, runestone],
      })
    );
    expect(result.ok && result.reading).toMatchObject({
      version: 2,
      lockTime: 0,
      accountAddresses: { nativeSegwit: accountWpkh.address, taproot: accountTaproot.address },
      outputs: [
        {
          amount: 1_000n,
          destination: { kind: 'address', type: 'p2wpkh', address: otherWpkh.address },
          accountScript: null,
        },
        { destination: { kind: 'address', type: 'p2tr' }, accountScript: 'taproot' },
        { destination: { kind: 'op-return', dataHex: '5d020001' }, accountScript: null },
      ],
    });
  });

  test('marks a taproot output made from the native segwit key as inconsistent', () => {
    const nativeXOnly = nativeSegwitKey.slice(1);
    const plain = btc.p2tr(nativeXOnly, undefined, network);
    const tree = treeOf(nativeXOnly, btc.p2tr_pk(otherXOnly).script);
    const treeInputWithRoot = {
      ...witnessInput(tree.script, 50_000n, secondTxid),
      tapMerkleRoot: tree.tapMerkleRoot,
    };
    const [standard, named, tweaked, unnamed] = readInputs([
      witnessInput(plain.script),
      { ...witnessInput(plain.script), index: 1, tapInternalKey: nativeXOnly },
      { ...treeInputWithRoot, tapInternalKey: nativeXOnly },
      { ...treeInputWithRoot, index: 1 },
    ]);
    expect(standard?.accountMatch).toEqual({ kind: 'inconsistent' });
    expect(named?.accountMatch).toEqual({ kind: 'inconsistent' });
    expect(tweaked?.accountMatch).toEqual({ kind: 'inconsistent' });
    expect(unnamed?.accountMatch).toEqual({ kind: 'none' });
    const [sameKey] = readInputs([witnessInput(plain.script)], {
      accountKeys: { nativeSegwit: nativeSegwitKey, taproot: nativeSegwitKey },
    });
    expect(sameKey?.accountMatch).toMatchObject({ kind: 'taproot', keyPath: 'standard' });
  });

  test('reads an account-key tree without a merkle root by its proven leaf', () => {
    const soleScript = btc.p2tr_pk(taprootXOnly).script;
    const otherScript = btc.p2tr_pk(otherXOnly).script;
    const tree = treeOf(taprootXOnly, soleScript, otherScript);
    const withoutRoot = { ...treeInput(tree), tapMerkleRoot: undefined };
    const unproven = treeOf(taprootXOnly, otherScript);
    const [rooted, rootless, unnamed, unprovenRootless] = readInputs([
      treeInput(tree),
      { ...withoutRoot, index: 1 },
      { ...withoutRoot, index: 2, tapInternalKey: undefined },
      { ...treeInput(unproven), index: 3, tapMerkleRoot: undefined },
    ]);
    const leaves = [expect.objectContaining({ control: 'sole' })];
    expect(rooted?.accountMatch).toMatchObject({ kind: 'taproot', keyPath: 'tweaked', leaves });
    expect(rootless?.accountMatch).toEqual({
      kind: 'taproot',
      keyPath: 'none',
      hasInternalKey: true,
      leaves,
      signingKey: 'taproot',
    });
    expect(unnamed?.accountMatch).toMatchObject({ kind: 'taproot', keyPath: 'none', leaves });
    expect(unprovenRootless?.accountMatch).toEqual({ kind: 'inconsistent' });
  });

  test('accepts a redeem or witness script only when the spent script commits to it', () => {
    const otherKey = Uint8Array.from([2, ...otherXOnly]);
    const ownWitness = btc.p2pk(nativeSegwitKey);
    const otherWitness = btc.p2pk(otherKey);
    const nested = btc.p2wsh(ownWitness, network);
    const spends: [Uint8Array, Partial<InputUpdate>][] = [
      [btc.p2sh(accountWpkh, network).script, { redeemScript: accountWpkh.script }],
      [btc.p2sh(otherWpkh, network).script, { redeemScript: accountWpkh.script }],
      [btc.p2wsh(ownWitness, network).script, { witnessScript: ownWitness.script }],
      [btc.p2wsh(otherWitness, network).script, { witnessScript: ownWitness.script }],
      [
        btc.p2sh(nested, network).script,
        { redeemScript: nested.script, witnessScript: ownWitness.script },
      ],
      [
        btc.p2sh(nested, network).script,
        { redeemScript: nested.script, witnessScript: otherWitness.script },
      ],
      [btc.p2sh(nested, network).script, { witnessScript: ownWitness.script }],
    ];
    const inputs = readInputs(
      spends.map(([script, fields], index) => ({ ...witnessInput(script), index, ...fields }))
    );
    expect(inputs.map(input => input.hasConsistentScripts)).toEqual([
      true,
      false,
      true,
      false,
      true,
      false,
      false,
    ]);
  });

  test('rejects required lock times that conflict', () => {
    const inputs = [
      { ...witnessInput(accountWpkh.script), requiredTimeLocktime: 600_000_000 },
      { ...witnessInput(accountWpkh.script, 50_000n, secondTxid), requiredHeightLocktime: 800_000 },
    ];
    expect(failureOf(makePsbt({ inputs, psbtVersion: 2 }))).toEqual('conflicting-lock-time');
  });

  test.each([
    ['an x-only native segwit key', { nativeSegwit: taprootXOnly, taproot: null }],
    [
      'a taproot key with an unknown prefix',
      { nativeSegwit: null, taproot: hexToBytes(`05${'11'.repeat(32)}`) },
    ],
  ])('rejects %s', (_, keys) => {
    const psbt = makePsbt({ inputs: [witnessInput(accountWpkh.script)] });
    expect(failureOf(psbt, { accountKeys: keys })).toEqual('invalid-account-key');
  });

  test('rejects previous transactions that do not parse', () => {
    const psbt = makePsbt({ inputs: [witnessInput(accountWpkh.script)] });
    const previous = previousTransaction(accountWpkh.script);
    expect(failureOf(psbt, { previousTransactions: [previous.raw] })).toBeNull();
    expect(failureOf(psbt, { previousTransactions: [new Uint8Array()] })).toEqual(
      'invalid-previous-transactions'
    );
  });
});

describe('reader limits', () => {
  const limitTimeout = 30_000;
  const largestPsbtBytes = 4 * 1024 * 1024;
  const leafTree = treeOf(otherXOnly, btc.p2tr_pk(taprootXOnly).script);
  const smallPsbt = makePsbt({ inputs: [witnessInput(accountWpkh.script)] });
  const smallPrevious = previousTransaction(accountWpkh.script);

  function failureWithPrevious(previousTransactions: Uint8Array[]) {
    return failureOf(smallPsbt, { previousTransactions });
  }

  type Failures = (PsbtApprovalFactsFailure | null)[];

  function aroundInputLimit(limit: number, fields: Partial<InputUpdate> = {}): Failures {
    const transaction = transactionWithInputs(limit, fields);
    const atLimit = failureOf(transaction.toPSBT());
    addNumberedInput(transaction, limit, fields);
    return [atLimit, failureOf(transaction.toPSBT())];
  }

  function around(limit: number, failureAt: (count: number) => Failures[number]): Failures {
    return [failureAt(limit), failureAt(limit + 1)];
  }

  interface Limit {
    name: string;
    reason: PsbtApprovalFactsFailure;
    failuresAround(): Failures;
  }

  const limits: Limit[] = [
    {
      name: '4,000 inputs',
      reason: 'psbt-too-complex',
      failuresAround() {
        return aroundInputLimit(4_000);
      },
    },
    {
      name: '4,000 outputs',
      reason: 'psbt-too-complex',
      failuresAround() {
        return around(4_000, count => failureOf(psbtWithOutputs(count)));
      },
    },
    {
      name: '256 taproot leaves',
      reason: 'psbt-too-complex',
      failuresAround() {
        return aroundInputLimit(256, treeInput(leafTree));
      },
    },
    {
      name: '2,000 entries keyed by a public key',
      reason: 'psbt-too-complex',
      failuresAround() {
        return around(2_000, count => failureOf(psbtWithSignatures(count)));
      },
    },
    {
      name: 'the largest psbt',
      reason: 'psbt-too-large',
      failuresAround() {
        return around(largestPsbtBytes, count => {
          const psbt = sizedPsbt(count);
          expect(psbt.length).toEqual(count);
          return failureOf(psbt);
        });
      },
    },
    {
      name: '1,000 previous transactions',
      reason: 'invalid-previous-transactions',
      failuresAround() {
        return around(1_000, count =>
          failureWithPrevious(Array.from({ length: count }, () => smallPrevious.raw))
        );
      },
    },
    {
      name: 'a previous transaction of 4,000,000 bytes',
      reason: 'invalid-previous-transactions',
      failuresAround() {
        return around(4_000_000, count => {
          const { raw } = sizedPreviousTransaction(count);
          expect(raw.length).toEqual(count);
          return failureWithPrevious([raw]);
        });
      },
    },
    {
      name: 'previous transactions of 8,000,000 bytes in all',
      reason: 'invalid-previous-transactions',
      failuresAround() {
        const third = 3_000_000;
        const first = sizedPreviousTransaction(third, 1).raw;
        const second = sizedPreviousTransaction(third, 2).raw;
        return around(8_000_000, count =>
          failureWithPrevious([
            first,
            second,
            sizedPreviousTransaction(count - third - third, 3).raw,
          ])
        );
      },
    },
  ];

  test.each(limits)(
    'accepts $name and refuses one more',
    ({ reason, failuresAround }) => {
      expect(failuresAround()).toEqual([null, reason]);
    },
    limitTimeout
  );
});

describe('generated psbts', () => {
  test('are read exactly as they were built, whatever the psbt version', () => {
    fc.assert(
      fc.property(readerDrafts(), fc.gen(), (draft, gen) => {
        const { reading, psbt, otherVersionPsbt, previousTransactions } = buildReaderCase(draft);
        const result = read(psbt, { previousTransactions });
        expect(result).toEqual({ ok: true, reading });
        expect(read(otherVersionPsbt, { previousTransactions })).toEqual(result);
        const repeated = gen(
          fc.shuffledSubarray,
          [...previousTransactions, ...previousTransactions],
          {
            minLength: previousTransactions.length * 2,
          }
        );
        expect(read(psbt, { previousTransactions: repeated })).toEqual(result);
      }),
      { numRuns: 150 }
    );
  });

  test('never throw and always give a typed result when damaged', () => {
    const failures: Record<PsbtApprovalFactsFailure, boolean> = {
      'undecodable-psbt': true,
      'psbt-too-large': true,
      'invalid-account-key': true,
      'psbt-too-complex': true,
      'conflicting-lock-time': true,
      'invalid-previous-transactions': true,
      'internal-error': false,
    };
    function expectTyped(psbt: Uint8Array, previousTransactions: Uint8Array[]) {
      const result = read(psbt, { previousTransactions });
      if (!result.ok) expect(failures[result.reason]).toEqual(true);
      else expect(result.reading.inputs.length).toBeGreaterThanOrEqual(0);
    }
    const damages = fc.array(fc.tuple(fc.nat(), fc.nat(255)), { minLength: 1, maxLength: 3 });
    fc.assert(
      fc.property(
        readerDrafts(),
        damages,
        fc.nat(3),
        fc.uint8Array({ maxLength: 200 }),
        (draft, damage, cut, noise) => {
          const { psbt, previousTransactions } = buildReaderCase(draft);
          const damaged = Uint8Array.from(psbt);
          damage.forEach(([at, byte]) => {
            damaged[at % damaged.length] = byte;
          });
          expectTyped(damaged.slice(0, damaged.length - cut), []);
          expectTyped(noise, previousTransactions);
          expectTyped(psbt, [noise]);
        }
      ),
      { numRuns: 100 }
    );
  });
});
