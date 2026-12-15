import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, concatBytes, utf8ToBytes } from '@noble/hashes/utils';
import { ProjectivePoint } from '@noble/secp256k1';
import * as btc from '@scure/btc-signer';
import { RawPSBTV0, RawPSBTV2, type TransactionInput } from '@scure/btc-signer/psbt';

import type { BitcoinNetworkModes } from '@leather.io/models';

import { getBtcSignerLibNetworkConfigByMode } from '../utils/bitcoin.network';

const opReturn = 0x6a;
const runestoneTag = 0x5d;
const compressedPublicKeyLength = 33;
const xOnlyPublicKeyLength = 32;
const maxVerifiedLeaves = 256;
const maxInputs = 4000;
const maxOutputs = 4000;
const tapscriptLeafVersion = 0xc0;
const witnessVersionOne = 0x51;
const witnessVersionSixteen = 0x60;
const minWitnessProgramLength = 2;
const maxWitnessProgramLength = 40;
const emptyBytes = new Uint8Array(0);

export type PsbtApprovalAddressType = 'p2pkh' | 'p2sh' | 'p2wpkh' | 'p2wsh' | 'p2tr';

export type PsbtApprovalDestination =
  | { kind: 'address'; type: PsbtApprovalAddressType; address: string }
  | { kind: 'op-return'; dataHex: string }
  | { kind: 'runestone'; dataHex: string }
  | { kind: 'unknown' };

export type PsbtApprovalAccountScript = 'native-segwit' | 'nested-segwit' | 'taproot';

export type PsbtApprovalLeafControl = 'sole' | 'joint';

export interface PsbtApprovalLeaf {
  scriptHex: string;
  leafVersion: number;
  leafHash: string;
  control: PsbtApprovalLeafControl;
  scriptBytes: number;
  controlBlockBytes: number;
}

export type PsbtApprovalTaprootKeyPath = 'standard' | 'tweaked' | 'none';

export type PsbtApprovalAccountMatch =
  | { kind: 'none' }
  | { kind: 'native-segwit' }
  | {
      kind: 'taproot';
      keyPath: PsbtApprovalTaprootKeyPath;
      hasInternalKey: boolean;
      leaves: PsbtApprovalLeaf[];
    }
  | { kind: 'inconsistent' };

export interface PsbtApprovalPrevout {
  scriptHex: string;
  destination: PsbtApprovalDestination;
  accountScript: PsbtApprovalAccountScript | null;
  amount: bigint;
  source: 'previous-transaction' | 'witness-utxo';
  matchesOutpoint: boolean;
}

export type PsbtApprovalInputStatus = 'unsigned' | 'signed' | 'finalized';

export interface PsbtApprovalInputReading {
  txid: string;
  vout: number;
  sequence: number;
  prevout: PsbtApprovalPrevout | null;
  sighashType: number | null;
  hasConsistentScripts: boolean;
  status: PsbtApprovalInputStatus;
  hasFinalScriptSig: boolean;
  hasUtxoData: boolean;
  finalScriptSigBytes: number;
  finalWitnessBytes: number | null;
  accountMatch: PsbtApprovalAccountMatch;
}

export interface PsbtApprovalOutputReading {
  scriptHex: string;
  amount: bigint;
  destination: PsbtApprovalDestination;
  accountScript: PsbtApprovalAccountScript | null;
}

export interface PsbtApprovalAccountAddresses {
  nativeSegwit: string | null;
  taproot: string | null;
}

export interface PsbtApprovalReading {
  version: number;
  lockTime: number;
  transactionId: string | null;
  unsignedSize: number;
  accountAddresses: PsbtApprovalAccountAddresses;
  inputs: PsbtApprovalInputReading[];
  outputs: PsbtApprovalOutputReading[];
}

export interface PsbtApprovalAccountKeys {
  nativeSegwit: Uint8Array | null;
  taproot: Uint8Array | null;
}

