import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { tapLeafHash } from '@scure/btc-signer/payment';
import { describe, expect, test } from 'vitest';

import { maxPsbtApprovalBytes, readPsbtForApproval } from './psbt-approval-reading';
import type { ReadPsbtForApprovalArgs } from './psbt-approval-reading.types';

const network = btc.TEST_NETWORK;
const nativeSegwitKey = hexToBytes(
  '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
);
const taprootKey = hexToBytes('02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5');
const otherKey = hexToBytes('02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9');
const taprootXOnly = taprootKey.slice(1);
const otherXOnly = otherKey.slice(1);
const accountWpkh = btc.p2wpkh(nativeSegwitKey, network);
const accountTaproot = btc.p2tr(taprootXOnly, undefined, network);
const otherWpkh = btc.p2wpkh(otherKey, network);
const otherTaproot = btc.p2tr(otherXOnly, undefined, network);
const accountKeys = { nativeSegwit: nativeSegwitKey, taproot: taprootKey };
const firstTxid = 'aa'.repeat(32);
const secondTxid = 'bb'.repeat(32);

type InputUpdate = Parameters<btc.Transaction['addInput']>[0];
type TaprootOutput = ReturnType<typeof btc.p2tr>;

interface PsbtShape {
  inputs: InputUpdate[];
  outputs?: Uint8Array[];
  psbtVersion?: number;
}

function makePsbt({ inputs, outputs = [otherWpkh.script], psbtVersion }: PsbtShape) {
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
  });
  outputs.forEach(script => transaction.addOutput({ script, amount: 1_000n }));
  inputs.forEach(input => transaction.addInput(input));
  return transaction.toPSBT(psbtVersion);
}

function witnessInput(script: Uint8Array, amount = 50_000n, txid = firstTxid): InputUpdate {
  return { txid, index: 0, witnessUtxo: { script, amount } };
}

function previousTransaction(script: Uint8Array, amount = 50_000n) {
  const raw = btc.RawTx.encode({
    version: 2,
    segwitFlag: false,
    inputs: [
      {
        txid: hexToBytes(secondTxid),
        index: 0,
        finalScriptSig: new Uint8Array([0x51]),
        sequence: 0,
      },
    ],
    outputs: [{ script, amount }],
    lockTime: 0,
  });
  return { raw, txid: btc.Transaction.fromRaw(raw).id };
}

function treeInput(tree: TaprootOutput): InputUpdate {
  return {
    ...witnessInput(tree.script),
    tapInternalKey: tree.tapInternalKey,
    tapMerkleRoot: tree.tapMerkleRoot,
    tapLeafScript: tree.tapLeafScript,
  };
}

function treeOf(internalKey: Uint8Array, ...scripts: Uint8Array[]) {
  return btc.p2tr(
    internalKey,
    scripts.map(script => ({ script })),
    network,
    true
  );
}

function read(psbt: Uint8Array, args: Partial<ReadPsbtForApprovalArgs> = {}) {
  return readPsbtForApproval({ psbt, network: 'testnet', accountKeys, ...args });
}

function readInputs(inputs: InputUpdate[], args: Partial<ReadPsbtForApprovalArgs> = {}) {
  const result = read(makePsbt({ inputs }), args);
  if (!result.ok) throw new Error(`expected a reading, got ${result.reason}`);
  return result.reading.inputs;
}

function failureOf(psbt: Uint8Array, args: Partial<ReadPsbtForApprovalArgs> = {}) {
  const result = read(psbt, args);
  return result.ok ? null : result.reason;
}

