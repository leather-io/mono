import * as btc from '@scure/btc-signer';
import { tapLeafHash } from '@scure/btc-signer/payment';
import { RawPSBTV0 } from '@scure/btc-signer/psbt';
import { bytesToHex, hexToBytes } from '@stacks/common';
import fc from 'fast-check';

import type {
  PsbtApprovalInputAmount as BitcoinApprovalAmount,
  PsbtApprovalInputOwner as BitcoinApprovalOwner,
  PsbtApprovalTotal as BitcoinApprovalTotal,
  PsbtApprovalSigningKey as BitcoinSigningKey,
  PsbtApprovalInputStatus,
} from '@leather.io/bitcoin';

import { createBitcoinPsbtApproval } from './bitcoin-psbt-approval';
import type {
  BitcoinPsbtApproval,
  BitcoinPsbtApprovalContext,
} from './bitcoin-psbt-approval.types';

export const accountNativeSegwitKey =
  '0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798';
const accountTaprootKey = '02c6047f9441ed7d6d3045406e95c07cd85c778e4b8cef3ca7abac09b95c709ee5';
const otherKey = '02f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9';
const network = btc.TEST_NETWORK;

function privateKeyOf(scalar: number) {
  const key = new Uint8Array(32);
  key[key.length - 1] = scalar;
  return key;
}

const accountNativeSegwitPrivateKey = privateKeyOf(1);
const otherPrivateKey = privateKeyOf(3);

const accountTaprootXOnly = hexToBytes(accountTaprootKey).slice(1);
export const otherXOnly = hexToBytes(otherKey).slice(1);
export const accountWpkh = btc.p2wpkh(hexToBytes(accountNativeSegwitKey), network);
export const accountTaproot = btc.p2tr(accountTaprootXOnly, undefined, network);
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
const decodedAccountWpkh = btc.OutScript.decode(accountWpkh.script);
const accountScriptCode = btc.OutScript.encode({
  type: 'pkh',
  hash: decodedAccountWpkh.type === 'wpkh' ? decodedAccountWpkh.hash : new Uint8Array(20),
});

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
  psbtVersion?: number;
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
  inputs.forEach(input =>
    transaction.addInput({ ...input, finalScriptSig: undefined, finalScriptWitness: undefined })
  );
  inputs.forEach(({ finalScriptSig, finalScriptWitness }, index) => {
    if (finalScriptSig || finalScriptWitness)
      transaction.updateInput(index, { finalScriptSig, finalScriptWitness }, true);
  });
  return transaction;
}

export function makePsbt(shape: PsbtShape) {
  return bytesToHex(buildTransaction(shape).toPSBT(shape.psbtVersion));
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

type InputClaim =
  | 'proven'
  | 'supplied'
  | 'true'
  | 'lie-amount'
  | 'lie-script'
  | 'none'
  | 'substitute'
  | 'wrong-transaction'
  | 'contradicted-embedded'
  | 'contradicted-supplied';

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
const accountKinds = new Set<InputKind>([
  'accountWpkh',
  'accountTaproot',
  'accountTweaked',
  'accountWrapped',
  'accountLeaf',
  'accountVerifyLeaf',
]);
const signingKinds = new Set<InputKind>([...accountKinds, 'shared']);
const walletKinds = new Set<InputKind>(['accountWpkh', 'accountTaproot']);
const nonStandardTaprootScripts = new Set(
  [tweakedTree, soleTree, verifyTree, jointTree].map(tree => tree.script)
);
const segwitSpendable = new Set([accountWpkh.script, accountWrapped.script]);
const nativeKinds = new Set<InputKind>([
  'accountWpkh',
  'accountTaproot',
  'accountTweaked',
  'accountLeaf',
  'accountVerifyLeaf',
  'shared',
  'otherWpkh',
  'otherTaproot',
]);
const keyPathKinds = new Set<InputKind>(['accountTaproot', 'accountTweaked']);
const contradictedClaims = new Set<InputClaim>([
  'wrong-transaction',
  'contradicted-embedded',
  'contradicted-supplied',
]);
const amountLies = new Set<InputClaim>(['lie-amount', ...contradictedClaims]);
const embeddedClaims = new Set<InputClaim>([
  'proven',
  'wrong-transaction',
  'contradicted-embedded',
]);
const suppliedClaims = new Set<InputClaim>(['supplied', 'contradicted-supplied']);
const truthfulClaims = new Set<InputClaim>(['proven', 'supplied', 'true']);
const leafOf: Partial<Record<InputKind, Uint8Array>> = {
  accountLeaf: soleLeaf,
  accountVerifyLeaf: verifyLeaf,
  shared: jointLeaf,
};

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
    smallestWitness: fc.boolean(),
    claim: weighted<InputClaim>(
      [16, 'proven'],
      [10, 'supplied'],
      [4, 'true'],
      [1, 'lie-amount'],
      [1, 'lie-script'],
      [1, 'none'],
      [1, 'substitute'],
      [1, 'wrong-transaction'],
      [1, 'contradicted-embedded'],
      [1, 'contradicted-supplied']
    ),
    lieScript: fc.constantFrom<InputKind>(
      'otherWpkh',
      'otherTaproot',
      'accountWpkh',
      'accountTaproot'
    ),
    lieAmount: fc.bigInt({ min: 1n, max: 50_000n }),
    sighashType: sighashTypes,
    status: weighted<PsbtApprovalInputStatus>([12, 'unsigned'], [2, 'signed'], [1, 'finalized']),
    hasInternalKey: fc.boolean(),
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
    psbtVersion: fc.constantFrom(0, 2),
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
    hasExtraWalletData: fc.boolean(),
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
  script: Uint8Array | null;
  claimedAmount: bigint;
}