export interface ReadPsbtForApprovalArgs {
  psbt: Uint8Array;
  network: BitcoinNetworkModes;
  accountKeys: PsbtApprovalAccountKeys;
  previousTransactions?: Uint8Array[];
}

export type PsbtApprovalReadingResult =
  | { ok: true; reading: PsbtApprovalReading }
  | {
      ok: false;
      reason:
        | 'undecodable-psbt'
        | 'invalid-account-key'
        | 'psbt-too-complex'
        | 'conflicting-lock-time'
        | 'invalid-previous-transactions';
    };

interface AccountScripts {
  nativeSegwit: { script: Uint8Array; address: string; nestedScript: Uint8Array } | null;
  taproot: { script: Uint8Array; address: string; xOnly: Uint8Array } | null;
}

type BtcNetwork = ReturnType<typeof getBtcSignerLibNetworkConfigByMode>;

function equalBytes(left: Uint8Array, right: Uint8Array) {
  return left.length === right.length && left.every((byte, index) => byte === right[index]);
}

function taggedHash(tag: string, ...messages: Uint8Array[]) {
  const tagHash = sha256(utf8ToBytes(tag));
  return sha256(concatBytes(tagHash, tagHash, ...messages));
}

function doubleSha256(bytes: Uint8Array) {
  return sha256(sha256(bytes));
}

function toTransactionId(bytes: Uint8Array) {
  return bytesToHex(doubleSha256(bytes).reverse());
}

function toXOnlyKey(publicKey: Uint8Array) {
  if (publicKey.length === xOnlyPublicKeyLength) return publicKey;
  if (publicKey.length === compressedPublicKeyLength) return publicKey.slice(1);
  return null;
}

function tryOrNull<T>(compute: () => T): T | null {
  try {
    return compute();
  } catch {
    return null;
  }
}

function getNativeSegwitScript(publicKey: Uint8Array, network: BtcNetwork) {
  if (publicKey.length !== compressedPublicKeyLength) return null;
  if (!tryOrNull(() => ProjectivePoint.fromHex(publicKey))) return null;
  const payment = tryOrNull(() => btc.p2wpkh(publicKey, network));
  if (!payment?.address) return null;
  const nested = tryOrNull(() => btc.p2sh(payment, network));
  if (!nested) return null;
  return { script: payment.script, address: payment.address, nestedScript: nested.script };
}

function getTaprootScript(publicKey: Uint8Array, network: BtcNetwork) {
  const xOnly = toXOnlyKey(publicKey);
  if (!xOnly) return null;
  const payment = tryOrNull(() => btc.p2tr(xOnly, undefined, network));
  if (!payment?.address) return null;
  return { script: payment.script, address: payment.address, xOnly };
}

function getAccountScripts(
  accountKeys: PsbtApprovalAccountKeys,
  network: BtcNetwork
): AccountScripts | null {
  const nativeSegwit = accountKeys.nativeSegwit
    ? getNativeSegwitScript(accountKeys.nativeSegwit, network)
    : null;
  const taproot = accountKeys.taproot ? getTaprootScript(accountKeys.taproot, network) : null;
  if (accountKeys.nativeSegwit && !nativeSegwit) return null;
  if (accountKeys.taproot && !taproot) return null;
  return { nativeSegwit, taproot };
}

const addressTypes: Partial<Record<string, PsbtApprovalAddressType>> = {
  pkh: 'p2pkh',
  sh: 'p2sh',
  wpkh: 'p2wpkh',
  wsh: 'p2wsh',
  tr: 'p2tr',
};

function decodeOutScript(script: Uint8Array) {
  return tryOrNull(() => btc.OutScript.decode(script));
}

