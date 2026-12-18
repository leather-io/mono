import * as btc from '@scure/btc-signer';
import { bytesToHex, hexToBytes } from '@stacks/common';
import fc from 'fast-check';

import {
  type PsbtApprovalInputStatus,
  type PsbtApprovalReading,
  type PsbtApprovalReadingContext,
  readPsbtForApproval,
} from '@leather.io/bitcoin';

import type {
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
} from './bitcoin-psbt-approval.types';

export const accountNativeSegwitKey =
  '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798';
const accountTaprootKey = '02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5';
const otherKey = '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9';
const network = btc.TEST_NETWORK;

const accountTaprootXOnly = hexToBytes(accountTaprootKey).slice(1);
const otherXOnly = hexToBytes(otherKey).slice(1);
export const accountWpkh = btc.p2wpkh(hexToBytes(accountNativeSegwitKey), network);
const accountTaproot = btc.p2tr(accountTaprootXOnly, undefined, network);
export const otherWpkh = btc.p2wpkh(hexToBytes(otherKey), network);
const otherTaproot = btc.p2tr(otherXOnly, undefined, network);

const soleLeaf = btc.p2tr_pk(accountTaprootXOnly).script;
const jointLeaf: Uint8Array = btc.Script.encode([
  accountTaprootXOnly,
  'CHECKSIGVERIFY',
  otherXOnly,
  'CHECKSIG',
]);
const soleTree = btc.p2tr(otherXOnly, { script: soleLeaf }, network, true);
const jointTree = btc.p2tr(otherXOnly, { script: jointLeaf }, network, true);

const verifyLeaf = btc.Script.encode([accountTaprootXOnly, 'CHECKSIGVERIFY', 'OP_1']);
const verifyTree = btc.p2tr(otherXOnly, { script: verifyLeaf }, network, true);
const tweakedTree = btc.p2tr(
  accountTaprootXOnly,
  { script: btc.p2tr_pk(otherXOnly).script },
  network,
  true
);
const accountWrapped = btc.p2sh(btc.p2wpkh(hexToBytes(accountNativeSegwitKey), network), network);
const otherWrapped = btc.p2sh(btc.p2wpkh(hexToBytes(otherKey), network), network);
const otherLegacy = btc.p2pkh(hexToBytes(otherKey), network);
const otherScriptHash = btc.p2wsh(btc.p2pk(hexToBytes(otherKey)), network);

export const firstTxid = 'aa'.repeat(32);
const thirdTxid = 'cc'.repeat(32);
export const generousReferenceFeeRate = 1_000;

export const context: BitcoinPsbtApprovalContext = {
  requester: { source: 'external', origin: 'https://app.example', connection: 'connected' },
  signingAccount: { address: accountWpkh.address ?? '', index: 0, signer: 'software' },
  network: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  bitcoinNetwork: 'testnet',
  accountKeys: { nativeSegwit: accountNativeSegwitKey, taproot: accountTaprootKey },
  walletUtxos: [],
  referenceFeeRate: generousReferenceFeeRate,
};

type InputUpdate = Parameters<btc.Transaction['addInput']>[0];
type OutputUpdate = Parameters<btc.Transaction['addOutput']>[0];

interface PsbtShape {
  inputs: InputUpdate[];
  outputs: OutputUpdate[];
  version?: number;
  lockTime?: number;
}

function buildTransaction({ inputs, outputs, version, lockTime }: PsbtShape) {
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
    version,
    lockTime,
  });
  outputs.forEach(output => transaction.addOutput(output));
  inputs.forEach(input => transaction.addInput(input));
  return transaction;
}

export function makePsbt(shape: PsbtShape) {
  return bytesToHex(buildTransaction(shape).toPSBT());
}

export function witnessInput(
  txid: string,
  script: Uint8Array,
  amount: bigint,
  index = 0
): InputUpdate {
  return { txid, index, witnessUtxo: { script, amount } };
}

interface PreviousTransaction {
  raw: Uint8Array;
  txid: string;
}