type Coin = Pick<CaseInput, 'id' | 'kind' | 'amount' | 'sequence' | 'smallestWitness'>;

interface TrueOutput {
  script: Uint8Array;
  amount: bigint;
  isAccount: boolean;
}

function toCaseInput(draft: InputDraft, salt: number): CaseInput {
  const trueScript = scriptOf[draft.kind];
  const previous = previousTransaction(trueScript, draft.amount, salt);
  const isEmbeddedLegacy =
    draft.kind === 'otherLegacy' && draft.claim !== 'none' && draft.claim !== 'supplied';
  const claim: InputClaim = isEmbeddedLegacy ? 'proven' : draft.claim;
  const scripts: Partial<Record<InputClaim, Uint8Array | null>> = {
    'lie-script': scriptOf[draft.lieScript],
    none: null,
    substitute: draft.kind === 'accountWrapped' ? accountWpkh.script : trueScript,
  };
  const script = claim in scripts ? (scripts[claim] ?? null) : trueScript;
  const claimsKeyPath = script === accountTaproot.script || script === tweakedTree.script;
  return {
    ...draft,
    claim,
    id: previous.txid,
    raw: previous.raw,
    script,
    claimedAmount: amountLies.has(claim) ? draft.amount + draft.lieAmount : draft.amount,
    hasInternalKey: claimsKeyPath && draft.hasInternalKey,
    inWallet: draft.inWallet && walletKinds.has(draft.kind),
  };
}

function hasPreviousTransaction(input: CaseInput) {
  const isEmbedded = embeddedClaims.has(input.claim) || input.kind === 'otherLegacy';
  return isEmbedded || suppliedClaims.has(input.claim);
}

