import { type KeyInfo, type OutputInstance, checksum } from '@bitcoinerlab/descriptors-core';
import ecc from '@bitcoinerlab/secp256k1';
import { ripemd160 } from '@noble/hashes/ripemd160';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { OpToNum, RawOutput, RawTx, VarBytes } from '@scure/btc-signer/script';
import { concatBytes, equalBytes, sha256x2 } from '@scure/btc-signer/utils';
import { script as bitcoinScript } from 'bitcoinjs-lib';

import { deriveKeychainFromXpub } from '@leather.io/crypto';
import type { BitcoinNetworkModes } from '@leather.io/models';

import { parseBondLockScript } from '../descriptors/bond-lock-script';
import { reconstructBondDescriptor } from '../descriptors/bond-template';
import { resolveLedgerSignableDescriptor } from '../descriptors/ledger-descriptor-resolver';
import {
  type WshDescriptorPreimage,
  compileWshDescriptor,
  extractWshDescriptorPreimages,
  findAccountDescriptorKey,
  getWshDescriptorNetwork,
  isP2wpkhScriptCode,
  makeWshDescriptorInstance,
  meetsWshDescriptorTimeLocks,
} from '../descriptors/wsh-descriptor';
import { getBtcSignerLibNetworkConfigByMode } from '../utils/bitcoin.network';
import {
  bitcoinNetworkModeToCoreNetworkMode,
  deriveAddressIndexZeroFromAccount,
  getAddressFromOutScript,
} from '../utils/bitcoin.utils';
import { tryOrNull } from './psbt-approval-decode';
import type {
  PsbtApprovalPolicyFailure,
  PsbtApprovalPolicyInput,
  PsbtApprovalPolicyKey,
  PsbtApprovalPolicyRefusal,
  PsbtApprovalPolicyRegistrationResult,
  PsbtApprovalPolicyResult,
  PsbtApprovalPolicyScript,
  PsbtApprovalPolicyTrust,
  PsbtApprovalSavedPolicy,
  ReadPolicyRegistrationForApprovalArgs,
  ReadPsbtPolicyForApprovalArgs,
} from './psbt-approval-policy.types';
import { getPolicyWitnessBounds } from './psbt-approval-size';

const maxPolicyDescriptorLength = 8_000;
export const maxSavedPolicies = 20;
const maxSatisfactionPlans = 8;
const maxPreimages = 256;
const maxSignatureChecks = 400;
const maxSignerCombinations = 500;
const maxLedgerKeyDerivations = 64;
const compressedPublicKeyLength = 33;
const maxMultisigKeys = 20;
const checksumSeparator = '#';
const keyWildcard = '*';
const sighashAll = 0x01;
const sighashAnyoneCanPay = 0x80;
const sighashNone = 0x02;
const sighashSingle = 0x03;
const sighashOutputMask = 0x1f;
const emptyHash = new Uint8Array(32);
const finalSequence = 0xffffffff;
const keyOriginPattern = /\[[^\]]*\]/g;
const deepKeyPathPattern = /(?:\/[^/,()]+){3}/;

type BtcNetwork = ReturnType<typeof getBtcSignerLibNetworkConfigByMode>;

function refused(reason: PsbtApprovalPolicyRefusal): PsbtApprovalPolicyResult {
  return { status: 'refused', reason };
}

function failed(reason: PsbtApprovalPolicyFailure): PsbtApprovalPolicyResult {
  return { status: 'failed', reason };
}

function readAccountKey(extendedKey: string) {
  return tryOrNull(() => {
    const keychain = deriveKeychainFromXpub(extendedKey);
    const firstAddressKey = deriveAddressIndexZeroFromAccount(keychain).publicKey;
    return keychain.privateKey || !firstAddressKey ? null : { keychain, firstAddressKey };
  });
}

export function isAccountExtendedKey(extendedKey: string, nativeSegwitKey: Uint8Array | null) {
  const account = readAccountKey(extendedKey);
  return (
    account !== null &&
    nativeSegwitKey !== null &&
    equalBytes(account.firstAddressKey, nativeSegwitKey)
  );
}