function getDestination(script: Uint8Array, network: BtcNetwork): PsbtApprovalDestination {
  if (script[0] === opReturn && script[1] === runestoneTag)
    return { kind: 'runestone', dataHex: bytesToHex(script.slice(2)) };
  if (script[0] === opReturn) return { kind: 'op-return', dataHex: bytesToHex(script.slice(1)) };
  const decoded = decodeOutScript(script);
  if (!decoded) return { kind: 'unknown' };
  const type = addressTypes[decoded.type];
  if (!type) return { kind: 'unknown' };
  const isCanonical = tryOrNull(() => equalBytes(btc.OutScript.encode(decoded), script));
  if (!isCanonical) return { kind: 'unknown' };
  const address = tryOrNull(() => btc.Address(network).encode(decoded));
  return address ? { kind: 'address', type, address } : { kind: 'unknown' };
}

function getAccountScript(
  script: Uint8Array,
  accountScripts: AccountScripts
): PsbtApprovalAccountScript | null {
  if (accountScripts.nativeSegwit && equalBytes(script, accountScripts.nativeSegwit.script))
    return 'native-segwit';
  if (accountScripts.taproot && equalBytes(script, accountScripts.taproot.script)) return 'taproot';
  if (accountScripts.nativeSegwit && equalBytes(script, accountScripts.nativeSegwit.nestedScript))
    return 'nested-segwit';
  return null;
}

function isNativeWitnessProgram(script: Uint8Array) {
  const [versionOpcode = -1, pushLength = -1] = script;
  const isVersion =
    versionOpcode === 0 ||
    (versionOpcode >= witnessVersionOne && versionOpcode <= witnessVersionSixteen);
  return (
    isVersion &&
    pushLength >= minWitnessProgramLength &&
    pushLength <= maxWitnessProgramLength &&
    script.length === pushLength + 2
  );
}

interface RawPrevout {
  script: Uint8Array;
  amount: bigint;
  source: PsbtApprovalPrevout['source'];
  matchesOutpoint: boolean;
}

interface PreviousOutput {
  script: Uint8Array;
  amount: bigint;
}

type PreviousTransactions = Map<string, PreviousOutput[]>;

function parsePreviousTransactions(transactions: Uint8Array[]): PreviousTransactions | null {
  const byTransactionId: PreviousTransactions = new Map();
  const isValid = transactions.every(bytes => {
    const decoded = tryOrNull(() => btc.RawTx.decode(bytes));
    if (!decoded) return false;
    const stripped = tryOrNull(() =>
      btc.RawTx.encode({ ...decoded, segwitFlag: false, witnesses: undefined })
    );
    if (!stripped) return false;
    const outputs = decoded.outputs.flatMap(output => {
      const script: unknown = output.script;
      const amount: unknown = output.amount;
      return script instanceof Uint8Array && typeof amount === 'bigint' ? [{ script, amount }] : [];
    });
    if (outputs.length !== decoded.outputs.length) return false;
    byTransactionId.set(toTransactionId(stripped), outputs);
    return true;
  });
  return isValid ? byTransactionId : null;
}

function getSuppliedPrevout(
  input: TransactionInput,
  previousTransactions: PreviousTransactions
): RawPrevout | null {
  if (input.txid === undefined || input.index === undefined) return null;
  const outputs = previousTransactions.get(bytesToHex(input.txid));
  if (!outputs) return null;
  const output = outputs[input.index];
  const claimed = input.witnessUtxo;
  if (!output)
    return {
      script: claimed?.script ?? emptyBytes,
      amount: claimed?.amount ?? 0n,
      source: 'previous-transaction',
      matchesOutpoint: false,
    };
  const matchesClaim =
    !claimed || (equalBytes(claimed.script, output.script) && claimed.amount === output.amount);
  return {
    script: output.script,
    amount: output.amount,
    source: 'previous-transaction',
    matchesOutpoint: matchesClaim,
  };
}