function toClaimedUpdate(input: CaseInput): InputUpdate {
  const base: InputUpdate = { txid: input.id, index: 0, sequence: input.sequence };
  const sighash = input.sighashType === null ? {} : { sighashType: input.sighashType };
  const { script } = input;
  if (!script) return { ...base, ...sighash };
  const isEmbedded = embeddedClaims.has(input.claim) || input.kind === 'otherLegacy';
  const utxo = isEmbedded
    ? { nonWitnessUtxo: input.raw }
    : { witnessUtxo: { script, amount: input.claimedAmount } };
  const internalKey = input.hasInternalKey ? { tapInternalKey: accountTaprootXOnly } : {};
  const merkleRoot =
    script === tweakedTree.script ? { tapMerkleRoot: tweakedTree.tapMerkleRoot } : {};
  const tree = [soleTree, jointTree, verifyTree].find(candidate => candidate.script === script);
  const leaves = tree ? leafFields(tree) : {};
  return { ...base, ...sighash, ...utxo, ...internalKey, ...merkleRoot, ...leaves };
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
const privateKeys: Partial<Record<InputKind, Uint8Array>> = {
  accountWpkh: accountNativeSegwitPrivateKey,
  otherWpkh: otherPrivateKey,
};
const publicKeys: Partial<Record<InputKind, string>> = {
  accountWpkh: accountNativeSegwitKey,
  accountWrapped: accountNativeSegwitKey,
  otherWpkh: otherKey,
  otherWrapped: otherKey,
  otherLegacy: otherKey,
};

function signForReal(transaction: btc.Transaction, index: number, input: CaseInput) {
  const privateKey = privateKeys[input.kind];
  if (!privateKey || !truthfulClaims.has(input.claim)) return false;
  return tryUpdate(() => transaction.signIdx(privateKey, index, allSighashTypes));
}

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

function applyStatus(
  transaction: btc.Transaction,
  index: number,
  input: CaseInput
): PsbtApprovalInputStatus {
  if (input.status === 'unsigned') return 'unsigned';
  const isReallySigned = signForReal(transaction, index, input);
  if (input.status === 'signed') {
    if (isReallySigned || signWithDummy(transaction, index, input)) return 'signed';
    return 'unsigned';
  }
  if (isReallySigned && tryUpdate(() => transaction.finalizeIdx(index))) return 'finalized';
  if (finalizeWithDummy(transaction, index, input)) return 'finalized';
  return isReallySigned ? 'signed' : 'unsigned';
}

function decodedPreviousTransaction(script: Uint8Array, amount: bigint, salt: number) {
  const wrong = previousTransaction(script, amount, salt);
  const carrier = makePsbt({
    inputs: [{ txid: wrong.txid, index: 0, nonWitnessUtxo: wrong.raw }],
    outputs: [],
  });
  return RawPSBTV0.decode(hexToBytes(carrier)).inputs[0]?.nonWitnessUtxo;
}

const wrongTransactionSalt = 100;
const unrelatedTransactionSalt = 300;

function contradict(hex: string, inputs: CaseInput[], firstSalt: number) {
  const decoded = RawPSBTV0.decode(hexToBytes(hex));
  const patched = decoded.inputs.map((rawInput, index) => {
    const input = inputs[index];
    if (!input) return rawInput;
    const script = scriptOf[input.kind];
    const amount = input.claimedAmount;
    const salt = firstSalt + wrongTransactionSalt + index;
    if (input.claim === 'wrong-transaction')
      return { ...rawInput, nonWitnessUtxo: decodedPreviousTransaction(script, amount, salt) };
    if (input.claim === 'contradicted-embedded')
      return { ...rawInput, witnessUtxo: { script, amount } };
    return rawInput;
  });
  return bytesToHex(RawPSBTV0.encode({ ...decoded, inputs: patched }));
}

export interface GeneratedCase {
  inputs: CaseInput[];
  outputs: TrueOutput[];
  lockTime: number;
  version: number;
  setting: CaseDraft['setting'];
  psbtHex: string;
  otherVersionHex: string | null;
  request: Record<string, unknown>;
  askedIndexes: number[] | null;
  allowedSighash: number[];
  broadcast: boolean;
  context: BitcoinPsbtApprovalContext;
}

export function buildCase(draft: CaseDraft, firstSalt = 0): GeneratedCase {
  const { setting } = draft;
  const drafted = draft.inputs.map((input, index) => toCaseInput(input, firstSalt + index));
  const outputs = draft.outputs.map(({ kind, amount }) => ({
    script: outputScriptOf[kind],
    amount: kind === 'emptyData' ? 0n : amount,
    isAccount: kind === 'accountWpkh' || kind === 'accountTaproot',
  }));
  const transaction = buildTransaction({
    inputs: drafted.map(toClaimedUpdate),
    outputs: outputs.map(output => payment(output.script, output.amount)),
    lockTime: draft.lockTime,
    version: draft.version,
  });
  const inputs = drafted.map((input, index) => ({
    ...input,
    status: applyStatus(transaction, index, input),
  }));
  const needsPatch = inputs.some(
    input => input.claim === 'wrong-transaction' || input.claim === 'contradicted-embedded'
  );
  const psbtVersion = needsPatch ? 0 : draft.psbtVersion;
  const builtHex = bytesToHex(transaction.toPSBT(psbtVersion));
  const psbtHex = needsPatch ? contradict(builtHex, inputs, firstSalt) : builtHex;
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
  const unrelated = previousTransaction(
    otherWpkh.script,
    5_000n,
    firstSalt + unrelatedTransactionSalt
  );
  const extraCoins = draft.hasExtraWalletData
    ? [walletUtxo(unrelated.txid, accountWpkh.script, 5_000n)]
    : [];
  const extraTransactions = draft.hasExtraWalletData ? [bytesToHex(unrelated.raw)] : [];
  return {
    inputs,
    outputs,
    lockTime: draft.lockTime,
    psbtHex,
    otherVersionHex: needsPatch ? null : bytesToHex(transaction.toPSBT(2 - psbtVersion)),
    version: draft.version,
    setting,
    request: {
      hex,
      signAtIndex,
      allowedSighash: draft.allowedSighash,
      broadcast: setting.broadcast,
      network: setting.requestedNetwork,
      account: setting.requestedAccount,
      descriptor: setting.descriptor,
    },
    askedIndexes: signAtIndex === undefined ? null : [signAtIndex].flat(),
    allowedSighash: draft.allowedSighash ?? [],
    broadcast: setting.broadcast ?? false,
    context: {
      ...context,
      requester: {
        source: 'external',
        origin: 'https://app.example',
        connection: setting.connection,
      },
      signingAccount: { address: setting.address, index: 0, signer: setting.signer },
      network: networks[setting.selectedNetwork],
      walletUtxos: [
        ...inputs
          .filter(input => input.inWallet)
          .map(input => walletUtxo(input.id, scriptOf[input.kind], input.amount)),
        ...extraCoins,
      ],
      previousTransactions: [
        ...inputs
          .filter(input => suppliedClaims.has(input.claim))
          .map(input => bytesToHex(input.raw)),
        ...extraTransactions,
      ],
      referenceFeeRate: draft.referenceFeeRate,
    },
  };
}

export function isAsked(generated: GeneratedCase, index: number) {
  return generated.askedIndexes === null || generated.askedIndexes.includes(index);
}

function presentsNonStandardTaproot({ script }: CaseInput) {
  return script !== null && nonStandardTaprootScripts.has(script);
}

interface ExpectedSigning {
  key: BitcoinSigningKey;
  publicKey: string;
  taprootKeyPath: boolean;
  leafHashes: string[];
  sighashType: number;
  supplyInternalKey: boolean;
}

export function expectedSigning(input: CaseInput): ExpectedSigning | null {
  if (!signingKinds.has(input.kind) || input.kind === 'accountWrapped') return null;
  const stated = input.sighashType ?? 0x00;
  if (input.kind === 'accountWpkh')
    return {
      key: 'native-segwit',
      publicKey: accountNativeSegwitKey,
      taprootKeyPath: false,
      leafHashes: [],
      sighashType: stated === 0x00 ? 0x01 : stated,
      supplyInternalKey: false,
    };
  const leaf = leafOf[input.kind];
  const isKeyPath = keyPathKinds.has(input.kind);
  return {
    key: 'taproot',
    publicKey: bytesToHex(accountTaprootXOnly),
    taprootKeyPath: isKeyPath,
    leafHashes: leaf ? [bytesToHex(tapLeafHash(leaf))] : [],
    sighashType: stated,
    supplyInternalKey: isKeyPath && !input.hasInternalKey,
  };
}

interface PlannedSignature {
  id: string;
  key: string;
  sighashType: number;
  leafScript: Uint8Array | null;
  digest: string | null;
}

interface DigestRow {
  id: string;
  script: Uint8Array;
  amount: bigint;
  sequence: number;
}

function digestOf(
  inputs: DigestRow[],
  outputs: TrueOutput[],
  lockTime: number,
  signature: Omit<PlannedSignature, 'digest'>
) {
  const position = inputs.findIndex(input => input.id === signature.id);
  const signed = inputs[position];
  if (!signed) return null;
  const transaction = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    disableScriptCheck: true,
    lockTime,
  });
  outputs.forEach(output => transaction.addOutput(payment(output.script, output.amount)));
  inputs.forEach(input =>
    transaction.addInput({
      txid: input.id,
      index: 0,
      sequence: input.sequence,
      witnessUtxo: { script: input.script, amount: input.amount },
    })
  );
  try {
    if (signature.key === 'native-segwit') {
      if (!segwitSpendable.has(signed.script)) return null;
      return bytesToHex(
        transaction.preimageWitnessV0(
          position,
          accountScriptCode,
          signature.sighashType,
          signed.amount
        )
      );
    }
    const scripts = inputs.map(input => input.script);
    const amounts = inputs.map(input => input.amount);
    if (signature.leafScript)
      return bytesToHex(
        transaction.preimageWitnessV1(
          position,
          scripts,
          signature.sighashType,
          amounts,
          -1,
          signature.leafScript,
          0xc0
        )
      );
    return bytesToHex(
      transaction.preimageWitnessV1(position, scripts, signature.sighashType, amounts)
    );
  } catch {
    return null;
  }
}