function isReadableDescriptor(descriptor: string) {
  return (
    descriptor.length <= maxPolicyDescriptorLength &&
    !deepKeyPathPattern.test(descriptor.replace(keyOriginPattern, ''))
  );
}

type ScriptOp = ReturnType<typeof btc.Script.decode>[number];

function toScriptNumber(op: ScriptOp | undefined) {
  if (op === undefined) return null;
  return tryOrNull(() => OpToNum(op)) ?? null;
}

function isCompressedKey(op: ScriptOp) {
  return op instanceof Uint8Array && op.length === compressedPublicKeyLength;
}

function readMultisig(witnessScript: Uint8Array) {
  const ops = tryOrNull(() => btc.Script.decode(witnessScript));
  if (!ops || ops.at(-1) !== 'CHECKMULTISIG') return null;
  const threshold = toScriptNumber(ops[0]);
  const keyCount = toScriptNumber(ops.at(-2));
  const keys = ops.slice(1, -2);
  if (threshold === null || keyCount === null || keys.length !== keyCount) return null;
  if (keyCount > maxMultisigKeys) return null;
  if (threshold < 1 || threshold > keyCount || !keys.every(isCompressedKey)) return null;
  const publicKeys = keys.flatMap(key => (key instanceof Uint8Array ? [bytesToHex(key)] : []));
  return { threshold, publicKeys };
}

function toPublicKeys(keys: KeyInfo[]) {
  return [...new Set(keys.flatMap(key => (key.pubkey ? [bytesToHex(key.pubkey)] : [])))];
}

function readPolicyScript(witnessScript: Uint8Array, keyCount: number): PsbtApprovalPolicyScript {
  const bond = parseBondLockScript(witnessScript);
  if (bond)
    return {
      kind: 'bond',
      threshold: bond.threshold,
      keyCount: bond.stakerPubkeys.length,
      unlockHeight: bond.unlockHeight,
      hash: bond.hashHex,
      counterpartyKey: bond.covenantPubkey,
    };
  const threshold = readMultisig(witnessScript)?.threshold ?? null;
  return threshold === null ? { kind: 'miniscript' } : { kind: 'multisig', threshold, keyCount };
}

function toPolicyKeys(publicKeys: string[], script: PsbtApprovalPolicyScript) {
  return publicKeys.map(
    (publicKey): PsbtApprovalPolicyKey => ({
      publicKey,
      role:
        script.kind === 'bond' && publicKey === script.counterpartyKey ? 'counterparty' : 'signer',
    })
  );
}

function toKeySetId(publicKeys: string[]) {
  return [...publicKeys].sort().join(',');
}

interface SavedMultisig {
  threshold: number;
  keySetId: string;
  keyExpressions: string[];
}

interface SavedPolicy {
  address: string;
  scriptHex: string;
  multisig: SavedMultisig | null;
}

function compileSavedPolicy(
  { address, descriptor }: PsbtApprovalSavedPolicy,
  network: BtcNetwork
): SavedPolicy | null {
  if (!isReadableDescriptor(descriptor)) return null;
  const compiled = tryOrNull(() => compileWshDescriptor(descriptor));
  if (!compiled) return null;
  const compiledAddress = tryOrNull(() => getAddressFromOutScript(compiled.scriptPubKey, network));
  if (!compiledAddress || compiledAddress !== address) return null;
  const threshold = readMultisig(compiled.witnessScript)?.threshold ?? null;
  return {
    address,
    scriptHex: bytesToHex(compiled.scriptPubKey),
    multisig:
      threshold === null
        ? null
        : {
            threshold,
            keySetId: toKeySetId(toPublicKeys(compiled.keys)),
            keyExpressions: compiled.keys.map(key => key.keyExpression),
          },
  };
}

function compileSavedPolicies(savedPolicies: PsbtApprovalSavedPolicy[], network: BtcNetwork) {
  if (savedPolicies.length > maxSavedPolicies) return null;
  const compiled = savedPolicies
    .map(saved => compileSavedPolicy(saved, network))
    .filter(saved => saved !== null);
  return compiled.length === savedPolicies.length ? compiled : null;
}

