import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { ProjectivePoint } from '@noble/secp256k1';
import * as btc from '@scure/btc-signer';
import { tapLeafHash } from '@scure/btc-signer/payment';
import fc from 'fast-check';

import { readPsbtFacts } from './psbt-approval-facts';
import type {
  PsbtApprovalAccountMatch,
  PsbtApprovalAccountScript,
  PsbtApprovalDestination,
  PsbtApprovalFacts,
  PsbtApprovalInputReading,
  PsbtApprovalInputStatus,
  PsbtApprovalLeaf,
  PsbtApprovalOutputReading,
  PsbtApprovalPrevout,
  ReadPsbtFactsArgs,
} from './psbt-approval-reading.types';

export const network = btc.TEST_NETWORK;
export const nativeSegwitKey = hexToBytes(
  '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798'
);
const taprootKey = hexToBytes('02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5');
const otherKey = hexToBytes('02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9');
export const taprootXOnly = taprootKey.slice(1);
export const otherXOnly = otherKey.slice(1);
export const accountWpkh = btc.p2wpkh(nativeSegwitKey, network);
export const accountTaproot = btc.p2tr(taprootXOnly, undefined, network);
export const otherWpkh = btc.p2wpkh(otherKey, network);
const otherTaproot = btc.p2tr(otherXOnly, undefined, network);
const accountKeys = { nativeSegwit: nativeSegwitKey, taproot: taprootKey };
const firstTxid = 'aa'.repeat(32);
export const secondTxid = 'bb'.repeat(32);

const accountWrapped = btc.p2sh(accountWpkh, network);
const otherLegacy = btc.p2pkh(otherKey, network);

function privateKeyOf(scalar: number) {
  const key = new Uint8Array(32);
  key[key.length - 1] = scalar;
  return key;
}

export type InputUpdate = Parameters<btc.Transaction['addInput']>[0];
export type TaprootOutput = ReturnType<typeof btc.p2tr>;

interface PsbtShape {
  inputs: InputUpdate[];
  outputs?: Uint8Array[];
  psbtVersion?: number;
}

export function makePsbt({ inputs, outputs = [otherWpkh.script], psbtVersion }: PsbtShape) {
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
  });
  outputs.forEach(script => transaction.addOutput({ script, amount: 1_000n }));
  inputs.forEach(input => transaction.addInput(input));
  return transaction.toPSBT(psbtVersion);
}

export function witnessInput(script: Uint8Array, amount = 50_000n, txid = firstTxid): InputUpdate {
  return { txid, index: 0, witnessUtxo: { script, amount } };
}

interface PreviousTransaction {
  raw: Uint8Array;
  txid: string;
}

function toTransactionId(raw: Uint8Array) {
  return bytesToHex(sha256(sha256(raw)).reverse());
}

export function previousTransaction(
  script: Uint8Array,
  amount = 50_000n,
  salt = 0,
  padding = 0
): PreviousTransaction {
  const padded = padding > 0 ? [{ script: new Uint8Array(padding).fill(0x6a), amount: 0n }] : [];
  const raw = btc.RawTx.encode({
    version: 2,
    segwitFlag: false,
    inputs: [
      {
        txid: hexToBytes(secondTxid),
        index: salt,
        finalScriptSig: new Uint8Array([0x51]),
        sequence: 0,
      },
    ],
    outputs: [{ script, amount }, ...padded],
    lockTime: 0,
  });
  return { raw, txid: toTransactionId(raw) };
}

export function read(psbt: Uint8Array, args: Partial<ReadPsbtFactsArgs> = {}) {
  return readPsbtFacts({ psbt, network: 'testnet', accountKeys, ...args });
}

export function failureOf(psbt: Uint8Array, args: Partial<ReadPsbtFactsArgs> = {}) {
  const result = read(psbt, args);
  return result.ok ? null : result.reason;
}

const largePadding = 100_000;

export function sizedPreviousTransaction(bytes: number, salt = 0) {
  const base = previousTransaction(otherWpkh.script, 50_000n, salt, largePadding);
  const padding = largePadding + bytes - base.raw.length;
  return previousTransaction(otherWpkh.script, 50_000n, salt, padding);
}