interface SignatureView {
  approval: BitcoinPsbtApproval;
  signatures: PlannedSignature[];
  generated: GeneratedCase;
}

interface Candidate {
  label: string;
  inputs: Coin[];
  outputs: TrueOutput[];
  lockTime: number;
}

export function toSignatureView(generated: GeneratedCase): SignatureView | null {
  const { inputs, outputs, lockTime } = generated;
  const result = createBitcoinPsbtApproval(generated.request, generated.context);
  if (!result.ok || result.approval.state.status === 'blocked') return null;
  const { approval } = result;
  const claimedRows = inputs.map(input => ({
    id: input.id,
    script: input.script ?? new Uint8Array(),
    amount: input.claimedAmount,
    sequence: input.sequence,
  }));
  const signatures = result.approval.state.signable.inputsToSign.flatMap(signing => {
    const input = inputs[signing.index];
    if (!input) return [];
    const leaf = leafOf[input.kind] ?? soleLeaf;
    const signsLeaf =
      !signing.taprootKeyPath && signing.leafHashes.includes(bytesToHex(tapLeafHash(leaf)));
    const signature = {
      id: input.id,
      key: signing.key,
      sighashType: signing.sighashType,
      leafScript: signsLeaf ? leaf : null,
    };
    return [{ ...signature, digest: digestOf(claimedRows, outputs, lockTime, signature) }];
  });
  return { approval, signatures, generated };
}

function extraCoin(kind: InputKind, salt: number): Coin {
  const amount = 50_000n;
  const { txid } = previousTransaction(scriptOf[kind], amount, salt);
  return { id: txid, kind, amount, sequence: 0xffffffff, smallestWitness: false };
}

export function candidatesFor({ inputs, outputs, lockTime }: GeneratedCase): Candidate[] {
  const base: Candidate[] = [
    { label: 'truth', inputs, outputs, lockTime },
    { label: 'reordered', inputs: [...inputs].reverse(), outputs, lockTime },
    { label: 'add-foreign', inputs: [...inputs, extraCoin('otherWpkh', 200)], outputs, lockTime },
    { label: 'add-account', inputs: [...inputs, extraCoin('accountWpkh', 201)], outputs, lockTime },
    {
      label: 'add-output',
      inputs,
      outputs: [...outputs, { script: otherWpkh.script, amount: 9_999n, isAccount: false }],
      lockTime,
    },
    {
      label: 'add-account-output',
      inputs,
      outputs: [...outputs, { script: accountWpkh.script, amount: 9_999n, isAccount: true }],
      lockTime,
    },
    { label: 'lock-time', inputs, outputs, lockTime: lockTime + 1 },
  ];
  const perInput = inputs.flatMap((_, index) => [
    {
      label: 'drop',
      inputs: inputs.filter((__, at) => at !== index),
      outputs,
      lockTime,
    },
    {
      label: 'sequence',
      inputs: inputs.map((input, at) => (at === index ? { ...input, sequence: 5 } : input)),
      outputs,
      lockTime,
    },
  ]);
  const perOutput = outputs.flatMap((_, index) => [
    {
      label: 'output-amount',
      inputs,
      outputs: outputs.map((output, at) =>
        at === index ? { ...output, amount: output.amount + 1_000n } : output
      ),
      lockTime,
    },
    {
      label: 'output-script',
      inputs,
      outputs: outputs.map((output, at) =>
        at === index
          ? { script: otherTaproot.script, amount: output.amount, isAccount: false }
          : output
      ),
      lockTime,
    },
  ]);
  return [...base, ...perInput, ...perOutput];
}

