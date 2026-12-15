import { bytesToHex } from '@noble/hashes/utils';
import { ProjectivePoint } from '@noble/secp256k1';
import * as btc from '@scure/btc-signer';
import { TAP_LEAF_VERSION, tapLeafHash } from '@scure/btc-signer/payment';
import { type TransactionInput } from '@scure/btc-signer/psbt';
import { equalBytes, sha256x2, tagSchnorr } from '@scure/btc-signer/utils';

import type { BitcoinNetworkModes } from '@leather.io/models';

import { getBtcSignerLibNetworkConfigByMode } from '../utils/bitcoin.network';
import type {
  PsbtApprovalAccountAddresses,
  PsbtApprovalAccountKeys,
  PsbtApprovalAccountMatch,
  PsbtApprovalAccountScript,
  PsbtApprovalAddressType,
  PsbtApprovalDestination,
  PsbtApprovalInputReading,
  PsbtApprovalInputStatus,
  PsbtApprovalLeaf,
  PsbtApprovalLeafControl,
  PsbtApprovalOutputReading,
  PsbtApprovalPrevout,
  PsbtApprovalReadingResult,
  PsbtApprovalTaprootKeyPath,
  ReadPsbtForApprovalArgs,
} from './psbt-approval-reading.types';
import { scanPsbtMaps, tryOrNull } from './psbt-approval-scan';

export const maxPsbtApprovalBytes = 4 * 1024 * 1024;
const opReturn = 0x6a;
const compressedPublicKeyLength = 33;
const xOnlyPublicKeyLength = 32;
const evenKeyPrefix = 0x02;
const oddKeyPrefix = 0x03;
const maxVerifiedLeaves = 256;
const maxInputs = 4000;
const maxOutputs = 4000;
const maxPublicKeyEntries = 2_000;
const maxPreviousTransactions = 1_000;
const maxPreviousTransactionBytes = 4_000_000;
const maxPreviousTransactionsBytes = 8_000_000;
const witnessVersionOne = 0x51;
const witnessVersionSixteen = 0x60;
const minWitnessProgramLength = 2;
const maxWitnessProgramLength = 40;
const emptyBytes = new Uint8Array(0);

interface AccountScripts {
  nativeSegwit: {
    script: Uint8Array;
    address: string;
    nestedScript: Uint8Array;
    xOnly: Uint8Array;
    keyPathScript: Uint8Array;
  } | null;
  taproot: { script: Uint8Array; address: string; xOnly: Uint8Array } | null;
}

type BtcNetwork = ReturnType<typeof getBtcSignerLibNetworkConfigByMode>;

function toTransactionId(bytes: Uint8Array) {
  return bytesToHex(sha256x2(bytes).reverse());
}

export function toXOnlyAccountKey(publicKey: Uint8Array) {
  if (publicKey.length === xOnlyPublicKeyLength) return publicKey;
  const [prefix] = publicKey;
  const hasKeyPrefix = prefix === evenKeyPrefix || prefix === oddKeyPrefix;
  if (publicKey.length === compressedPublicKeyLength && hasKeyPrefix) return publicKey.slice(1);
  return null;
}

function getNativeSegwitScript(publicKey: Uint8Array, network: BtcNetwork) {
  if (publicKey.length !== compressedPublicKeyLength) return null;
  if (!tryOrNull(() => ProjectivePoint.fromHex(publicKey))) return null;
  const payment = tryOrNull(() => btc.p2wpkh(publicKey, network));
  if (!payment?.address) return null;
  const nested = tryOrNull(() => btc.p2sh(payment, network));
  if (!nested) return null;
  const xOnly = publicKey.slice(1);
  const keyPath = tryOrNull(() => btc.p2tr(xOnly, undefined, network));
  if (!keyPath) return null;
  return {
    script: payment.script,
    address: payment.address,
    nestedScript: nested.script,
    xOnly,
    keyPathScript: keyPath.script,
  };
}