function psbtSpending(previous: PreviousTransaction) {
  return makePsbt({ inputs: [{ txid: previous.txid, index: 0, nonWitnessUtxo: previous.raw }] });
}

export function sizedPsbt(bytes: number) {
  const base = sizedPreviousTransaction(largePadding);
  const growth = bytes - psbtSpending(base).length;
  return psbtSpending(sizedPreviousTransaction(largePadding + growth));
}

export function addNumberedInput(
  transaction: btc.Transaction,
  index: number,
  fields: Partial<InputUpdate> = {}
) {
  transaction.addInput({ ...witnessInput(otherWpkh.script), index, ...fields }, true);
}

export function transactionWithInputs(count: number, fields: Partial<InputUpdate> = {}) {
  const transaction = new btc.Transaction({ allowUnknownOutputs: true });
  transaction.addOutput({ script: otherWpkh.script, amount: 1_000n });
  Array.from({ length: count }).forEach((_, index) => addNumberedInput(transaction, index, fields));
  return transaction;
}

export function psbtWithSignatures(count: number) {
  const signature = new Uint8Array(71).fill(1);
  const keys = Array.from({ length: count }).reduce<ProjectivePoint[]>(
    points => [...points, (points.at(-1) ?? ProjectivePoint.ZERO).add(ProjectivePoint.BASE)],
    []
  );
  const partialSig = keys.map((key): [Uint8Array, Uint8Array] => [key.toRawBytes(true), signature]);
  const transaction = new btc.Transaction({ allowUnknownOutputs: true });
  transaction.addOutput({ script: otherWpkh.script, amount: 1_000n });
  transaction.addInput({ ...witnessInput(otherWpkh.script), partialSig }, true);
  return transaction.toPSBT();
}

export function psbtWithOutputs(count: number) {
  return makePsbt({
    inputs: [witnessInput(otherWpkh.script)],
    outputs: Array.from({ length: count }, () => otherWpkh.script),
  });
}

export function treeOf(internalKey: Uint8Array, ...scripts: Uint8Array[]) {
  return btc.p2tr(
    internalKey,
    scripts.map(script => ({ script })),
    network,
    true
  );
}

const nativeXOnly = nativeSegwitKey.slice(1);
const soleScript = btc.p2tr_pk(taprootXOnly).script;
const jointScript = btc.Script.encode([
  'IF',
  taprootXOnly,
  'ELSE',
  otherXOnly,
  'ENDIF',
  'CHECKSIG',
]);
const nativeSoleScript = btc.p2tr_pk(nativeXOnly).script;
const nativeJointScript = btc.Script.encode([
  10,
  'CHECKSEQUENCEVERIFY',
  'DROP',
  nativeXOnly,
  'CHECKSIG',
]);
const bothKeysScript = btc.Script.encode([taprootXOnly, 'CHECKSIGVERIFY', nativeXOnly, 'CHECKSIG']);
const trees = {
  tweakedTree: treeOf(taprootXOnly, btc.p2tr_pk(otherXOnly).script),
  soleTree: treeOf(otherXOnly, soleScript, btc.p2tr_pk(otherXOnly).script),
  nativeLeafTree: treeOf(otherXOnly, soleScript, nativeSoleScript),
  bothKeysLeafTree: treeOf(otherXOnly, bothKeysScript),
  nativeSoleTree: treeOf(otherXOnly, nativeSoleScript, btc.p2tr_pk(otherXOnly).script),
  nativeJointTree: treeOf(otherXOnly, nativeJointScript),
  jointTree: treeOf(otherXOnly, jointScript),
};
const leafScripts: Partial<Record<string, Uint8Array>> = {
  soleTree: soleScript,
  jointTree: jointScript,
  nativeSoleTree: nativeSoleScript,
  nativeJointTree: nativeJointScript,
};
const treesByKind: Partial<Record<string, ReturnType<typeof treeOf>>> = trees;
const soleLeafKinds = new Set<string>(['soleTree', 'nativeSoleTree']);
const nativeLeafKinds = new Set<string>(['nativeSoleTree', 'nativeJointTree']);
const payments = {
  accountWpkh,
  accountTaproot,
  accountWrapped,
  otherWpkh,
  otherTaproot,
  otherLegacy,
  nativeKeyTaproot: btc.p2tr(nativeXOnly, undefined, network),
  strayLeaf: otherTaproot,
  offCurveLeaf: otherTaproot,
  ...trees,
};
type ReaderKind = keyof typeof payments;
type InternalKey = 'none' | 'own' | 'other';