describe(readPsbtForApproval.name, () => {
  test('fails without throwing when the arguments cannot be read', () => {
    const args: ReadPsbtForApprovalArgs = {
      psbt: new Uint8Array(),
      network: 'testnet',
      get accountKeys(): ReadPsbtForApprovalArgs['accountKeys'] {
        throw new Error('read');
      },
    };
    expect(readPsbtForApproval(args)).toEqual({ ok: false, reason: 'internal-error' });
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

  test('reads a previous output from a witness utxo, a previous transaction or a supplied one', () => {
    const previous = previousTransaction(accountWpkh.script);
    const proven = { txid: previous.txid, index: 0, nonWitnessUtxo: previous.raw };
    const [claimed, embedded] = readInputs([witnessInput(accountWpkh.script), proven]);
    expect(claimed?.prevout).toEqual({
      scriptHex: bytesToHex(accountWpkh.script),
      destination: { kind: 'address', type: 'p2wpkh', address: accountWpkh.address },
      accountScript: 'native-segwit',
      amount: 50_000n,
      source: 'witness-utxo',
      matchesOutpoint: true,
    });
    expect(embedded?.prevout).toMatchObject({ source: 'previous-transaction', amount: 50_000n });
    const [supplied] = readInputs([{ txid: previous.txid, index: 0 }], {
      previousTransactions: [previous.raw],
    });
    expect(supplied).toMatchObject({
      hasUtxoData: false,
      prevout: { source: 'previous-transaction', matchesOutpoint: true },
      accountMatch: { kind: 'native-segwit' },
    });
    expect(readInputs([{ txid: firstTxid, index: 0 }])[0]?.prevout).toBeNull();
  });

  test('flags a previous transaction that is not the one the input spends', () => {
    const previous = previousTransaction(accountWpkh.script);
    const psbt = bytesToHex(
      makePsbt({ inputs: [{ txid: previous.txid, index: 0, nonWitnessUtxo: previous.raw }] })
    );
    const serializedTxid = bytesToHex(hexToBytes(previous.txid).reverse());
    const result = read(hexToBytes(psbt.replace(serializedTxid, firstTxid)));
    expect(result.ok && result.reading.inputs[0]?.prevout?.matchesOutpoint).toEqual(false);
  });

  test('flags a witness utxo that disagrees with the previous transaction', () => {
    const previous = previousTransaction(accountWpkh.script);
    function claim(script: Uint8Array, amount: bigint) {
      const [input] = readInputs([witnessInput(script, amount, previous.txid)], {
        previousTransactions: [previous.raw],
      });
      return input?.prevout?.matchesOutpoint;
    }
    expect(claim(accountWpkh.script, 50_000n)).toEqual(true);
    expect(claim(accountWpkh.script, 40_000n)).toEqual(false);
    expect(claim(otherWpkh.script, 50_000n)).toEqual(false);
  });

  test('matches account scripts and classes the taproot key path', () => {
    const tweaked = treeOf(taprootXOnly, btc.p2tr_pk(otherXOnly).script);
    const [native, standard, tree, foreign] = readInputs([
      witnessInput(accountWpkh.script),
      { ...witnessInput(accountTaproot.script), tapInternalKey: taprootXOnly },
      { ...witnessInput(tweaked.script), tapMerkleRoot: tweaked.tapMerkleRoot },
      witnessInput(otherWpkh.script),
    ]);
    expect(native?.accountMatch).toEqual({ kind: 'native-segwit' });
    expect(standard?.accountMatch).toEqual({
      kind: 'taproot',
      keyPath: 'standard',
      hasInternalKey: true,
      leaves: [],
    });
    expect(tree?.accountMatch).toMatchObject({ keyPath: 'tweaked', hasInternalKey: false });
    expect(foreign?.accountMatch).toEqual({ kind: 'none' });
    const [wrongKey] = readInputs([
      { ...witnessInput(accountTaproot.script), tapInternalKey: otherXOnly },
    ]);
    expect(wrongKey?.accountMatch).toEqual({ kind: 'inconsistent' });
  });

  test('lists every leaf that holds the account taproot key', () => {
    const sole = btc.p2tr_pk(taprootXOnly).script;
    const branch = btc.Script.encode(['IF', taprootXOnly, 'ELSE', otherXOnly, 'ENDIF', 'CHECKSIG']);
    const data = btc.Script.encode([taprootXOnly, 'DROP', otherXOnly, 'CHECKSIG']);
    const foreign = btc.p2tr_pk(otherXOnly).script;
    const [input] = readInputs([treeInput(treeOf(otherXOnly, sole, branch, data, foreign))]);
    const match = input?.accountMatch;
    expect(match).toMatchObject({ kind: 'taproot', keyPath: 'none', hasInternalKey: true });
    const leaves = match?.kind === 'taproot' ? match.leaves : [];
    expect(leaves.map(leaf => [leaf.scriptHex, leaf.control]).sort()).toEqual(
      [
        [bytesToHex(sole), 'sole'],
        [bytesToHex(branch), 'joint'],
        [bytesToHex(data), 'joint'],
      ].sort()
    );
    expect(leaves.find(leaf => leaf.control === 'sole')).toMatchObject({
      leafVersion: 0xc0,
      leafHash: bytesToHex(tapLeafHash(sole)),
      scriptBytes: sole.length,
    });
  });

  test('marks a leaf holding the native segwit key as inconsistent', () => {
    const leaf = btc.p2tr_pk(nativeSegwitKey.slice(1)).script;
    const tree = treeOf(otherXOnly, btc.p2tr_pk(taprootXOnly).script, leaf);
    expect(readInputs([treeInput(tree)])[0]?.accountMatch).toEqual({ kind: 'inconsistent' });
    const [withoutTaprootKey] = readInputs([treeInput(tree)], {
      accountKeys: { nativeSegwit: nativeSegwitKey, taproot: null },
    });
    expect(withoutTaprootKey?.accountMatch).toEqual({ kind: 'inconsistent' });
  });

  test('marks a leaf the spent output does not commit to as inconsistent', () => {
    const tree = treeOf(otherXOnly, btc.p2tr_pk(taprootXOnly).script);
    const [input] = readInputs([
      { ...treeInput(tree), witnessUtxo: { script: otherTaproot.script, amount: 50_000n } },
    ]);
    expect(input?.accountMatch).toEqual({ kind: 'inconsistent' });
  });

  test('refuses more taproot leaves than it will verify', () => {
    const tree = treeOf(otherXOnly, btc.p2tr_pk(taprootXOnly).script);
    const inputs = Array.from({ length: 257 }, (_, index) => ({ ...treeInput(tree), index }));
    expect(failureOf(makePsbt({ inputs }))).toEqual('psbt-too-complex');
    expect(failureOf(makePsbt({ inputs: inputs.slice(1) }))).toBeNull();
  });

  test('reports whether an input is unsigned, signed or finalized', () => {
    const signature: [Uint8Array, Uint8Array] = [nativeSegwitKey, new Uint8Array(71).fill(1)];
    const transaction = btc.Transaction.fromPSBT(
      makePsbt({
        inputs: [
          witnessInput(accountWpkh.script),
          witnessInput(accountWpkh.script, 50_000n, secondTxid),
          { ...witnessInput(accountWpkh.script), index: 1 },
        ],
      })
    );
    transaction.updateInput(1, { partialSig: [signature] }, true);
    transaction.updateInput(2, { finalScriptWitness: [new Uint8Array([1])] }, true);
    const result = read(transaction.toPSBT());
    expect(result.ok && result.reading.inputs.map(input => input.status)).toEqual([
      'unsigned',
      'signed',
      'finalized',
    ]);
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

  test('refuses more than 2,000 entries keyed by a public key', () => {
    const signature = new Uint8Array(71).fill(1);
    const derivation = { fingerprint: 1, path: [0, 1] };
    const transaction = new btc.Transaction({ allowUnknownOutputs: true });
    function addSignedInput(index: number) {
      transaction.addInput(
        { ...witnessInput(otherWpkh.script), index, partialSig: [[otherKey, signature]] },
        true
      );
    }
    const half = 1_000;
    Array.from({ length: half }).forEach(() =>
      transaction.addOutput({
        script: otherWpkh.script,
        amount: 1_000n,
        bip32Derivation: [[otherKey, derivation]],
      })
    );
    Array.from({ length: half }).forEach((_, index) => addSignedInput(index));
    expect(failureOf(transaction.toPSBT())).toBeNull();
    addSignedInput(half);
    expect(failureOf(transaction.toPSBT())).toEqual('psbt-too-complex');
  }, 30_000);

  test('reads a multisig input that carries a few public keys', () => {
    const keys = [nativeSegwitKey, taprootKey, otherKey];
    const multisig = btc.p2wsh(btc.p2ms(2, keys), network);
    const derivations = keys.map(
      (key, index): [Uint8Array, { fingerprint: number; path: number[] }] => [
        key,
        { fingerprint: index, path: [0, index] },
      ]
    );
    const transaction = new btc.Transaction();
    transaction.addOutput({
      script: multisig.script,
      amount: 1_000n,
      bip32Derivation: derivations,
    });
    transaction.addInput({
      ...witnessInput(multisig.script),
      witnessScript: multisig.witnessScript,
      bip32Derivation: derivations,
      partialSig: [[otherKey, new Uint8Array(71).fill(1)]],
    });
    [0, 2].forEach(psbtVersion => {
      const result = read(transaction.toPSBT(psbtVersion));
      expect(result.ok && result.reading.inputs[0]).toMatchObject({
        status: 'signed',
        hasUtxoData: true,
        accountMatch: { kind: 'none' },
      });
    });
  });

  test('rejects required lock times that conflict', () => {
    const inputs = [
      { ...witnessInput(accountWpkh.script), requiredTimeLocktime: 600_000_000 },
      { ...witnessInput(accountWpkh.script, 50_000n, secondTxid), requiredHeightLocktime: 800_000 },
    ];
    expect(failureOf(makePsbt({ inputs, psbtVersion: 2 }))).toEqual('conflicting-lock-time');
  });

  test('rejects a psbt it cannot decode, with extra maps or over the size limit', () => {
    const psbt = makePsbt({ inputs: [witnessInput(accountWpkh.script)] });
    expect(failureOf(psbt)).toBeNull();
    expect(failureOf(new Uint8Array([1, 2, 3]))).toEqual('undecodable-psbt');
    expect(failureOf(new Uint8Array([...psbt, 0]))).toEqual('undecodable-psbt');
    expect(failureOf(new Uint8Array(maxPsbtApprovalBytes + 1))).toEqual('psbt-too-large');
  });

  test('rejects more than 4,000 inputs or outputs', () => {
    const inputs = Array.from({ length: 4_001 }, (_, index) => ({
      ...witnessInput(otherWpkh.script),
      index,
    }));
    expect(failureOf(makePsbt({ inputs }))).toEqual('psbt-too-complex');
    expect(failureOf(makePsbt({ inputs: inputs.slice(1) }))).toBeNull();
    const outputs = Array.from({ length: 4_001 }, () => otherWpkh.script);
    expect(failureOf(makePsbt({ inputs: inputs.slice(0, 1), outputs }))).toEqual(
      'psbt-too-complex'
    );
  });

  test.each([
    ['an x-only native segwit key', { nativeSegwit: taprootXOnly, taproot: null }],
    [
      'a native segwit key off the curve',
      { nativeSegwit: hexToBytes(`02${'ff'.repeat(32)}`), taproot: null },
    ],
    [
      'a taproot key with an unknown prefix',
      { nativeSegwit: null, taproot: hexToBytes(`05${'11'.repeat(32)}`) },
    ],
    ['an empty taproot key', { nativeSegwit: null, taproot: new Uint8Array() }],
  ])('rejects %s', (_, keys) => {
    const psbt = makePsbt({ inputs: [witnessInput(accountWpkh.script)] });
    expect(failureOf(psbt, { accountKeys: keys })).toEqual('invalid-account-key');
  });

  test('rejects previous transactions that do not parse or are too many', () => {
    const psbt = makePsbt({ inputs: [witnessInput(accountWpkh.script)] });
    const previous = previousTransaction(accountWpkh.script);
    function failureWith(previousTransactions: Uint8Array[]) {
      return failureOf(psbt, { previousTransactions });
    }
    expect(failureWith([previous.raw])).toBeNull();
    expect(failureWith([new Uint8Array()])).toEqual('invalid-previous-transactions');
    expect(failureWith([new Uint8Array(4_000_001)])).toEqual('invalid-previous-transactions');
    expect(failureWith(Array.from({ length: 1_001 }, () => previous.raw))).toEqual(
      'invalid-previous-transactions'
    );
  });
});