type BondScript = Extract<PsbtApprovalPolicyScript, { kind: 'bond' }>;

function isBondOfSavedPolicy(
  { multisig }: SavedPolicy,
  script: BondScript,
  signerSetId: string,
  scriptHex: string
) {
  if (!multisig) return false;
  if (multisig.threshold !== script.threshold || multisig.keySetId !== signerSetId) return false;
  const rebuiltScriptHex = tryOrNull(() => {
    const rebuilt = reconstructBondDescriptor({
      unlockHeight: script.unlockHeight,
      hash: script.hash,
      covenantPubkey: script.counterpartyKey,
      threshold: multisig.threshold,
      keyExpressions: multisig.keyExpressions,
    });
    return bytesToHex(compileWshDescriptor(rebuilt).scriptPubKey);
  });
  return rebuiltScriptHex === scriptHex;
}

function getTrust(
  scriptHex: string,
  script: PsbtApprovalPolicyScript,
  signerKeys: string[],
  savedPolicies: SavedPolicy[]
): PsbtApprovalPolicyTrust {
  if (savedPolicies.some(saved => saved.scriptHex === scriptHex)) return { status: 'saved' };
  if (script.kind !== 'bond') return { status: 'unverified' };
  const signerSetId = toKeySetId(signerKeys);
  const parentPolicy = savedPolicies.find(saved =>
    isBondOfSavedPolicy(saved, script, signerSetId, scriptHex)
  );
  return parentPolicy
    ? { status: 'bond-of-saved', savedPolicyAddress: parentPolicy.address }
    : { status: 'unverified' };
}

function toUint32Bytes(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value >>> 0, true);
  return bytes;
}

type SignatureHasher = (index: number, hashType: number, amount: bigint) => Uint8Array;

function makeSignatureHasher(transaction: btc.Transaction, scriptCode: Uint8Array) {
  const { version, outputs, lockTime } = RawTx.decode(transaction.unsignedTx);
  const inputs = Array.from({ length: transaction.inputsLength }, (_, index) =>
    transaction.getInput(index)
  );
  const outpoints = inputs.map(({ txid = emptyHash, index = 0 }) =>
    concatBytes(Uint8Array.from(txid).reverse(), toUint32Bytes(index))
  );
  const sequences = inputs.map(({ sequence = finalSequence }) => toUint32Bytes(sequence));
  const encodedOutputs = outputs.map(output => RawOutput.encode(output));
  const prevoutsHash = sha256x2(...outpoints);
  const sequencesHash = sha256x2(...sequences);
  const outputsHash = sha256x2(...encodedOutputs);
  const versionBytes = toUint32Bytes(version);
  const lockTimeBytes = toUint32Bytes(lockTime);
  const encodedScriptCode = VarBytes.encode(scriptCode);

  function getOutputsHash(index: number, outputMode: number) {
    if (outputMode === sighashNone) return emptyHash;
    if (outputMode !== sighashSingle) return outputsHash;
    const output = encodedOutputs[index];
    return output ? sha256x2(output) : emptyHash;
  }

  return function hashSignature(index: number, hashType: number, amount: bigint) {
    const outpoint = outpoints[index];
    const sequence = sequences[index];
    if (!outpoint || !sequence) throw new Error('Input index out of range');
    const outputMode = hashType & sighashOutputMask;
    const isAnyoneCanPay = (hashType & sighashAnyoneCanPay) !== 0;
    const commitsToSequences = !isAnyoneCanPay && outputMode === sighashAll;
    const amountBytes = new Uint8Array(8);
    new DataView(amountBytes.buffer).setBigUint64(0, amount, true);
    return sha256x2(
      versionBytes,
      isAnyoneCanPay ? emptyHash : prevoutsHash,
      commitsToSequences ? sequencesHash : emptyHash,
      outpoint,
      encodedScriptCode,
      amountBytes,
      sequence,
      getOutputsHash(index, outputMode),
      lockTimeBytes,
      toUint32Bytes(hashType)
    );
  };
}