const addressTypes: Record<ReaderKind, 'p2wpkh' | 'p2tr' | 'p2sh' | 'p2pkh'> = {
  accountWpkh: 'p2wpkh',
  accountTaproot: 'p2tr',
  accountWrapped: 'p2sh',
  otherWpkh: 'p2wpkh',
  otherTaproot: 'p2tr',
  otherLegacy: 'p2pkh',
  nativeKeyTaproot: 'p2tr',
  strayLeaf: 'p2tr',
  offCurveLeaf: 'p2tr',
  nativeLeafTree: 'p2tr',
  bothKeysLeafTree: 'p2tr',
  nativeSoleTree: 'p2tr',
  nativeJointTree: 'p2tr',
  tweakedTree: 'p2tr',
  soleTree: 'p2tr',
  jointTree: 'p2tr',
};
const accountScripts: Partial<Record<ReaderKind, PsbtApprovalAccountScript>> = {
  accountWpkh: 'native-segwit',
  accountTaproot: 'taproot',
  accountWrapped: 'nested-segwit',
};
const privateKeys: Partial<Record<ReaderKind, Uint8Array>> = {
  accountWpkh: privateKeyOf(1),
  otherWpkh: privateKeyOf(3),
};
const publicKeys: Partial<Record<ReaderKind, Uint8Array>> = {
  accountWpkh: nativeSegwitKey,
  accountWrapped: nativeSegwitKey,
  otherWpkh: otherKey,
  otherLegacy: otherKey,
};
const nonWitnessKinds = new Set<ReaderKind>(['accountWrapped', 'otherLegacy']);
const sighashTypes = [0x00, 0x01, 0x02, 0x03, 0x81, 0x82, 0x83];
const dummySignature = new Uint8Array(71).fill(1);
const dummyTaprootSignature = new Uint8Array(64).fill(7);
const dummyFinalScript = new Uint8Array([0x51]);
const dataScript = btc.Script.encode(['RETURN', new Uint8Array([1, 2, 3])]);
const bareScript = new Uint8Array([0x51]);

export function readerDrafts() {
  return fc.record({
    inputs: fc.array(
      fc.record({
        kind: fc.constantFrom<ReaderKind>(
          'accountWpkh',
          'accountTaproot',
          'accountWrapped',
          'otherWpkh',
          'otherTaproot',
          'otherLegacy',
          'nativeKeyTaproot',
          'strayLeaf',
          'offCurveLeaf',
          'nativeLeafTree',
          'bothKeysLeafTree',
          'nativeSoleTree',
          'nativeJointTree',
          'tweakedTree',
          'soleTree',
          'jointTree'
        ),
        amount: fc.bigInt(1_000n, 1_000_000n),
        sequence: fc.constantFrom(0xffffffff, 0xfffffffd, 0, 10),
        sighashType: fc.option(fc.constantFrom(...sighashTypes), { freq: 2 }),
        source: fc.constantFrom('witness', 'witness', 'embedded', 'supplied', 'none'),
        claim: fc.constantFrom(
          'honest',
          'honest',
          'wrong-amount',
          'wrong-script',
          'other-outpoint'
        ),
        internalKey: fc.constantFrom<InternalKey>('none', 'own', 'other'),
        hasRedeemScript: fc.boolean(),
        status: fc.constantFrom<PsbtApprovalInputStatus>(
          'unsigned',
          'unsigned',
          'signed',
          'finalized'
        ),
      }),
      { minLength: 1, maxLength: 4 }
    ),
    outputs: fc.array(
      fc.record({
        kind: fc.constantFrom(
          'accountWpkh',
          'accountTaproot',
          'accountWrapped',
          'otherWpkh',
          'otherTaproot',
          'otherLegacy',
          'data',
          'bare'
        ),
        amount: fc.bigInt(0n, 1_000_000n),
      }),
      { minLength: 1, maxLength: 4 }
    ),
    lockTime: fc.constantFrom(0, 800_000, 1_700_000_000),
    psbtVersion: fc.constantFrom(0, 2),
  });
}