function getRawPrevout(
  input: TransactionInput,
  previousTransactions: PreviousTransactions
): RawPrevout | null {
  if (!input.nonWitnessUtxo) {
    const supplied = getSuppliedPrevout(input, previousTransactions);
    if (supplied) return supplied;
  }
  if (input.nonWitnessUtxo) {
    if (input.index === undefined) return null;
    const output = input.nonWitnessUtxo.outputs[input.index];
    if (!output) return null;
    const previousTransaction = btc.RawTx.encode({
      ...input.nonWitnessUtxo,
      segwitFlag: false,
      witnesses: undefined,
    });
    const matchesOutpoint =
      input.txid !== undefined && toTransactionId(previousTransaction) === bytesToHex(input.txid);
    const script: unknown = output.script;
    const amount: unknown = output.amount;
    if (!(script instanceof Uint8Array) || typeof amount !== 'bigint') return null;
    const claimed = input.witnessUtxo;
    const matchesClaim =
      !claimed || (equalBytes(claimed.script, script) && claimed.amount === amount);
    return {
      script,
      amount,
      source: 'previous-transaction',
      matchesOutpoint: matchesOutpoint && matchesClaim,
    };
  }
  if (input.witnessUtxo)
    return {
      script: input.witnessUtxo.script,
      amount: input.witnessUtxo.amount,
      source: 'witness-utxo',
      matchesOutpoint: true,
    };
  return null;
}

function hasConsistentScripts(input: TransactionInput, prevoutScript: Uint8Array | null) {
  const decoded = prevoutScript ? decodeOutScript(prevoutScript) : null;
  const redeemType = input.redeemScript ? decodeOutScript(input.redeemScript)?.type : undefined;
  if (input.redeemScript && decoded?.type !== 'sh') return false;
  const isWitnessScriptHash =
    decoded?.type === 'wsh' || (decoded?.type === 'sh' && redeemType === 'wsh');
  if (input.witnessScript && !isWitnessScriptHash) return false;
  return true;
}

function getInputStatus(input: TransactionInput): PsbtApprovalInputStatus {
  const hasFinalScriptSig = (input.finalScriptSig?.length ?? 0) > 0;
  const hasFinalWitness = (input.finalScriptWitness?.length ?? 0) > 0;
  if (hasFinalScriptSig || hasFinalWitness) return 'finalized';
  const hasSignature =
    (input.partialSig?.length ?? 0) > 0 ||
    input.tapKeySig !== undefined ||
    (input.tapScriptSig?.length ?? 0) > 0;
  return hasSignature ? 'signed' : 'unsigned';
}

function computeLeafHash(script: Uint8Array, leafVersion: number) {
  return taggedHash(
    'TapLeaf',
    new Uint8Array([leafVersion]),
    btc.CompactSize.encode(BigInt(script.length)),
    script
  );
}

function computeMerkleRoot(leafHash: Uint8Array, merklePath: Uint8Array[]) {
  return merklePath.reduce(
    (node, sibling) =>
      btc.utils.compareBytes(node, sibling) < 0
        ? taggedHash('TapBranch', node, sibling)
        : taggedHash('TapBranch', sibling, node),
    leafHash
  );
}

function tweakKey(xOnly: Uint8Array, merkleRoot: Uint8Array) {
  return tryOrNull(() => btc.utils.taprootTweakPubkey(xOnly, merkleRoot));
}

const signatureOpcodes = new Set(['CHECKSIG', 'CHECKSIGVERIFY', 'CHECKSIGADD']);

function getKeyControl(script: Uint8Array, xOnly: Uint8Array): PsbtApprovalLeafControl | null {
  const decoded = tryOrNull(() => btc.Script.decode(script));
  if (!decoded) return null;
  const signsWithKey = decoded.some((element, index) => {
    const next = decoded[index + 1];
    return (
      element instanceof Uint8Array &&
      equalBytes(element, xOnly) &&
      typeof next === 'string' &&
      signatureOpcodes.has(next)
    );
  });
  if (!signsWithKey) return null;
  const [first, second] = decoded;
  const isSole =
    decoded.length === 2 &&
    first instanceof Uint8Array &&
    equalBytes(first, xOnly) &&
    second === 'CHECKSIG';
  return isSole ? 'sole' : 'joint';
}