interface PolicyContext {
  transaction: btc.Transaction;
  amounts: (bigint | undefined)[];
  finalized: boolean[];
  descriptor: string;
  witnessScript: Uint8Array;
  script: PsbtApprovalPolicyScript;
  policyKeys: Set<string>;
  signerKeys: Set<string>;
  accountKey: string;
  hashSignature: SignatureHasher;
  preimages: WshDescriptorPreimage[] | null;
  plans: Map<string, OutputInstance | null>;
}

type TransactionInput = ReturnType<btc.Transaction['getInput']>;

interface CheckedSignature {
  key: string;
  hashType: number;
}

function checkSignatures(context: PolicyContext, index: number, input: TransactionInput) {
  const hashes = new Map<number, Uint8Array>();
  const amount = context.amounts[index] ?? 0n;
  return (input.partialSig ?? []).map(([publicKey, signature]): CheckedSignature | null => {
    const key = bytesToHex(publicKey);
    if (!context.policyKeys.has(key)) return null;
    return tryOrNull(() => {
      const decoded = bitcoinScript.signature.decode(signature);
      const { hashType } = decoded;
      const hash = hashes.get(hashType) ?? context.hashSignature(index, hashType, amount);
      hashes.set(hashType, hash);
      return ecc.verify(hash, publicKey, decoded.signature) ? { key, hashType } : null;
    });
  });
}

function countSignerCombinations(signers: number, threshold: number) {
  return Array.from({ length: threshold }).reduce<number>(
    (total, _, position) => (total * (signers - position)) / (position + 1),
    1
  );
}

function planSatisfaction(context: PolicyContext, signers: string[]) {
  if (context.preimages === null) return undefined;
  const planKey = [...signers].sort().join(',');
  if (context.plans.has(planKey)) return context.plans.get(planKey);
  if (context.plans.size >= maxSatisfactionPlans) return undefined;
  const { preimages } = context;
  const plan = tryOrNull(() => {
    const instance = makeWshDescriptorInstance(context.descriptor, 0, {
      preimages,
      signersPubKeys: signers.map(hexToBytes),
    });
    instance.getLockTime();
    return instance;
  });
  context.plans.set(planKey, plan);
  return plan;
}

function canFinalize(context: PolicyContext, input: TransactionInput, signers: string[]) {
  const { script } = context;
  if (script.kind === 'miniscript') return null;
  const counted = signers.filter(signer => context.signerKeys.has(signer)).length;
  if (counted < script.threshold) return false;
  if (script.kind === 'multisig')
    return countSignerCombinations(counted, script.threshold) > maxSignerCombinations ? null : true;
  const plan = planSatisfaction(context, signers);
  if (plan === undefined) return null;
  if (plan === null) return false;
  const meetsTimeLocks = tryOrNull(() =>
    meetsWshDescriptorTimeLocks({
      instance: plan,
      lockTime: context.transaction.lockTime,
      version: context.transaction.version,
      sequence: input.sequence ?? btc.DEFAULT_SEQUENCE,
    })
  );
  return meetsTimeLocks === true;
}

function readPolicyInput(context: PolicyContext, index: number): PsbtApprovalPolicyInput {
  const input = context.transaction.getInput(index);
  const checked = checkSignatures(context, index, input);
  const valid = checked.filter(signature => signature !== null);
  const committed = valid.filter(signature => signature.hashType === sighashAll);
  const validSigners = [...new Set(committed.map(signature => signature.key))];
  const otherSighashTypes = [
    ...new Set(
      valid.filter(signature => signature.hashType !== sighashAll).map(({ hashType }) => hashType)
    ),
  ];
  const hasSignatureOutsidePolicy = valid.length !== checked.length;
  const hasAccountSignature = validSigners.includes(context.accountKey);
  const cannotFinalize =
    context.finalized[index] === true ||
    !input.witnessUtxo ||
    hasSignatureOutsidePolicy ||
    otherSighashTypes.length > 0;
  const signersWithAccount = hasAccountSignature
    ? validSigners
    : [...validSigners, context.accountKey];
  return {
    index,
    hasOtherWitnessScript:
      input.witnessScript !== undefined && !equalBytes(input.witnessScript, context.witnessScript),
    validSigners,
    otherSighashTypes,
    hasAccountSignature,
    hasSignatureOutsidePolicy,
    canFinalizeNow: cannotFinalize ? false : canFinalize(context, input, validSigners),
    canFinalizeWithAccount: cannotFinalize
      ? false
      : canFinalize(context, input, signersWithAccount),
  };
}