type ReaderDraft =
  ReturnType<typeof readerDrafts> extends fc.Arbitrary<infer Draft> ? Draft : never;
type InputDraft = ReaderDraft['inputs'][number];
type OutputDraft = ReaderDraft['outputs'][number];

function destinationOf(kind: ReaderKind): PsbtApprovalDestination {
  return { kind: 'address', type: addressTypes[kind], address: payments[kind].address ?? '' };
}

function leafOf(kind: ReaderKind): PsbtApprovalLeaf | null {
  const script = leafScripts[kind];
  if (!script) return null;
  const entry = treesByKind[kind]?.tapLeafScript?.find(
    ([, leaf]) => bytesToHex(leaf.slice(0, -1)) === bytesToHex(script)
  );
  const [controlBlock] = entry ?? [];
  return {
    scriptHex: bytesToHex(script),
    leafVersion: 0xc0,
    leafHash: bytesToHex(tapLeafHash(script)),
    control: soleLeafKinds.has(kind) ? 'sole' : 'joint',
    scriptBytes: script.length,
    controlBlockBytes: controlBlock ? btc.TaprootControlBlock.encode(controlBlock).length : 0,
  };
}

const offCurveKey = new Uint8Array(32).fill(0xff);

function offCurveLeaves() {
  return trees.soleTree.tapLeafScript?.map(
    ([controlBlock, script]): [typeof controlBlock, Uint8Array] => [
      { ...controlBlock, internalKey: offCurveKey },
      script,
    ]
  );
}

function taprootFields(kind: ReaderKind, internalKey: InternalKey): Partial<InputUpdate> {
  if (addressTypes[kind] !== 'p2tr') return {};
  const keys = {
    none: {},
    own: { tapInternalKey: taprootXOnly },
    other: { tapInternalKey: otherXOnly },
  };
  if (kind === 'offCurveLeaf') return { ...keys[internalKey], tapLeafScript: offCurveLeaves() };
  if (kind === 'strayLeaf')
    return { ...keys[internalKey], tapLeafScript: trees.soleTree.tapLeafScript };
  const tree = treesByKind[kind];
  if (!tree) return keys[internalKey];
  const { tapMerkleRoot, tapLeafScript } = tree;
  if (kind === 'tweakedTree') return { ...keys[internalKey], tapMerkleRoot };
  return { ...keys[internalKey], tapMerkleRoot, tapLeafScript };
}

const inconsistentKinds = new Set<ReaderKind>([
  'nativeKeyTaproot',
  'strayLeaf',
  'offCurveLeaf',
  'nativeLeafTree',
  'bothKeysLeafTree',
]);

function accountMatchOf(kind: ReaderKind, internalKey: InternalKey): PsbtApprovalAccountMatch {
  const hasInternalKey = internalKey !== 'none';
  const leaf = leafOf(kind);
  if (kind === 'accountWpkh') return { kind: 'native-segwit' };
  if (inconsistentKinds.has(kind)) return { kind: 'inconsistent' };
  if (kind === 'accountTaproot')
    return internalKey === 'other'
      ? { kind: 'inconsistent' }
      : { kind: 'taproot', keyPath: 'standard', hasInternalKey, leaves: [], signingKey: 'taproot' };
  if (kind === 'tweakedTree')
    return internalKey === 'other'
      ? { kind: 'none' }
      : { kind: 'taproot', keyPath: 'tweaked', hasInternalKey, leaves: [], signingKey: 'taproot' };
  if (leaf)
    return internalKey === 'own'
      ? { kind: 'inconsistent' }
      : {
          kind: 'taproot',
          keyPath: 'none',
          hasInternalKey,
          leaves: [leaf],
          signingKey: nativeLeafKinds.has(kind) ? 'native-segwit' : 'taproot',
        };
  return kind === 'otherTaproot' && internalKey === 'own'
    ? { kind: 'inconsistent' }
    : { kind: 'none' };
}