export function validSignatures(view: SignatureView, candidate: Candidate) {
  const rows = candidate.inputs.map(input => ({
    id: input.id,
    script: scriptOf[input.kind],
    amount: input.amount,
    sequence: input.sequence,
  }));
  return view.signatures.filter(
    signature =>
      signature.digest !== null &&
      digestOf(rows, candidate.outputs, candidate.lockTime, signature) === signature.digest
  );
}

function isSameTransaction(candidate: Candidate, truth: GeneratedCase) {
  const sameInputs =
    candidate.inputs.length === truth.inputs.length &&
    candidate.inputs.every(
      (input, index) =>
        input.id === truth.inputs[index]?.id && input.sequence === truth.inputs[index]?.sequence
    );
  const sameOutputs =
    candidate.outputs.length === truth.outputs.length &&
    candidate.outputs.every((output, index) => {
      const original = truth.outputs[index];
      return (
        original !== undefined &&
        output.amount === original.amount &&
        output.script === original.script
      );
    });
  return sameInputs && sameOutputs && candidate.lockTime === truth.lockTime;
}

const realWitnessBytes: Record<InputKind, number> = {
  accountWpkh: 108,
  accountTaproot: 66,
  accountTweaked: 66,
  accountWrapped: 108,
  accountLeaf: 1 + 65 + 35 + 34,
  accountVerifyLeaf: 1 + 65 + 36 + 34,
  shared: 1 + 65 + 65 + 69 + 34,
  otherWpkh: 108,
  otherTaproot: 66,
  otherWrapped: 108,
  otherLegacy: 0,
};
const realScriptSigBytes: Partial<Record<InputKind, number>> = {
  accountWrapped: 23,
  otherWrapped: 23,
  otherLegacy: 107,
};

function realWeight(candidate: Candidate) {
  const outputBytes = candidate.outputs.reduce(
    (total, output) => total + 8 + (output.script.length < 0xfd ? 1 : 3) + output.script.length,
    0
  );
  const inputBytes = candidate.inputs.reduce(
    (total, input) => total + 41 + (realScriptSigBytes[input.kind] ?? 0),
    0
  );
  const baseBytes = 4 + 1 + inputBytes + 1 + outputBytes + 4;
  const smallestTaprootWitness = 1 + 2 + 34;
  const witnessBytes = candidate.inputs.reduce(
    (total, input) =>
      total +
      (input.kind === 'otherTaproot' && input.smallestWitness
        ? smallestTaprootWitness
        : realWitnessBytes[input.kind]),
    0
  );
  const hasWitness = witnessBytes > 0;
  const legacyInputs = candidate.inputs.filter(input => realWitnessBytes[input.kind] === 0);
  return baseBytes * 4 + (hasWitness ? 2 + witnessBytes + legacyInputs.length : 0);
}

