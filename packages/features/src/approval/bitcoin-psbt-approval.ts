import { type PsbtApprovalReading, readPsbtForApproval } from '@leather.io/bitcoin';

import { createApproval } from './approval-model';
import type {
  BitcoinPsbtApprovalContext,
  BitcoinPsbtApprovalResult,
  BitcoinPsbtSignable,
  BitcoinSigningInput,
} from './bitcoin-psbt-approval.types';
import {
  type BitcoinApprovalModel,
  copyBitcoinExtras,
  maxMoneySats,
  parseAccountKeys,
  parsePreviousTransactions,
  parseWalletUtxos,
  toReferenceFeeRate,
  toSigningKeys,
} from './bitcoin-psbt-context';
import { getInputFacts, toApprovalInputs } from './bitcoin-psbt-inputs';
import { toApprovalOutputs } from './bitcoin-psbt-outputs';
import { type PlannedInput, getBinding, getSigningPlan } from './bitcoin-psbt-plan';
import { getBlockReasons, getWarningReasons } from './bitcoin-psbt-reasons';
import { type BitcoinPsbtRequest, parseBitcoinPsbtRequest } from './bitcoin-psbt-request';
import { getTotals } from './bitcoin-psbt-totals';
import { getTransaction } from './bitcoin-psbt-transaction';

function hasValidAmounts(reading: PsbtApprovalReading) {
  const outputTotal = reading.outputs.reduce((total, output) => total + output.amount, 0n);
  const inputTotal = reading.inputs.reduce(
    (total, input) => total + (input.prevout?.amount ?? 0n),
    0n
  );
  return outputTotal <= maxMoneySats && inputTotal <= maxMoneySats;
}

function toSigningInput(input: PlannedInput): BitcoinSigningInput {
  if (input.spend.kind === 'native-segwit')
    return {
      index: input.index,
      key: 'native-segwit',
      publicKey: input.publicKey,
      supplyInternalKey: false,
      sighashType: input.sighash,
      taprootKeyPath: false,
      leafHashes: [],
    };
  return {
    index: input.index,
    key: 'taproot',
    publicKey: input.publicKey,
    supplyInternalKey: input.spend.keyPath !== 'none' && !input.hasInternalKey,
    sighashType: input.sighash,
    taprootKeyPath: input.spend.keyPath !== 'none',
    leafHashes: input.spend.leaves.map(leaf => leaf.leafHash),
  };
}

function toSignable(request: BitcoinPsbtRequest, planned: PlannedInput[]): BitcoinPsbtSignable {
  return {
    psbtHex: request.psbtHex,
    inputsToSign: planned.map(toSigningInput),
    broadcast: request.broadcast,
  };
}

export function createBitcoinPsbtApproval(
  rawRequest: unknown,
  context: BitcoinPsbtApprovalContext
): BitcoinPsbtApprovalResult {
  return createApproval<BitcoinApprovalModel>(context, copyBitcoinExtras, shown => {
    const parsed = parseBitcoinPsbtRequest(rawRequest);
    if (!parsed.ok) return parsed;
    const request = parsed.value;
    const accountKeys = parseAccountKeys(shown.accountKeys);
    if (!accountKeys.ok) return accountKeys;
    const walletUtxos = parseWalletUtxos(shown.walletUtxos);
    if (!walletUtxos.ok) return walletUtxos;
    const previousTransactions = parsePreviousTransactions(shown.previousTransactions);
    if (!previousTransactions.ok) return previousTransactions;
    const read = readPsbtForApproval({
      psbt: request.psbt,
      network: shown.bitcoinNetwork,
      accountKeys: accountKeys.value,
      previousTransactions: previousTransactions.value,
    });
    if (!read.ok) return read;
    const { reading } = read;
    if (reading.inputs.length === 0 || reading.outputs.length === 0)
      return { ok: false, reason: 'empty-transaction' };
    if (!hasValidAmounts(reading)) return { ok: false, reason: 'invalid-amount' };

    const plan = getSigningPlan(
      reading.inputs,
      request.signAtIndex,
      walletUtxos.value,
      toSigningKeys(accountKeys.value)
    );
    const binding = getBinding(plan.planned);
    const facts = getInputFacts(reading, binding, walletUtxos.value);
    const inputs = toApprovalInputs(reading, binding, facts);
    const outputs = toApprovalOutputs(reading, binding);
    const { totals, isAccountUnknown, hasSharedPlan, isHighFee, signedFee } = getTotals({
      reading,
      facts,
      outputs,
      binding,
      referenceFeeRate: toReferenceFeeRate(shown.referenceFeeRate),
    });
    return {
      ok: true,
      findings: {
        blockReasons: getBlockReasons({ reading, request, shown, plan, facts, fee: signedFee }),
        warningReasons: getWarningReasons({
          planned: plan.planned,
          inputs,
          outputs,
          isAccountUnknown,
          hasSharedPlan,
          isHighFee,
        }),
        signable: toSignable(request, plan.planned),
        toApproval(base) {
          return {
            ...base,
            bitcoinNetwork: shown.bitcoinNetwork,
            accountAddresses: reading.accountAddresses,
            transaction: getTransaction(reading, binding, facts),
            inputs,
            outputs,
            totals,
            broadcast: request.broadcast,
          };
        },
      },
    };
  });
}