function previousTransaction(script: Uint8Array, amount: bigint, salt = 0): PreviousTransaction {
  const raw = btc.RawTx.encode({
    version: 2,
    segwitFlag: false,
    inputs: [
      {
        txid: hexToBytes(thirdTxid),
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

interface NonWitnessInput {
  txid: string;
  index: number;
  nonWitnessUtxo: Uint8Array;
}

export function nonWitnessInput(script: Uint8Array, amount: bigint, salt = 0): NonWitnessInput {
  const previous = previousTransaction(script, amount, salt);
  return { txid: previous.txid, index: 0, nonWitnessUtxo: previous.raw };
}

export function payment(script: Uint8Array, amount: bigint): OutputUpdate {
  return { script, amount };
}

type TaprootOutput = ReturnType<typeof btc.p2tr>;

function leafFields(tree: TaprootOutput): Pick<TaprootOutput, 'tapInternalKey' | 'tapLeafScript'> {
  return { tapInternalKey: tree.tapInternalKey, tapLeafScript: tree.tapLeafScript };
}

export function walletUtxo(txid: string, script: Uint8Array, sats: bigint) {
  return { txid, vout: 0, sats, script: bytesToHex(script) };
}

export function blockReasons(approval: BitcoinPsbtApproval) {
  return approval.state.status === 'blocked' ? approval.state.reasons : [];
}

export function warningReasons(approval: BitcoinPsbtApproval) {
  return approval.state.status === 'warned' ? approval.state.reasons : [];
}

type InputKind =
  | 'accountWpkh'
  | 'accountTaproot'
  | 'accountTweaked'
  | 'accountWrapped'
  | 'accountLeaf'
  | 'accountVerifyLeaf'
  | 'shared'
  | 'otherWpkh'
  | 'otherTaproot'
  | 'otherWrapped'
  | 'otherLegacy';

type InputClaim = 'proven' | 'supplied' | 'true' | 'none';

const scriptOf: Record<InputKind, Uint8Array> = {
  accountWpkh: accountWpkh.script,
  accountTaproot: accountTaproot.script,
  accountTweaked: tweakedTree.script,
  accountWrapped: accountWrapped.script,
  accountLeaf: soleTree.script,
  accountVerifyLeaf: verifyTree.script,
  shared: jointTree.script,
  otherWpkh: otherWpkh.script,
  otherTaproot: otherTaproot.script,
  otherWrapped: otherWrapped.script,
  otherLegacy: otherLegacy.script,
};
const outputScriptOf = {
  otherWpkh: otherWpkh.script,
  otherTaproot: otherTaproot.script,
  accountWpkh: accountWpkh.script,
  accountTaproot: accountTaproot.script,
  otherLegacy: otherLegacy.script,
  otherWrapped: otherWrapped.script,
  otherScriptHash: otherScriptHash.script,
  shortData: btc.Script.encode(['RETURN', new Uint8Array([1, 2, 3])]),
  standardData: btc.Script.encode(['RETURN', new Uint8Array(80).fill(0x41)]),
  longData: btc.Script.encode(['RETURN', new Uint8Array(300).fill(0x41)]),
  emptyData: new Uint8Array([0x6a]),
  printableData: new Uint8Array([0x6a, 0x06, 0x1f, 0x20, 0x22, 0x5c, 0x7e, 0x7f]),
  anyoneCanSpend: new Uint8Array([0x51]),
  nonCanonicalAccount: new Uint8Array([0x00, 0x4c, 0x14, ...accountWpkh.script.slice(2)]),
};
const walletKinds = new Set<InputKind>(['accountWpkh', 'accountTaproot']);

export const allSighashTypes = [0x00, 0x01, 0x02, 0x03, 0x81, 0x82, 0x83];

function weighted<const Value>(...choices: [weight: number, value: Value][]): fc.Arbitrary<Value> {
  return fc.oneof(...choices.map(([weight, value]) => ({ weight, arbitrary: fc.constant(value) })));
}

const usualSighashTypes: fc.Arbitrary<number | null> = fc.oneof(
  { weight: 4, arbitrary: fc.constant(null) },
  { weight: 1, arbitrary: fc.constantFrom(...allSighashTypes) }
);

type NetworkId = 'testnet' | 'mainnet';
const accountAddress = accountWpkh.address ?? '';
const otherAddress = otherWpkh.address ?? '';
const networks: Record<NetworkId, BitcoinPsbtApprovalContext['network']> = {
  testnet: { id: 'testnet', name: 'Testnet', mode: 'testnet' },
  mainnet: { id: 'mainnet', name: 'Mainnet', mode: 'mainnet' },
};

export function psbtDrafts(sighashTypes = usualSighashTypes) {
  const inputs = fc.record({
    kind: fc.constantFrom<InputKind>(
      'accountWpkh',
      'accountTaproot',
      'accountWpkh',
      'accountTaproot',
      'accountTweaked',
      'accountLeaf',
      'accountVerifyLeaf',
      'accountWrapped',
      'shared',
      'otherWpkh',
      'otherTaproot',
      'otherWrapped',
      'otherLegacy'
    ),
    amount: fc.oneof(
      { weight: 7, arbitrary: fc.bigInt({ min: 10_000n, max: 210_000n }) },
      { weight: 1, arbitrary: fc.bigInt({ min: 20_000_000n, max: 20_200_000n }) }
    ),
    sequence: fc.constantFrom<number>(0xffffffff, 0xfffffffd, 10, 0x00400010),
    claim: weighted<InputClaim>([16, 'proven'], [10, 'supplied'], [4, 'true'], [1, 'none']),
    sighashType: sighashTypes,
    status: weighted<PsbtApprovalInputStatus>([12, 'unsigned'], [2, 'signed'], [1, 'finalized']),
    inWallet: fc.boolean(),
    asked: weighted([3, true], [1, false]),
  });
  const outputs = fc.record({
    kind: fc.oneof(
      {
        weight: 5,
        arbitrary: fc.constantFrom<keyof typeof outputScriptOf>(
          'otherWpkh',
          'otherTaproot',
          'accountWpkh',
          'accountTaproot'
        ),
      },
      {
        weight: 1,
        arbitrary: fc.constantFrom<keyof typeof outputScriptOf>(
          'otherLegacy',
          'otherWrapped',
          'otherScriptHash',
          'shortData',
          'standardData',
          'longData',
          'emptyData',
          'emptyData',
          'printableData',
          'anyoneCanSpend',
          'nonCanonicalAccount'
        ),
      }
    ),
    amount: fc.oneof(
      { weight: 6, arbitrary: fc.bigInt({ min: 1_000n, max: 101_000n }) },
      { weight: 1, arbitrary: fc.constantFrom(0n, 546n) }
    ),
  });
  return fc.record({
    inputs: fc.array(inputs, { minLength: 1, maxLength: 4 }),
    outputs: fc.array(outputs, { minLength: 1, maxLength: 4 }),
    lockTime: fc.constantFrom<number>(0, 800_000, 1_700_000_000),
    version: fc.constantFrom<number>(2, 1),
    hexForm: fc.constantFrom('plain', 'upper', 'prefixed'),
    signAtIndex: weighted(
      [10, 'omitted'],
      [4, 'listed'],
      [4, 'reversed'],
      [1, 'repeated'],
      [1, 'bare'],
      [1, 'beyond']
    ),
    allowedSighash: fc.option(fc.subarray(allSighashTypes), { nil: undefined }),
    setting: fc.record({
      broadcast: weighted([4, undefined], [1, false], [1, true]),
      signer: weighted<BitcoinPsbtApprovalContext['signingAccount']['signer']>(
        [4, 'software'],
        [1, 'ledger']
      ),
      connection: weighted<'connected' | 'not-connected'>([30, 'connected'], [1, 'not-connected']),
      address: weighted(
        [10, accountAddress],
        [10, accountTaproot.address ?? ''],
        [1, otherAddress]
      ),
      selectedNetwork: weighted<NetworkId>([20, 'testnet'], [1, 'mainnet']),
      requestedNetwork: weighted<NetworkId | undefined>(
        [18, undefined],
        [1, 'testnet'],
        [1, 'mainnet']
      ),
      requestedAccount: weighted([18, undefined], [1, 0], [1, 1]),
      descriptor: weighted([20, undefined], [1, 'wsh(pk(x))']),
    }),
    referenceFeeRate: fc.constantFrom(generousReferenceFeeRate, 100, 1, 0),
  });
}

export const plainSetting: CaseDraft['setting'] = {
  broadcast: undefined,
  signer: 'software',
  connection: 'connected',
  address: accountAddress,
  selectedNetwork: 'testnet',
  requestedNetwork: undefined,
  requestedAccount: undefined,
  descriptor: undefined,
};

export type CaseDraft =
  ReturnType<typeof psbtDrafts> extends fc.Arbitrary<infer Draft> ? Draft : never;
type InputDraft = CaseDraft['inputs'][number];

interface CaseInput extends InputDraft {
  id: string;
  raw: Uint8Array;
}

interface TrueOutput {
  script: Uint8Array;
  amount: bigint;
  isAccount: boolean;
}

function toCaseInput(draft: InputDraft, salt: number): CaseInput {
  const previous = previousTransaction(scriptOf[draft.kind], draft.amount, salt);
  return {
    ...draft,
    id: previous.txid,
    raw: previous.raw,
    inWallet: draft.inWallet && walletKinds.has(draft.kind),
  };
}

function toClaimedUpdate(input: CaseInput): InputUpdate {
  const base: InputUpdate = { txid: input.id, index: 0, sequence: input.sequence };
  const sighash = input.sighashType === null ? {} : { sighashType: input.sighashType };
  if (input.claim === 'none') return { ...base, ...sighash };
  const script = scriptOf[input.kind];
  const isEmbedded = input.claim === 'proven' || input.kind === 'otherLegacy';
  const utxo = isEmbedded
    ? { nonWitnessUtxo: input.raw }
    : { witnessUtxo: { script, amount: input.amount } };
  const merkleRoot =
    script === tweakedTree.script ? { tapMerkleRoot: tweakedTree.tapMerkleRoot } : {};
  const tree = [soleTree, jointTree, verifyTree].find(candidate => candidate.script === script);
  const leaves = tree ? leafFields(tree) : {};
  return { ...base, ...sighash, ...utxo, ...merkleRoot, ...leaves };
}

function tryUpdate(update: () => unknown) {
  try {
    update();
    return true;
  } catch {
    return false;
  }
}

const dummySignature = new Uint8Array(71).fill(1);
const dummyTaprootSignature = new Uint8Array(64).fill(7);
const dummyFinalScript = new Uint8Array([0x51]);
const publicKeys: Partial<Record<InputKind, string>> = {
  accountWpkh: accountNativeSegwitKey,
  accountWrapped: accountNativeSegwitKey,
  otherWpkh: otherKey,
  otherWrapped: otherKey,
  otherLegacy: otherKey,
};

function signWithDummy(transaction: btc.Transaction, index: number, input: CaseInput) {
  const publicKey = publicKeys[input.kind];
  const signature = publicKey
    ? { partialSig: [[hexToBytes(publicKey), dummySignature] satisfies [Uint8Array, Uint8Array]] }
    : { tapKeySig: dummyTaprootSignature };
  return tryUpdate(() => transaction.updateInput(index, signature, true));
}

function finalizeWithDummy(transaction: btc.Transaction, index: number, input: CaseInput) {
  const final =
    input.kind === 'otherLegacy'
      ? { finalScriptSig: dummyFinalScript }
      : { finalScriptWitness: [dummyFinalScript] };
  return tryUpdate(() => transaction.updateInput(index, final, true));
}

function applyStatus(transaction: btc.Transaction, index: number, input: CaseInput) {
  if (input.status === 'signed') signWithDummy(transaction, index, input);
  if (input.status === 'finalized') finalizeWithDummy(transaction, index, input);
}

export interface GeneratedCase {
  outputs: TrueOutput[];
  psbtHex: string;
  request: Record<string, unknown>;
  broadcast: boolean;
  isConnected: boolean;
  context: BitcoinPsbtApprovalContext;
  readerContext: PsbtApprovalReadingContext;
}

export function buildCase(draft: CaseDraft): GeneratedCase {
  const { setting } = draft;
  const inputs = draft.inputs.map((input, index) => toCaseInput(input, index));
  const outputs = draft.outputs.map(({ kind, amount }) => ({
    script: outputScriptOf[kind],
    amount: kind === 'emptyData' ? 0n : amount,
    isAccount: kind === 'accountWpkh' || kind === 'accountTaproot',
  }));
  const transaction = buildTransaction({
    inputs: inputs.map(toClaimedUpdate),
    outputs: outputs.map(output => payment(output.script, output.amount)),
    lockTime: draft.lockTime,
    version: draft.version,
  });
  inputs.forEach((input, index) => applyStatus(transaction, index, input));
  const psbtHex = bytesToHex(transaction.toPSBT());
  const upperHex = psbtHex.toUpperCase();
  const hex = { plain: psbtHex, upper: upperHex, prefixed: `0x${upperHex}` }[draft.hexForm];
  const listed = inputs.flatMap((input, index) => (input.asked ? [index] : []));
  const signAtIndex = {
    omitted: undefined,
    listed,
    reversed: [...listed].reverse(),
    repeated: [...listed, ...listed],
    bare: listed[0] ?? 0,
    beyond: [...listed, inputs.length],
  }[draft.signAtIndex];
  const walletCoins = inputs.filter(input => input.inWallet);
  const supplied = inputs.filter(input => input.claim === 'supplied').map(input => input.raw);
  const signingAccount = { address: setting.address, index: 0, signer: setting.signer };
  const broadcast = setting.broadcast ?? false;
  return {
    outputs,
    psbtHex,
    request: {
      hex,
      signAtIndex,
      allowedSighash: draft.allowedSighash,
      broadcast: setting.broadcast,
      network: setting.requestedNetwork,
      account: setting.requestedAccount,
      descriptor: setting.descriptor,
    },
    broadcast,
    isConnected: setting.connection === 'connected',
    context: {
      ...context,
      requester: {
        source: 'external',
        origin: 'https://app.example',
        connection: setting.connection,
      },
      signingAccount,
      network: networks[setting.selectedNetwork],
      walletUtxos: walletCoins.map(input =>
        walletUtxo(input.id, scriptOf[input.kind], input.amount)
      ),
      previousTransactions: supplied.map(raw => bytesToHex(raw)),
      referenceFeeRate: draft.referenceFeeRate,
    },
    readerContext: {
      signingAccount,
      network: networks[setting.selectedNetwork],
      bitcoinNetwork: 'testnet',
      accountKeys: {
        nativeSegwit: hexToBytes(accountNativeSegwitKey),
        taproot: hexToBytes(accountTaprootKey),
      },
      walletUtxos: walletCoins.map(input => ({
        txid: input.id,
        vout: 0,
        sats: input.amount,
        scriptHex: bytesToHex(scriptOf[input.kind]),
      })),
      previousTransactions: supplied,
      signAtIndex: signAtIndex === undefined ? null : [...new Set([signAtIndex].flat())],
      allowedSighash: draft.allowedSighash ?? [],
      broadcast,
      requestedDescriptor: setting.descriptor ?? null,
      requestedNetwork: setting.requestedNetwork ?? null,
      requestedAccount: setting.requestedAccount ?? null,
    },
  };
}

export function readingOf(generated: GeneratedCase): PsbtApprovalReading {
  const result = readPsbtForApproval(hexToBytes(generated.psbtHex), generated.readerContext);
  if (!result.ok) throw new Error(`expected a reading, got ${result.reason}`);
  return result.reading;
}

const dataOpcode = 0x6a;
const shownBytes = 256;
const allOutputs = 0x01;
const sameIndexOutput = 0x03;
const finalSequence = 0xffffffff;

function outputModeOf(sighash: number) {
  return sighash === 0x00 ? allOutputs : sighash & 0x03;
}

function isData(output: TrueOutput) {
  return output.script[0] === dataOpcode;
}

export function hasTruncatedOutput({ outputs }: GeneratedCase) {
  return outputs.some(output => isData(output) && output.script.length - 1 > shownBytes);
}

function relativeLockOf(sequence: number, version: number, isBound: boolean) {
  if (!isBound) return { kind: 'unknown' };
  const value = sequence & 0xffff;
  if (version < 2 || sequence >= 0x80000000 || value === 0) return { kind: 'none' };
  if ((sequence & 0x00400000) !== 0) return { kind: 'time', seconds: value * 512 };
  return { kind: 'blocks', blocks: value };
}

export const shownOutputScripts = new Map<Uint8Array, unknown>([
  [
    outputScriptOf.printableData,
    {
      kind: 'op-return',
      data: { hex: '061f20225c7e7f', text: '\\x06\\x1f \\"\\\\~\\x7f', truncated: false },
    },
  ],
  [outputScriptOf.emptyData, { kind: 'op-return', data: { hex: '', text: '', truncated: false } }],
]);

const accountSpendKinds = new Set(['native-segwit', 'taproot']);

function scriptStatusOf(isScriptFinal: boolean) {
  return isScriptFinal ? 'proven' : 'unproven';
}

export function expectedDisplay({ outputs }: GeneratedCase, reading: PsbtApprovalReading) {
  const { binding, inputFacts, lockTime, version } = reading;
  const { planned, bindsInputSet, bindsAllOutputs, bindsSequences } = binding;
  const plannedIndexes = new Set(planned.map(input => input.index));

  const committingAll = planned.filter(
    ({ sighash }) => outputModeOf(sighash) === allOutputs
  ).length;
  const commitments = outputs.map((_, at) => {
    const committingAlone = planned.filter(
      ({ sighash, index }) => outputModeOf(sighash) === sameIndexOutput && index === at
    ).length;
    const committing = committingAll + committingAlone;
    if (committing === 0) return 'none';
    return committing === planned.length ? 'all-signatures' : 'some-signatures';
  });

  const sequences = inputFacts.map(fact => fact.reading.sequence);
  const signalsReplacement = sequences.some(sequence => sequence < finalSequence - 1);
  const isLockOff =
    lockTime === 0 || (bindsSequences && sequences.every(sequence => sequence === finalSequence));
  const lockKind = lockTime < 500_000_000 ? 'block-height' : 'timestamp';
  const plannedReplacement = planned.some(input => input.reading.sequence < finalSequence - 1);
  const openReplacement =
    bindsSequences && !signalsReplacement ? 'no-replacement-signal' : 'unknown';
  return {
    inputs: inputFacts.map((fact, index) => ({
      txid: fact.reading.txid,
      vout: fact.reading.vout,
      sequence: fact.reading.sequence,
      psbtStatus: fact.reading.status,
      owner: fact.owner,
      amount: fact.reading.prevout ? fact.amount : null,
      scriptStatus: fact.reading.prevout ? scriptStatusOf(fact.isScriptFinal) : null,
      hasSpend: fact.isScriptFinal && accountSpendKinds.has(fact.reading.accountMatch.kind),
      willSign: plannedIndexes.has(index),
      relativeLock: relativeLockOf(
        fact.reading.sequence,
        version,
        plannedIndexes.has(index) || bindsSequences
      ),
    })),
    outputs: outputs.map((output, at) => ({
      amount: output.amount,
      owner: output.isAccount ? 'account' : 'other',
      commitment: commitments[at],
    })),
    transaction: {
      version,
      lockTime: isLockOff ? 'none' : lockKind,
      replacementSignal:
        plannedReplacement || (bindsSequences && signalsReplacement)
          ? 'signals-replacement'
          : openReplacement,
      hasTransactionId:
        bindsInputSet &&
        bindsAllOutputs &&
        bindsSequences &&
        reading.transactionId !== null &&
        inputFacts.every(fact => fact.isScriptFinal),
    },
  };
}