export function violations(view: SignatureView, candidate: Candidate) {
  const valid = validSignatures(view, candidate);
  if (valid.length === 0) return [];
  const found: string[] = [];
  const { approval, generated: truth } = view;
  approval.inputs.forEach((shown, index) => {
    const amount = shown.prevout?.amount;
    const input = truth.inputs[index];
    if (amount?.status !== 'known' || !input) return;
    const actual = candidate.inputs.find(candidateInput => candidateInput.id === input.id);
    if (actual && actual.amount !== amount.sats) found.push(`input-amount:${amount.source}`);
  });
  approval.inputs.forEach((shown, index) => {
    const input = truth.inputs[index];
    const actual = candidate.inputs.find(candidateInput => candidateInput.id === input?.id);
    if (!actual) return;
    const isAccount = accountKinds.has(actual.kind);
    const isShared = actual.kind === 'shared' || actual.kind === 'accountVerifyLeaf';
    const labels: Record<BitcoinApprovalOwner, boolean> = {
      account: isAccount,
      shared: isShared,
      other: !isAccount && !isShared,
      unknown: true,
    };
    if (!labels[shown.owner]) found.push(`owner:${shown.owner}`);
  });
  const accountInputs = candidate.inputs.filter(input => accountKinds.has(input.kind));
  const spend = accountInputs.reduce((total, input) => total + input.amount, 0n);
  const returned = candidate.outputs
    .filter(output => output.isAccount)
    .reduce((total, output) => total + output.amount, 0n);
  const fee =
    candidate.inputs.reduce((total, input) => total + input.amount, 0n) -
    candidate.outputs.reduce((total, output) => total + output.amount, 0n);
  const { totals } = approval;
  if (totals.accountSpend.status === 'known' && totals.accountSpend.sats !== spend)
    found.push('spend');
  if (totals.accountReturn.status === 'known' && totals.accountReturn.sats !== returned)
    found.push('return');
  if (totals.accountOutflow.status === 'known') {
    const signed =
      totals.accountOutflow.direction === 'pays'
        ? totals.accountOutflow.sats
        : -totals.accountOutflow.sats;
    if (totals.accountOutflow.sats < 0n || signed !== spend - returned) found.push('outflow');
  }
  if (totals.fee.status === 'known' && totals.fee.sats !== fee) found.push('fee');
  if (totals.fee.status === 'known' && totals.fee.sats === fee) {
    const virtualBytes = Math.ceil(realWeight(candidate) / 4);
    const rate = Number(fee) / virtualBytes;
    const { feeRate } = totals;
    if (feeRate.status !== 'bounded') found.push('fee-rate-missing');
    if (feeRate.status === 'bounded' && feeRate.atLeastSatsPerVbyte > rate + 0.01)
      found.push('fee-rate-lower');
    if (feeRate.status === 'bounded' && feeRate.atMostSatsPerVbyte < rate - 0.01)
      found.push('fee-rate-upper');
    const isHigh = fee > 10_000_000n || rate > 10_000;
    const isWarned =
      approval.state.status === 'warned' && approval.state.reasons.includes('high-fee');
    const isReceiving =
      totals.accountOutflow.status === 'known' && totals.accountOutflow.direction === 'receives';
    if (isHigh && !isWarned && !isReceiving) found.push('high-fee');
  }
  const singleAnyoneCanPay = 0x83;
  const mayMove = view.signatures.some(signature => signature.sighashType === singleAnyoneCanPay);
  approval.outputs.forEach((output, index) => {
    const original = truth.outputs[index];
    if (output.commitment !== 'all-signatures' || !original) return;
    function isSameOutput(actual: TrueOutput | undefined) {
      return (
        actual !== undefined &&
        original !== undefined &&
        actual.amount === original.amount &&
        actual.script === original.script
      );
    }
    const isPresent = mayMove
      ? candidate.outputs.some(isSameOutput)
      : isSameOutput(candidate.outputs[index]);
    if (!isPresent) found.push('committed-output');
  });
  if (approval.transaction.transactionId !== null) {
    const isNative = candidate.inputs.every(input => nativeKinds.has(input.kind));
    if (!isSameTransaction(candidate, truth) || !isNative)
      found.push(`transaction-id:${candidate.label}`);
  }
  const isLockActive =
    candidate.lockTime !== 0 && candidate.inputs.some(input => input.sequence !== 0xffffffff);
  if (approval.transaction.lockTime.kind === 'none' && isLockActive) found.push('lock-time');
  if (approval.transaction.lockTime.kind !== 'none' && candidate.lockTime !== truth.lockTime)
    found.push('lock-time-value');
  return found.map(reason => `${reason}|${candidate.label}`);
}

type AccountMatch = 'native-segwit' | 'standard' | 'tweaked' | 'sole-leaf' | 'joint-leaf' | 'none';

const matchOf = new Map<Uint8Array, AccountMatch>([
  [accountWpkh.script, 'native-segwit'],
  [accountTaproot.script, 'standard'],
  [tweakedTree.script, 'tweaked'],
  [soleTree.script, 'sole-leaf'],
  [verifyTree.script, 'joint-leaf'],
  [jointTree.script, 'joint-leaf'],
]);
const ownScripts = new Set([accountWpkh.script, accountTaproot.script, accountWrapped.script]);
const nonWitnessScripts = new Set([accountWrapped.script, otherWrapped.script, otherLegacy.script]);
const unknownOutputScripts = new Set<Uint8Array>([
  outputScriptOf.anyoneCanSpend,
  outputScriptOf.nonCanonicalAccount,
]);
const dataOpcode = 0x6a;
const shownBytes = 256;
const allOutputs = 0x01;
const noOutputs = 0x02;
const sameIndexOutput = 0x03;
const anyoneCanPay = 0x80;
const finalSequence = 0xffffffff;

interface InputTruth {
  input: CaseInput;
  index: number;
  match: AccountMatch;
  fromPreviousTransaction: boolean;
  readAmount: bigint;
  matchesOutpoint: boolean;
  wallet: 'none' | 'match' | 'mismatch';
  isProven: boolean;
  isPlanned: boolean;
  sighash: number;
}

function walletMatchOf(input: CaseInput, readAmount: bigint) {
  if (!input.inWallet) return 'none';
  const agrees =
    input.script === null || (input.script === scriptOf[input.kind] && readAmount === input.amount);
  return agrees ? 'match' : 'mismatch';
}