type LeafCheck = { kind: 'skip' } | { kind: 'match'; leaf: PsbtApprovalLeaf } | { kind: 'bad' };

type TapLeafScript = NonNullable<TransactionInput['tapLeafScript']>[number];

function checkLeaf(entry: TapLeafScript, xOnly: Uint8Array, outputKey: Uint8Array): LeafCheck {
  const [controlBlock, scriptWithVersion] = entry;
  const leafVersion = scriptWithVersion[scriptWithVersion.length - 1];
  if (leafVersion === undefined) return { kind: 'bad' };
  const script = scriptWithVersion.slice(0, -1);
  const control = getKeyControl(script, xOnly);
  if (control === null) return { kind: 'skip' };
  const leafHash = computeLeafHash(script, leafVersion);
  const merkleRoot = computeMerkleRoot(leafHash, controlBlock.merklePath);
  const tweaked = tweakKey(controlBlock.internalKey, merkleRoot);
  if (!tweaked) return { kind: 'bad' };
  const [tweakedKey, parity] = tweaked;
  if (!equalBytes(tweakedKey, outputKey) || (controlBlock.version & 1) !== parity)
    return { kind: 'bad' };
  return {
    kind: 'match',
    leaf: {
      scriptHex: bytesToHex(script),
      leafVersion,
      leafHash: bytesToHex(leafHash),
      control: leafVersion === tapscriptLeafVersion ? control : 'joint',
      scriptBytes: script.length,
      controlBlockBytes: btc.TaprootControlBlock.encode(controlBlock).length,
    },
  };
}

interface MatchTaprootArgs {
  input: TransactionInput;
  prevoutScript: Uint8Array;
  accountScripts: AccountScripts;
  budget: { leaves: number };
}

function getKeyPath(
  input: TransactionInput,
  xOnly: Uint8Array,
  outputKey: Uint8Array,
  isAccountScript: boolean
): PsbtApprovalTaprootKeyPath | null {
  const merkleRoot = input.tapMerkleRoot ?? emptyBytes;
  const hasInternalKey = input.tapInternalKey !== undefined;
  if (input.tapInternalKey && !equalBytes(input.tapInternalKey, xOnly))
    return isAccountScript ? null : 'none';
  const tweaked = tweakKey(xOnly, merkleRoot);
  const isTweakedToOutput = tweaked !== null && equalBytes(tweaked[0], outputKey);
  if (!isTweakedToOutput) return hasInternalKey ? null : 'none';
  return merkleRoot.length === 0 ? 'standard' : 'tweaked';
}

function matchTaproot({
  input,
  prevoutScript,
  accountScripts,
  budget,
}: MatchTaprootArgs): PsbtApprovalAccountMatch | null {
  const taproot = accountScripts.taproot;
  if (!taproot) return { kind: 'none' };
  const decoded = decodeOutScript(prevoutScript);
  if (decoded?.type !== 'tr') return { kind: 'none' };
  const isAccountScript = equalBytes(prevoutScript, taproot.script);
  const keyPath = getKeyPath(input, taproot.xOnly, decoded.pubkey, isAccountScript);
  if (keyPath === null) return { kind: 'inconsistent' };
  const checks: LeafCheck[] = [];
  const entries = input.tapLeafScript ?? [];
  for (const entry of entries) {
    budget.leaves -= 1;
    if (budget.leaves < 0) return null;
    checks.push(checkLeaf(entry, taproot.xOnly, decoded.pubkey));
  }
  if (checks.some(check => check.kind === 'bad')) return { kind: 'inconsistent' };
  const leaves = checks.flatMap(check => (check.kind === 'match' ? [check.leaf] : []));
  if (keyPath === 'none' && leaves.length === 0)
    return isAccountScript ? { kind: 'inconsistent' } : { kind: 'none' };
  return { kind: 'taproot', keyPath, hasInternalKey: input.tapInternalKey !== undefined, leaves };
}