function getTaprootScript(publicKey: Uint8Array, network: BtcNetwork) {
  const xOnly = toXOnlyAccountKey(publicKey);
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

export function readAccountAddressesForApproval(
  accountKeys: PsbtApprovalAccountKeys,
  network: BitcoinNetworkModes
): PsbtApprovalAccountAddresses | null {
  const scripts = getAccountScripts(accountKeys, getBtcSignerLibNetworkConfigByMode(network));
  if (!scripts) return null;
  return {
    nativeSegwit: scripts.nativeSegwit?.address ?? null,
    taproot: scripts.taproot?.address ?? null,
  };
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

function hasAllowedSizes(transactions: Uint8Array[]) {
  if (transactions.length > maxPreviousTransactions) return false;
  const totalBytes = transactions.reduce((total, bytes) => total + bytes.length, 0);
  return (
    totalBytes <= maxPreviousTransactionsBytes &&
    transactions.every(bytes => bytes.length <= maxPreviousTransactionBytes)
  );
}

function parsePreviousTransactions(transactions: Uint8Array[]): PreviousTransactions | null {
  if (!hasAllowedSizes(transactions)) return null;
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

function hasFinalScriptSig(input: TransactionInput) {
  return (input.finalScriptSig?.length ?? 0) > 0;
}

function getInputStatus(input: TransactionInput): PsbtApprovalInputStatus {
  const hasFinalWitness = (input.finalScriptWitness?.length ?? 0) > 0;
  if (hasFinalScriptSig(input) || hasFinalWitness) return 'finalized';
  const hasSignature =
    (input.partialSig?.length ?? 0) > 0 ||
    input.tapKeySig !== undefined ||
    (input.tapScriptSig?.length ?? 0) > 0;
  return hasSignature ? 'signed' : 'unsigned';
}

function computeMerkleRoot(leafHash: Uint8Array, merklePath: Uint8Array[]) {
  return merklePath.reduce(
    (node, sibling) =>
      btc.utils.compareBytes(node, sibling) < 0
        ? tagSchnorr('TapBranch', node, sibling)
        : tagSchnorr('TapBranch', sibling, node),
    leafHash
  );
}

function tweakKey(xOnly: Uint8Array, merkleRoot: Uint8Array) {
  return tryOrNull(() => btc.utils.taprootTweakPubkey(xOnly, merkleRoot));
}

type DecodedScript = ReturnType<typeof btc.Script.decode>;

function hasKeyPush(decoded: DecodedScript, xOnly: Uint8Array) {
  return decoded.some(element => element instanceof Uint8Array && equalBytes(element, xOnly));
}

function getKeyControl(decoded: DecodedScript, xOnly: Uint8Array): PsbtApprovalLeafControl | null {
  if (!hasKeyPush(decoded, xOnly)) return null;
  const [first, second] = decoded;
  const isSole =
    decoded.length === 2 &&
    first instanceof Uint8Array &&
    equalBytes(first, xOnly) &&
    second === 'CHECKSIG';
  return isSole ? 'sole' : 'joint';
}

interface LeafKeys {
  taproot: Uint8Array | null;
  nativeSegwit: Uint8Array | null;
}

function getLeafKeys({ taproot, nativeSegwit }: AccountScripts): LeafKeys {
  const taprootKey = taproot?.xOnly ?? null;
  const nativeSegwitKey = nativeSegwit?.xOnly ?? null;
  const isSameKey =
    taprootKey !== null && nativeSegwitKey !== null && equalBytes(taprootKey, nativeSegwitKey);
  return { taproot: taprootKey, nativeSegwit: isSameKey ? null : nativeSegwitKey };
}

type LeafCheck = { kind: 'skip' } | { kind: 'match'; leaf: PsbtApprovalLeaf } | { kind: 'bad' };

type TapLeafScript = NonNullable<TransactionInput['tapLeafScript']>[number];

function checkLeaf(entry: TapLeafScript, keys: LeafKeys, outputKey: Uint8Array): LeafCheck {
  const [controlBlock, scriptWithVersion] = entry;
  const leafVersion = scriptWithVersion[scriptWithVersion.length - 1];
  if (leafVersion === undefined) return { kind: 'bad' };
  const script = scriptWithVersion.slice(0, -1);
  const decoded = tryOrNull(() => btc.Script.decode(script));
  if (!decoded) return { kind: 'skip' };
  if (keys.nativeSegwit && hasKeyPush(decoded, keys.nativeSegwit)) return { kind: 'bad' };
  const control = keys.taproot ? getKeyControl(decoded, keys.taproot) : null;
  if (control === null) return { kind: 'skip' };
  const leafHash = tapLeafHash(script, leafVersion);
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
      control: leafVersion === TAP_LEAF_VERSION ? control : 'joint',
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

function isKeyPathOf(input: TransactionInput, xOnly: Uint8Array, outputKey: Uint8Array) {
  const tweaked = tweakKey(xOnly, input.tapMerkleRoot ?? emptyBytes);
  return tweaked !== null && equalBytes(tweaked[0], outputKey);
}

function isNativeSegwitKeyPath(
  input: TransactionInput,
  nativeSegwit: NonNullable<AccountScripts['nativeSegwit']>,
  prevoutScript: Uint8Array,
  outputKey: Uint8Array
) {
  if (!input.tapMerkleRoot) return equalBytes(prevoutScript, nativeSegwit.keyPathScript);
  const isInternalKey =
    input.tapInternalKey !== undefined && equalBytes(input.tapInternalKey, nativeSegwit.xOnly);
  return isInternalKey && isKeyPathOf(input, nativeSegwit.xOnly, outputKey);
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
  if (!isKeyPathOf(input, xOnly, outputKey)) return hasInternalKey ? null : 'none';
  return merkleRoot.length === 0 ? 'standard' : 'tweaked';
}

function matchTaproot({
  input,
  prevoutScript,
  accountScripts,
  budget,
}: MatchTaprootArgs): PsbtApprovalAccountMatch | null {
  const { taproot } = accountScripts;
  const keys = getLeafKeys(accountScripts);
  if (!keys.taproot && !keys.nativeSegwit) return { kind: 'none' };
  const decoded = decodeOutScript(prevoutScript);
  if (decoded?.type !== 'tr') return { kind: 'none' };
  const entries = input.tapLeafScript ?? [];
  budget.leaves -= entries.length;
  if (budget.leaves < 0) return null;
  const checks = entries.map(entry => checkLeaf(entry, keys, decoded.pubkey));
  if (checks.some(check => check.kind === 'bad')) return { kind: 'inconsistent' };
  const nativeSegwit = keys.nativeSegwit ? accountScripts.nativeSegwit : null;
  if (nativeSegwit && isNativeSegwitKeyPath(input, nativeSegwit, prevoutScript, decoded.pubkey))
    return { kind: 'inconsistent' };
  if (!taproot) return { kind: 'none' };
  const isAccountScript = equalBytes(prevoutScript, taproot.script);
  const keyPath = getKeyPath(input, taproot.xOnly, decoded.pubkey, isAccountScript);
  if (keyPath === null) return { kind: 'inconsistent' };
  const leaves = checks.flatMap(check => (check.kind === 'match' ? [check.leaf] : []));
  if (keyPath === 'none' && leaves.length === 0)
    return isAccountScript ? { kind: 'inconsistent' } : { kind: 'none' };
  return { kind: 'taproot', keyPath, hasInternalKey: input.tapInternalKey !== undefined, leaves };
}

interface InputRead {
  reading: PsbtApprovalInputReading;
  isWitnessOnly: boolean;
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
  const taprootMatch: PsbtApprovalAccountMatch | null = rawPrevout
    ? matchTaproot({ input, prevoutScript: rawPrevout.script, accountScripts, budget })
    : { kind: 'none' };
  if (taprootMatch === null) return null;
  const accountMatch: PsbtApprovalAccountMatch =
    prevout?.accountScript === 'native-segwit' ? { kind: 'native-segwit' } : taprootMatch;
  const hasPsbtUtxo = input.witnessUtxo !== undefined || input.nonWitnessUtxo !== undefined;
  return {
    isWitnessOnly:
      !hasFinalScriptSig(input) && rawPrevout !== null && isNativeWitnessProgram(rawPrevout.script),
    reading: {
      txid: bytesToHex(input.txid),
      vout: input.index,
      sequence: input.sequence ?? btc.DEFAULT_SEQUENCE,
      prevout,
      sighashType: input.sighashType ?? null,
      hasConsistentScripts: hasConsistentScripts(input, rawPrevout?.script ?? null),
      status: getInputStatus(input),
      hasUtxoData: rawPrevout !== null && hasPsbtUtxo,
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

function deriveReading({
  psbt,
  network,
  accountKeys,
  previousTransactions = [],
}: ReadPsbtForApprovalArgs): PsbtApprovalReadingResult {
  if (psbt.length > maxPsbtApprovalBytes) return { ok: false, reason: 'psbt-too-large' };
  const btcNetwork = getBtcSignerLibNetworkConfigByMode(network);
  const accountScripts = getAccountScripts(accountKeys, btcNetwork);
  if (!accountScripts) return { ok: false, reason: 'invalid-account-key' };
  const suppliedTransactions = parsePreviousTransactions(previousTransactions);
  if (!suppliedTransactions) return { ok: false, reason: 'invalid-previous-transactions' };
  const scan = scanPsbtMaps(psbt);
  if (!scan) return { ok: false, reason: 'undecodable-psbt' };
  const transactionMaps = scan.maps - 1;
  if (scan.publicKeyEntries > maxPublicKeyEntries || transactionMaps > maxInputs + maxOutputs)
    return { ok: false, reason: 'psbt-too-complex' };
  const transaction = tryOrNull(() => btc.Transaction.fromPSBT(psbt));
  if (!transaction || transaction.inputsLength + transaction.outputsLength !== transactionMaps)
    return { ok: false, reason: 'undecodable-psbt' };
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

export function readPsbtForApproval(args: ReadPsbtForApprovalArgs): PsbtApprovalReadingResult {
  try {
    return deriveReading(args);
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