function toInputTruth(generated: GeneratedCase, input: CaseInput, index: number): InputTruth {
  const { script } = input;
  const match = (script && matchOf.get(script)) ?? 'none';
  const fromPreviousTransaction = script !== null && hasPreviousTransaction(input);
  const readsTrueAmount = fromPreviousTransaction && input.claim !== 'wrong-transaction';
  const readAmount = readsTrueAmount ? input.amount : input.claimedAmount;
  const matchesOutpoint = !contradictedClaims.has(input.claim);
  const wallet = walletMatchOf(input, readAmount);
  const stated = input.sighashType ?? 0x00;
  return {
    input,
    index,
    match,
    fromPreviousTransaction,
    readAmount,
    matchesOutpoint,
    wallet,
    isProven: (fromPreviousTransaction && matchesOutpoint) || wallet === 'match',
    isPlanned: isAsked(generated, index) && match !== 'none' && input.status !== 'finalized',
    sighash: match === 'native-segwit' && stated === 0x00 ? allOutputs : stated,
  };
}

function outputModeOf(sighash: number) {
  return sighash === 0x00 ? allOutputs : sighash & 0x03;
}

function lacksCoinData({ input }: InputTruth) {
  return input.script === null && input.inWallet;
}

function isUnprovenAccountInput(truth: InputTruth) {
  if (truth.isProven || truth.wallet === 'mismatch' || !truth.matchesOutpoint) return false;
  return truth.match !== 'none' || truth.input.script === accountWrapped.script;
}

function sumOf(amounts: BitcoinApprovalAmount[]) {
  return amounts.reduce<bigint | null>(
    (total, amount) => (total === null || amount.status !== 'known' ? null : total + amount.sats),
    0n
  );
}

function toTotal(sats: bigint | null): BitcoinApprovalTotal {
  return sats === null ? { status: 'unknown' } : { status: 'known', sats };
}

function toOutflow(spend: bigint | null, returned: bigint | null) {
  if (spend === null || returned === null) return { status: 'unknown' };
  const net = spend - returned;
  return {
    status: 'known',
    direction: net < 0n ? 'receives' : 'pays',
    sats: net < 0n ? -net : net,
  };
}

function isData(output: TrueOutput) {
  return output.script[0] === dataOpcode;
}