interface InputRead {
  reading: PsbtApprovalInputReading;
  isWitnessOnly: boolean;
}

const noMatch: PsbtApprovalAccountMatch = { kind: 'none' };

function getWitnessBytes(witness: Uint8Array[] | undefined) {
  if (!witness || witness.length === 0) return null;
  return tryOrNull(() => btc.RawWitness.encode(witness).length);
}

interface ReadContext {
  network: BtcNetwork;
  accountScripts: AccountScripts;
  previousTransactions: PreviousTransactions;
  budget: { leaves: number };
}

function readInput(input: TransactionInput, context: ReadContext): InputRead | null {
  const { network, accountScripts, previousTransactions, budget } = context;
  if (input.txid === undefined || input.index === undefined) return null;
  const rawPrevout = getRawPrevout(input, previousTransactions);
  const prevout: PsbtApprovalPrevout | null = rawPrevout
    ? {
        scriptHex: bytesToHex(rawPrevout.script),
        destination: getDestination(rawPrevout.script, network),
        accountScript: getAccountScript(rawPrevout.script, accountScripts),
        amount: rawPrevout.amount,
        source: rawPrevout.source,
        matchesOutpoint: rawPrevout.matchesOutpoint,
      }
    : null;
  const taprootMatch = rawPrevout
    ? matchTaproot({ input, prevoutScript: rawPrevout.script, accountScripts, budget })
    : noMatch;
  if (taprootMatch === null) return null;
  const accountMatch: PsbtApprovalAccountMatch =
    prevout?.accountScript === 'native-segwit' ? { kind: 'native-segwit' } : taprootMatch;
  const hasFinalScriptSig = (input.finalScriptSig?.length ?? 0) > 0;
  return {
    isWitnessOnly:
      !hasFinalScriptSig && rawPrevout !== null && isNativeWitnessProgram(rawPrevout.script),
    reading: {
      txid: bytesToHex(input.txid),
      vout: input.index,
      sequence: input.sequence ?? btc.DEFAULT_SEQUENCE,
      prevout,
      sighashType: input.sighashType ?? null,
      hasConsistentScripts: hasConsistentScripts(input, rawPrevout?.script ?? null),
      status: getInputStatus(input),
      hasFinalScriptSig,
      hasUtxoData: input.witnessUtxo !== undefined || input.nonWitnessUtxo !== undefined,
      finalScriptSigBytes: input.finalScriptSig?.length ?? 0,
      finalWitnessBytes: getWitnessBytes(input.finalScriptWitness),
      accountMatch,
    },
  };
}

function readOutput(
  transaction: btc.Transaction,
  index: number,
  network: BtcNetwork,
  accountScripts: AccountScripts
): PsbtApprovalOutputReading | null {
  const output = transaction.getOutput(index);
  if (!output.script || output.amount === undefined) return null;
  return {
    scriptHex: bytesToHex(output.script),
    amount: output.amount,
    destination: getDestination(output.script, network),
    accountScript: getAccountScript(output.script, accountScripts),
  };
}

function readInputs(
  transaction: btc.Transaction,
  network: BtcNetwork,
  accountScripts: AccountScripts,
  previousTransactions: PreviousTransactions
) {
  const budget = { leaves: maxVerifiedLeaves };
  const context: ReadContext = { network, accountScripts, previousTransactions, budget };
  const reads: InputRead[] = [];
  const allRead = Array.from({ length: transaction.inputsLength }).every((_, index) => {
    const read = readInput(transaction.getInput(index), context);
    if (read) reads.push(read);
    return read !== null;
  });
  if (budget.leaves < 0) return 'psbt-too-complex';
  if (!allRead) return 'undecodable-psbt';
  return reads;
}

function lengthOf(value: unknown) {
  return Array.isArray(value) ? value.length : null;
}