function hash160(bytes: Uint8Array) {
  return ripemd160(sha256(bytes));
}

function hash256(bytes: Uint8Array) {
  return sha256(sha256(bytes));
}

const preimageHashers: Partial<Record<string, (bytes: Uint8Array) => Uint8Array>> = {
  sha256,
  hash256,
  ripemd160,
  hash160,
};

function isMatchingPreimage({ digest, preimage }: WshDescriptorPreimage) {
  const [name = '', hash = ''] = digest.slice(0, -1).split('(');
  const hasher = preimageHashers[name];
  return hasher !== undefined && bytesToHex(hasher(hexToBytes(preimage))) === hash;
}

function readPreimages(transaction: btc.Transaction, inputIndexes: number[]) {
  const preimages = extractWshDescriptorPreimages(transaction, inputIndexes).filter(
    isMatchingPreimage
  );
  return preimages.length > maxPreimages ? null : preimages;
}

type AccountKey = NonNullable<ReturnType<typeof readAccountKey>>;

function hasValidChecksumTail(descriptor: string) {
  const separatorIndex = descriptor.indexOf(checksumSeparator);
  if (separatorIndex === -1) return true;
  const body = descriptor.slice(0, separatorIndex);
  return tryOrNull(() => checksum(body)) === descriptor.slice(separatorIndex + 1);
}

function readDescriptor(descriptor: string, network: BitcoinNetworkModes, account: AccountKey) {
  if (!isReadableDescriptor(descriptor)) return 'descriptor-signing-unsupported';
  const compiled = tryOrNull(() => compileWshDescriptor(descriptor));
  if (!compiled || tryOrNull(() => isP2wpkhScriptCode(compiled.witnessScript)) === true)
    return 'descriptor-signing-unsupported';
  const descriptorNetwork = getWshDescriptorNetwork(descriptor);
  if (descriptorNetwork && descriptorNetwork !== bitcoinNetworkModeToCoreNetworkMode(network))
    return 'network-mismatch';
  const btcNetwork = getBtcSignerLibNetworkConfigByMode(network);
  return {
    compiled,
    accountKey: tryOrNull(() => findAccountDescriptorKey(compiled, account.keychain)) ?? null,
    address: tryOrNull(() => getAddressFromOutScript(compiled.scriptPubKey, btcNetwork)) ?? null,
  };
}

function hasTooManySignatures(transaction: btc.Transaction, inputIndexes: number[]) {
  const signatures = inputIndexes.reduce(
    (total, index) => total + (transaction.getInput(index).partialSig?.length ?? 0),
    0
  );
  return signatures > maxSignatureChecks;
}