function isEmptyData(output: TrueOutput | undefined) {
  return output?.script === outputScriptOf.emptyData;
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

export function expectedOutcome(generated: GeneratedCase) {
  const { setting, outputs, askedIndexes, lockTime, version } = generated;
  const truths = generated.inputs.map((input, index) => toInputTruth(generated, input, index));
  const planned = truths.filter(truth => truth.isPlanned);
  const hasPlan = planned.length > 0;
  const bindsInputSet = hasPlan && planned.every(({ sighash }) => sighash < anyoneCanPay);
  const bindsAllOutputs =
    hasPlan && planned.every(({ sighash }) => outputModeOf(sighash) === allOutputs);
  const allBindEveryInput =
    bindsInputSet && planned.every(({ match }) => match !== 'native-segwit');
  const bindsSequences =
    bindsInputSet &&
    planned.every(
      ({ match, sighash }) => match !== 'native-segwit' || outputModeOf(sighash) === allOutputs
    );

  function amountOf(truth: InputTruth): BitcoinApprovalAmount {
    const { input, wallet, readAmount } = truth;
    const hasPrevout = input.script !== null;
    if (wallet === 'mismatch' || (hasPrevout && !truth.matchesOutpoint))
      return { status: 'unknown' };
    if (truth.fromPreviousTransaction)
      return { status: 'known', sats: readAmount, source: 'previous-transaction' };
    if (wallet === 'match') return { status: 'known', sats: input.amount, source: 'wallet-utxo' };
    if (hasPrevout && allBindEveryInput)
      return { status: 'known', sats: readAmount, source: 'taproot-commitment' };
    return { status: 'unknown' };
  }

  function isScriptFinal(truth: InputTruth) {
    return truth.isProven || (truth.input.script !== null && allBindEveryInput);
  }

  function ownerOf(truth: InputTruth): BitcoinApprovalOwner {
    const { script } = truth.input;
    if (truth.wallet === 'match') return 'account';
    if (!isScriptFinal(truth)) return 'unknown';
    if (script !== null && ownScripts.has(script)) return 'account';
    if (truth.match === 'tweaked' || truth.match === 'sole-leaf') return 'account';
    return truth.match === 'joint-leaf' ? 'shared' : 'other';
  }

  const blocks = new Set<string>();
  if (
    askedIndexes === null &&
    truths.some(truth => truth.input.status !== 'finalized' && lacksCoinData(truth))
  )
    blocks.add('input-data-missing');
  (askedIndexes ?? []).forEach(index => {
    const truth = truths[index];
    if (!truth) blocks.add('sign-index-out-of-range');
    else if (truth.match === 'none' && !lacksCoinData(truth)) blocks.add('sign-index-not-owned');
    else if (truth.input.status === 'finalized') blocks.add('sign-index-finalized');
    else if (lacksCoinData(truth)) blocks.add('input-data-missing');
  });
  if (!hasPlan && !blocks.has('input-data-missing')) blocks.add('nothing-to-sign');
  if (truths.some(truth => truth.wallet === 'mismatch')) blocks.add('wallet-utxo-mismatch');
  if (truths.some(truth => truth.input.script !== null && !truth.matchesOutpoint))
    blocks.add('invalid-previous-transaction');
  if (truths.some(isUnprovenAccountInput)) blocks.add('unproven-account-input');
  const { requestedNetwork, requestedAccount, selectedNetwork } = setting;
  const asksOtherNetwork = requestedNetwork !== undefined && requestedNetwork !== selectedNetwork;
  if (selectedNetwork !== 'testnet' || asksOtherNetwork) blocks.add('network-mismatch');
  const asksOtherAccount = requestedAccount !== undefined && requestedAccount !== 0;
  if (asksOtherAccount || setting.address === otherAddress) blocks.add('account-mismatch');
  if (setting.descriptor !== undefined) blocks.add('descriptor-signing-unsupported');
  if (setting.connection !== 'connected') blocks.add('requester-not-connected');
  const signsEmptyDataAlone = planned.some(
    ({ sighash, index }) => outputModeOf(sighash) === sameIndexOutput && isEmptyData(outputs[index])
  );
  if ((outputs.length === 1 && isEmptyData(outputs[0])) || signsEmptyDataAlone)
    blocks.add('message-signing-transaction');
  planned.forEach(({ sighash, index }) => {
    const mode = outputModeOf(sighash);
    if (mode === noOutputs) blocks.add('sighash-none');
    if (mode === sameIndexOutput && index >= outputs.length) blocks.add('invalid-sighash');
    if (![0x00, allOutputs, ...generated.allowedSighash].includes(sighash))
      blocks.add('disallowed-sighash');
  });
  const signsTaproot = planned.some(({ match }) => match !== 'native-segwit');
  if (signsTaproot && truths.some(truth => truth.input.script === null))
    blocks.add('input-data-missing');
  if (setting.signer === 'ledger' && planned.some(truth => presentsNonStandardTaproot(truth.input)))
    blocks.add('ledger-unsupported-spend');
  const amounts = truths.map(amountOf);
  const inputTotal = sumOf(amounts);
  const outputTotal = outputs.reduce((total, output) => total + output.amount, 0n);
  const fee =
    bindsInputSet && bindsAllOutputs && inputTotal !== null ? inputTotal - outputTotal : null;
  if (fee !== null && fee < 0n) blocks.add('outputs-exceed-inputs');
  const leavesUnsigned = truths.some(
    truth => !truth.isPlanned && truth.input.status === 'unsigned'
  );
  if (generated.broadcast && leavesUnsigned) blocks.add('broadcast-incomplete');

  const owners = truths.map(ownerOf);
  const isAccountUnknown = owners.some(owner => owner === 'unknown' || owner === 'shared');
  const spend =
    bindsInputSet && !isAccountUnknown
      ? sumOf(amounts.filter((_, index) => owners[index] === 'account'))
      : null;
  const returned = bindsAllOutputs
    ? outputs.reduce((total, output) => total + (output.isAccount ? output.amount : 0n), 0n)
    : null;

  const warnings = new Set<string>();
  planned.forEach(({ sighash }) => {
    if (outputModeOf(sighash) === sameIndexOutput) warnings.add('sighash-single');
    if (sighash >= anyoneCanPay) warnings.add('sighash-anyone-can-pay');
  });
  if (isAccountUnknown) warnings.add('unverified-amount');
  if (planned.some(({ index }) => owners[index] === 'shared'))
    warnings.add('shared-input-signature');
  if (planned.some(({ match }) => match === 'sole-leaf' || match === 'joint-leaf'))
    warnings.add('taproot-script-path');
  if (planned.some(({ match }) => match === 'tweaked')) warnings.add('taproot-script-tree');
  const hasNonAddressOutput = outputs.some(
    output => unknownOutputScripts.has(output.script) || (isData(output) && output.amount > 0n)
  );
  if (hasNonAddressOutput) warnings.add('non-address-output');
  if (outputs.some(output => isData(output) && output.script.length - 1 > shownBytes))
    warnings.add('truncated-value');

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

  const sequences = generated.inputs.map(input => input.sequence);
  const signalsReplacement = sequences.some(sequence => sequence < finalSequence - 1);
  const isLockOff =
    lockTime === 0 || (bindsSequences && sequences.every(sequence => sequence === finalSequence));
  const lockKind = lockTime < 500_000_000 ? 'block-height' : 'timestamp';
  const plannedReplacement = planned.some(({ input }) => input.sequence < finalSequence - 1);
  const openReplacement =
    bindsSequences && !signalsReplacement ? 'no-replacement-signal' : 'unknown';
  const isWitnessOnly = generated.inputs.every(
    ({ script }) => script !== null && !nonWitnessScripts.has(script)
  );
  return {
    isBlocked: blocks.size > 0,
    isFeeKnown: fee !== null,
    blockReasons: [...blocks].sort(),
    warningReasons: [...warnings].sort(),
    inputs: truths.map((truth, index) => ({
      owner: owners[index],
      amount: truth.input.script === null ? null : amounts[index],
      willSign: truth.isPlanned,
      relativeLock: relativeLockOf(
        truth.input.sequence,
        version,
        truth.isPlanned || bindsSequences
      ),
    })),
    commitments,
    totals: {
      accountSpend: toTotal(spend),
      accountReturn: toTotal(returned),
      accountOutflow: toOutflow(spend, returned),
      fee: toTotal(fee !== null && fee >= 0n ? fee : null),
    },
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
        isWitnessOnly &&
        truths.every(isScriptFinal),
    },
  };
}