function getDeclaredCounts(global: {
  unsignedTx?: unknown;
  inputCount?: number;
  outputCount?: number;
  version?: number;
}) {
  if ((global.version ?? 0) !== 0)
    return { inputs: global.inputCount ?? null, outputs: global.outputCount ?? null };
  const { unsignedTx } = global;
  if (typeof unsignedTx !== 'object' || unsignedTx === null) return null;
  return {
    inputs: 'inputs' in unsignedTx ? lengthOf(unsignedTx.inputs) : null,
    outputs: 'outputs' in unsignedTx ? lengthOf(unsignedTx.outputs) : null,
  };
}

function hasExactMapCounts(psbt: Uint8Array) {
  const parsed = tryOrNull(() => RawPSBTV0.decode(psbt)) ?? tryOrNull(() => RawPSBTV2.decode(psbt));
  if (!parsed) return false;
  const declared = getDeclaredCounts(parsed.global);
  return (
    declared !== null &&
    parsed.inputs.length === declared.inputs &&
    parsed.outputs.length === declared.outputs
  );
}

function hasConflictingLockTimes(transaction: btc.Transaction) {
  const requirements = Array.from({ length: transaction.inputsLength }, (_, index) => {
    const input = transaction.getInput(index);
    return {
      time: input.requiredTimeLocktime !== undefined,
      height: input.requiredHeightLocktime !== undefined,
    };
  });
  const needsTimeOnly = requirements.some(input => input.time && !input.height);
  const needsHeightOnly = requirements.some(input => input.height && !input.time);
  return needsTimeOnly && needsHeightOnly;
}

function decodeTransaction(psbt: Uint8Array) {
  if (!hasExactMapCounts(psbt)) return null;
  return tryOrNull(() => btc.Transaction.fromPSBT(psbt));
}

export function readPsbtForApproval({
  psbt,
  network,
  accountKeys,
  previousTransactions = [],
}: ReadPsbtForApprovalArgs): PsbtApprovalReadingResult {
  const btcNetwork = getBtcSignerLibNetworkConfigByMode(network);
  const accountScripts = getAccountScripts(accountKeys, btcNetwork);
  if (!accountScripts) return { ok: false, reason: 'invalid-account-key' };
  const suppliedTransactions = parsePreviousTransactions(previousTransactions);
  if (!suppliedTransactions) return { ok: false, reason: 'invalid-previous-transactions' };
  const transaction = decodeTransaction(psbt);
  if (!transaction) return { ok: false, reason: 'undecodable-psbt' };
  if (transaction.inputsLength > maxInputs || transaction.outputsLength > maxOutputs)
    return { ok: false, reason: 'psbt-too-complex' };
  if (hasConflictingLockTimes(transaction)) return { ok: false, reason: 'conflicting-lock-time' };
  const inputReads = readInputs(transaction, btcNetwork, accountScripts, suppliedTransactions);
  if (typeof inputReads === 'string') return { ok: false, reason: inputReads };
  const outputs = Array.from({ length: transaction.outputsLength }, (_, index) =>
    readOutput(transaction, index, btcNetwork, accountScripts)
  );
  const unsignedTransaction = tryOrNull(() => transaction.unsignedTx);
  if (!unsignedTransaction || outputs.some(output => output === null))
    return { ok: false, reason: 'undecodable-psbt' };
  const inputs = inputReads.map(read => read.reading);
  const isWitnessOnly = inputReads.every(read => read.isWitnessOnly);
  return {
    ok: true,
    reading: {
      version: transaction.version,
      lockTime: transaction.lockTime,
      transactionId: isWitnessOnly ? toTransactionId(unsignedTransaction) : null,
      unsignedSize: unsignedTransaction.length,
      accountAddresses: {
        nativeSegwit: accountScripts.nativeSegwit?.address ?? null,
        taproot: accountScripts.taproot?.address ?? null,
      },
      inputs,
      outputs: outputs.filter(output => output !== null),
    },
  };
}