function tryUpdate(update: () => unknown) {
  try {
    update();
    return true;
  } catch {
    return false;
  }
}

function applyStatus(
  transaction: btc.Transaction,
  index: number,
  draft: InputDraft,
  isSignable: boolean
) {
  const { kind, status } = draft;
  const privateKey = privateKeys[kind];
  const publicKey = publicKeys[kind];
  if (status === 'signed') {
    if (
      privateKey &&
      isSignable &&
      tryUpdate(() => transaction.signIdx(privateKey, index, sighashTypes))
    )
      return 'signed';
    const signature = publicKey
      ? { partialSig: [[publicKey, dummySignature] satisfies [Uint8Array, Uint8Array]] }
      : { tapKeySig: dummyTaprootSignature };
    return tryUpdate(() => transaction.updateInput(index, signature, true)) ? 'signed' : 'unsigned';
  }
  if (status !== 'finalized') return 'unsigned';
  const final =
    kind === 'otherLegacy'
      ? { finalScriptSig: dummyFinalScript }
      : { finalScriptWitness: [dummyFinalScript] };
  return tryUpdate(() => transaction.updateInput(index, final, true)) ? 'finalized' : 'unsigned';
}

function reversedHex(hex: string) {
  return bytesToHex(hexToBytes(hex).reverse());
}

interface BuiltInput {
  expected: PsbtApprovalInputReading;
  supplied: Uint8Array[];
  isWitnessOnly: boolean;
  moved: { from: string; to: string } | null;
}

function sourceOf({ kind, source }: InputDraft) {
  return kind === 'otherLegacy' && source === 'witness' ? 'embedded' : source;
}

function addInput(transaction: btc.Transaction, draft: InputDraft, index: number) {
  const { kind, amount, internalKey } = draft;
  const { script } = payments[kind];
  const previous = previousTransaction(script, amount, index + 1);
  const source = sourceOf(draft);
  const sighash = draft.sighashType === null ? {} : { sighashType: draft.sighashType };
  const utxo = {
    witness: { witnessUtxo: { script, amount } },
    embedded: { nonWitnessUtxo: previous.raw },
    supplied: {},
    none: {},
  };
  transaction.addInput({
    txid: previous.txid,
    index: 0,
    sequence: draft.sequence,
    ...sighash,
    ...utxo[source],
    ...taprootFields(kind, internalKey),
  });
}

function buildInput(transaction: btc.Transaction, draft: InputDraft, index: number): BuiltInput {
  const { kind, amount, internalKey } = draft;
  const { script } = payments[kind];
  const previous = previousTransaction(script, amount, index + 1);
  const source = sourceOf(draft);
  const hasPrevious = source === 'embedded' || source === 'supplied';
  const lies = {
    'wrong-amount': { script, amount: amount + 1n },
    'wrong-script': {
      script: kind === 'otherWpkh' ? accountWpkh.script : otherWpkh.script,
      amount,
    },
  };
  const lie =
    draft.claim === 'wrong-amount' || draft.claim === 'wrong-script' ? lies[draft.claim] : null;
  const hasLie =
    hasPrevious &&
    lie !== null &&
    tryUpdate(() => transaction.updateInput(index, { witnessUtxo: lie }, true));
  const isMoved = source === 'embedded' && draft.claim === 'other-outpoint';
  const movedTxid = (0xa0 + index).toString(16).repeat(32);
  const hasRedeemScript =
    draft.hasRedeemScript &&
    source !== 'none' &&
    tryUpdate(() => transaction.updateInput(index, { redeemScript: accountWpkh.script }, true));
  const status = applyStatus(transaction, index, draft, source === 'witness' && !hasRedeemScript);
  const prevout: PsbtApprovalPrevout = {
    scriptHex: bytesToHex(script),
    destination: destinationOf(kind),
    accountScript: accountScripts[kind] ?? null,
    amount,
    source: source === 'witness' ? 'witness-utxo' : 'previous-transaction',
    matchesOutpoint: !hasLie && !isMoved,
  };
  return {
    expected: {
      txid: isMoved ? movedTxid : previous.txid,
      vout: 0,
      sequence: draft.sequence,
      prevout: source === 'none' ? null : prevout,
      sighashType: draft.sighashType,
      hasConsistentScripts: !hasRedeemScript || addressTypes[kind] === 'p2sh',
      status,
      hasUtxoData: source === 'witness' || source === 'embedded' || hasLie,
      accountMatch: source === 'none' ? { kind: 'none' } : accountMatchOf(kind, internalKey),
    },
    supplied: source === 'supplied' ? [previous.raw] : [],
    isWitnessOnly: source !== 'none' && !nonWitnessKinds.has(kind),
    moved: isMoved ? { from: previous.txid, to: movedTxid } : null,
  };
}

