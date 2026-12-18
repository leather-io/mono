import { bytesToHex } from '@noble/hashes/utils';
import * as btc from '@scure/btc-signer';
import { type TransactionInput } from '@scure/btc-signer/psbt';
import { equalBytes, hash160, sha256 } from '@scure/btc-signer/utils';

import { getBtcSignerLibNetworkConfigByMode } from '../utils/bitcoin.network';
import {
  type AccountScripts,
  type BtcNetwork,
  getAccountScript,
  getAccountScripts,
} from './psbt-approval-account-scripts';
import {
  type Checked,
  decodeOutScript,
  fail,
  pass,
  toTransactionId,
  tryOrNull,
} from './psbt-approval-decode';
import {
  maxInputs,
  maxOutputs,
  maxPsbtApprovalBytes,
  maxPublicKeyEntries,
  maxVerifiedLeaves,
} from './psbt-approval-limits';
import {
  type PreviousTransactions,
  getRawPrevout,
  parsePreviousTransactions,
} from './psbt-approval-prevout';
import type {
  PsbtApprovalAccountMatch,
  PsbtApprovalAddressType,
  PsbtApprovalDestination,
  PsbtApprovalFactsResult,
  PsbtApprovalInputReading,
  PsbtApprovalInputStatus,
  PsbtApprovalOutputReading,
  PsbtApprovalPrevout,
  ReadPsbtFactsArgs,
} from './psbt-approval-reading.types';
import { scanPsbtMaps } from './psbt-approval-scan';
import { matchTaproot } from './psbt-approval-taproot';

const opReturn = 0x6a;
const witnessVersionOne = 0x51;
const witnessVersionSixteen = 0x60;
const minWitnessProgramLength = 2;
const maxWitnessProgramLength = 40;

const addressTypes: Partial<Record<string, PsbtApprovalAddressType>> = {
  pkh: 'p2pkh',
  sh: 'p2sh',
  wpkh: 'p2wpkh',
  wsh: 'p2wsh',
  tr: 'p2tr',
};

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

function hasConsistentScripts(input: TransactionInput, prevoutScript: Uint8Array | null) {
  const { redeemScript, witnessScript } = input;
  if (!redeemScript && !witnessScript) return true;
  if (!prevoutScript) return false;
  if (redeemScript) {
    const scriptHash = btc.OutScript.encode({ type: 'sh', hash: hash160(redeemScript) });
    if (!equalBytes(scriptHash, prevoutScript)) return false;
  }
  if (!witnessScript) return true;
  const witnessScriptHash = btc.OutScript.encode({ type: 'wsh', hash: sha256(witnessScript) });
  return equalBytes(witnessScriptHash, redeemScript ?? prevoutScript);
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

function readInput(input: TransactionInput, context: ReadContext): Checked<InputRead> {
  const { network, accountScripts, previousTransactions, budget } = context;
  if (input.txid === undefined || input.index === undefined) return fail('undecodable-psbt');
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
  const taprootMatch: Checked<PsbtApprovalAccountMatch> = rawPrevout
    ? matchTaproot({ input, prevoutScript: rawPrevout.script, accountScripts, budget })
    : pass({ kind: 'none' });
  if (!taprootMatch.ok) return taprootMatch;
  const accountMatch: PsbtApprovalAccountMatch =
    prevout?.accountScript === 'native-segwit' ? { kind: 'native-segwit' } : taprootMatch.value;
  const hasPsbtUtxo = input.witnessUtxo !== undefined || input.nonWitnessUtxo !== undefined;
  return pass({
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
  });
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
): Checked<InputRead[]> {
  const budget = { leaves: maxVerifiedLeaves };
  const context: ReadContext = { network, accountScripts, previousTransactions, budget };
  const reads: InputRead[] = [];
  const failure = Array.from({ length: transaction.inputsLength }).reduce<Checked<never> | null>(
    (failed, _, index) => {
      if (failed) return failed;
      const read = readInput(transaction.getInput(index), context);
      if (!read.ok) return read;
      reads.push(read.value);
      return null;
    },
    null
  );
  return failure ?? pass(reads);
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
}: ReadPsbtFactsArgs): PsbtApprovalFactsResult {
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
  if (!inputReads.ok) return inputReads;
  const outputs = Array.from({ length: transaction.outputsLength }, (_, index) =>
    readOutput(transaction, index, btcNetwork, accountScripts)
  );
  const unsignedTransaction = tryOrNull(() => transaction.unsignedTx);
  if (!unsignedTransaction || outputs.some(output => output === null))
    return { ok: false, reason: 'undecodable-psbt' };
  const inputs = inputReads.value.map(read => read.reading);
  const isWitnessOnly = inputReads.value.every(read => read.isWitnessOnly);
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

export function readPsbtFacts(args: ReadPsbtFactsArgs): PsbtApprovalFactsResult {
  try {
    return deriveReading(args);
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