function derivePolicy({
  psbt,
  reading,
  descriptor,
  network,
  accountExtendedKey,
  savedPolicies,
}: ReadPsbtPolicyForApprovalArgs): PsbtApprovalPolicyResult {
  const account = readAccountKey(accountExtendedKey);
  if (!account) return failed('invalid-account-key');
  const btcNetwork = getBtcSignerLibNetworkConfigByMode(network);

  const described = readDescriptor(descriptor, network, account);
  if (typeof described === 'string') return refused(described);
  const { compiled, accountKey, address } = described;
  if (!accountKey) return refused('signer-not-in-vault');
  if (!address) return refused('descriptor-signing-unsupported');

  const knownPolicies = compileSavedPolicies(savedPolicies, btcNetwork);
  if (!knownPolicies) return failed('invalid-saved-policy');

  const transaction = tryOrNull(() => btc.Transaction.fromPSBT(psbt));
  if (!transaction || transaction.inputsLength !== reading.inputs.length)
    return failed('undecodable-psbt');
  const scriptHex = bytesToHex(compiled.scriptPubKey);
  const inputIndexes = reading.inputs.flatMap((input, index) =>
    input.prevout?.scriptHex === scriptHex ? [index] : []
  );
  if (hasTooManySignatures(transaction, inputIndexes)) return failed('psbt-too-complex');
  const publicKeys = toPublicKeys(compiled.keys);
  const script = readPolicyScript(compiled.witnessScript, publicKeys.length);
  const keys = toPolicyKeys(publicKeys, script);
  const signerKeys = keys.filter(key => key.role === 'signer').map(key => key.publicKey);
  const context: PolicyContext = {
    transaction,
    amounts: reading.inputs.map(input => input.prevout?.amount),
    finalized: reading.inputs.map(input => input.status === 'finalized'),
    descriptor,
    witnessScript: compiled.witnessScript,
    script,
    policyKeys: new Set(publicKeys),
    signerKeys: new Set(signerKeys),
    accountKey: bytesToHex(accountKey.key.pubkey),
    hashSignature: makeSignatureHasher(transaction, compiled.witnessScript),
    preimages: script.kind === 'bond' ? readPreimages(transaction, inputIndexes) : [],
    plans: new Map(),
  };
  return {
    status: 'read',
    policy: {
      address,
      scriptHex,
      witnessScriptHex: bytesToHex(compiled.witnessScript),
      script,
      trust: getTrust(scriptHex, script, signerKeys, knownPolicies),
      keys,
      accountKey: {
        publicKey: context.accountKey,
        changeIndex: accountKey.changeIndex,
        addressIndex: accountKey.addressIndex,
      },
      witnessBytes: getPolicyWitnessBounds({
        scriptBytes: compiled.witnessScript.length,
        signatures: script.kind === 'miniscript' ? null : script.threshold,
        isBond: script.kind === 'bond',
      }),
      inputs: inputIndexes.map(index => readPolicyInput(context, index)),
      resolveLedgerDescriptor() {
        return tryOrNull(() =>
          resolveLedgerSignableDescriptor({
            descriptor,
            psbt,
            inputIndexes,
            accountKey: accountKey.key,
            compiled,
            maxKeyDerivations: maxLedgerKeyDerivations,
          })
        );
      },
    },
  };
}

export function readPsbtPolicyForApproval(
  args: ReadPsbtPolicyForApprovalArgs
): PsbtApprovalPolicyResult {
  try {
    return derivePolicy(args);
  } catch {
    return failed('internal-error');
  }
}

function describePolicy({
  descriptor,
  network,
  accountExtendedKey,
}: ReadPolicyRegistrationForApprovalArgs): PsbtApprovalPolicyRegistrationResult {
  const account = readAccountKey(accountExtendedKey);
  const btcNetwork = getBtcSignerLibNetworkConfigByMode(network);
  const accountAddress =
    account && tryOrNull(() => btc.p2wpkh(account.firstAddressKey, btcNetwork).address);
  if (!account || !accountAddress) return { status: 'failed', reason: 'invalid-account-key' };
  if (descriptor.includes(keyWildcard))
    return { status: 'refused', accountAddress, reason: 'descriptor-signing-unsupported' };
  const described = readDescriptor(descriptor, network, account);
  if (typeof described === 'string')
    return { status: 'refused', accountAddress, reason: described };
  const { compiled, accountKey, address } = described;
  const multisig = readMultisig(compiled.witnessScript);
  if (!multisig || !address || !hasValidChecksumTail(descriptor))
    return { status: 'refused', accountAddress, reason: 'descriptor-signing-unsupported' };
  const { threshold, publicKeys } = multisig;
  return {
    status: 'read',
    accountAddress,
    policy: {
      address,
      threshold,
      publicKeys,
      accountKey: accountKey ? bytesToHex(accountKey.key.pubkey) : null,
    },
  };
}

export function readPolicyRegistrationForApproval(
  args: ReadPolicyRegistrationForApprovalArgs
): PsbtApprovalPolicyRegistrationResult {
  try {
    return describePolicy(args);
  } catch {
    return { status: 'failed', reason: 'internal-error' };
  }
}