const outputScripts: Record<OutputDraft['kind'], Uint8Array> = {
  accountWpkh: accountWpkh.script,
  accountTaproot: accountTaproot.script,
  accountWrapped: accountWrapped.script,
  otherWpkh: otherWpkh.script,
  otherTaproot: otherTaproot.script,
  otherLegacy: otherLegacy.script,
  data: dataScript,
  bare: bareScript,
};

function toExpectedOutput({ kind, amount }: OutputDraft): PsbtApprovalOutputReading {
  const destinations: Record<'data' | 'bare', PsbtApprovalDestination> = {
    data: { kind: 'op-return', dataHex: bytesToHex(dataScript.slice(1)) },
    bare: { kind: 'unknown' },
  };
  return {
    scriptHex: bytesToHex(outputScripts[kind]),
    amount,
    destination: kind === 'data' || kind === 'bare' ? destinations[kind] : destinationOf(kind),
    accountScript: kind === 'data' || kind === 'bare' ? null : (accountScripts[kind] ?? null),
  };
}

export function buildReaderCase(draft: ReaderDraft) {
  const { lockTime } = draft;
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
    lockTime,
  });
  draft.outputs.forEach(({ kind, amount }) =>
    transaction.addOutput({ script: outputScripts[kind], amount })
  );
  draft.inputs.forEach((input, index) => addInput(transaction, input, index));
  const built = draft.inputs.map((input, index) => buildInput(transaction, input, index));
  const inputs = built.map(({ expected }) => expected);
  const unsigned = btc.RawTx.encode({
    version: transaction.version,
    segwitFlag: false,
    inputs: inputs.map(input => ({
      txid: hexToBytes(input.txid),
      index: 0,
      finalScriptSig: new Uint8Array(),
      sequence: input.sequence,
    })),
    outputs: draft.outputs.map(({ kind, amount }) => ({ script: outputScripts[kind], amount })),
    lockTime,
  });
  const hasMoved = built.some(({ moved }) => moved !== null);
  function toPsbt(version: number) {
    const hex = built.reduce(
      (psbt, { moved }) => (moved ? psbt.replace(reversedHex(moved.from), moved.to) : psbt),
      bytesToHex(transaction.toPSBT(hasMoved ? 0 : version))
    );
    return hexToBytes(hex);
  }
  const reading: PsbtApprovalFacts = {
    version: transaction.version,
    lockTime,
    transactionId: built.every(input => input.isWitnessOnly) ? toTransactionId(unsigned) : null,
    unsignedSize: unsigned.length,
    accountAddresses: {
      nativeSegwit: accountWpkh.address ?? null,
      taproot: accountTaproot.address ?? null,
    },
    inputs,
    outputs: draft.outputs.map(toExpectedOutput),
  };
  return {
    reading,
    psbt: toPsbt(draft.psbtVersion),
    otherVersionPsbt: toPsbt(draft.psbtVersion === 0 ? 2 : 0),
    previousTransactions: built.flatMap(({ supplied }) => supplied),
  };
}
