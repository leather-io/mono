import { type PsbtApprovalReading, readPsbtForApproval } from '@leather.io/bitcoin';
import {
  DEFAULT_MAX_RAW_TX_FEE_RATE_SATS_PER_VBYTE,
  DEFAULT_TRANSACTION_MAXFEE_SATS,
  MAX_FEE_RATE_MULTIPLIER,
} from '@leather.io/constants';

import { createApproval } from '../approval-model';
import type {
  BitcoinApprovalInput,
  BitcoinApprovalOutput,
  BitcoinApprovalPrevoutScript,
  BitcoinApprovalWarningReason,
  BitcoinPsbtApprovalContext,
  BitcoinPsbtApprovalResult,
} from './bitcoin-psbt-approval.types';
import {
  type BitcoinApprovalModel,
  copyBitcoinExtras,
  parseAccountKeys,
  parsePreviousTransactions,
  parseWalletUtxos,
  toReferenceFeeRate,
} from './bitcoin-psbt-context';
import { isTruncatedScript } from './bitcoin-psbt-display';
import { toApprovalInputs } from './bitcoin-psbt-inputs';
import { toApprovalOutputs } from './bitcoin-psbt-outputs';
import { parseBitcoinPsbtRequest } from './bitcoin-psbt-request';
import { getTransaction } from './bitcoin-psbt-transaction';

function exceedsFeeLimits(
  { fee, feeRate }: PsbtApprovalReading['totals'],
  referenceFeeRate: number | null
) {
  if (fee.status === 'known' && fee.sats > BigInt(DEFAULT_TRANSACTION_MAXFEE_SATS)) return true;
  if (feeRate.status !== 'bounded') return false;
  if (feeRate.atMostSatsPerVbyte > DEFAULT_MAX_RAW_TX_FEE_RATE_SATS_PER_VBYTE) return true;
  return (
    referenceFeeRate !== null &&
    feeRate.atMostSatsPerVbyte > referenceFeeRate * MAX_FEE_RATE_MULTIPLIER
  );
}

function isHighFee({ totals }: PsbtApprovalReading, referenceFeeRate: number | null) {
  const { accountOutflow } = totals;
  const isReceiving = accountOutflow.status === 'known' && accountOutflow.direction === 'receives';
  return !isReceiving && exceedsFeeLimits(totals, referenceFeeRate);
}

function toShownScript(prevoutScript: BitcoinApprovalPrevoutScript) {
  return prevoutScript.status === 'proven' ? prevoutScript.script : prevoutScript.claimed;
}

function hasTruncatedValue(inputs: BitcoinApprovalInput[], outputs: BitcoinApprovalOutput[]) {
  return (
    outputs.some(output => isTruncatedScript(output.script)) ||
    inputs.some(
      input =>
        (input.prevout !== null && isTruncatedScript(toShownScript(input.prevout.script))) ||
        (input.spend?.kind === 'taproot' && input.spend.leaves.some(leaf => leaf.script.truncated))
    )
  );
}

interface WarningArgs {
  reading: PsbtApprovalReading;
  inputs: BitcoinApprovalInput[];
  outputs: BitcoinApprovalOutput[];
  referenceFeeRate: number | null;
}

function getWarningReasons({ reading, inputs, outputs, referenceFeeRate }: WarningArgs) {
  const reasons: BitcoinApprovalWarningReason[] = [...reading.cautions];
  if (isHighFee(reading, referenceFeeRate)) reasons.push('high-fee');
  if (hasTruncatedValue(inputs, outputs)) reasons.push('truncated-value');
  return reasons;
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
    const result = readPsbtForApproval(request.psbt, {
      signingAccount: shown.signingAccount,
      network: shown.network,
      bitcoinNetwork: shown.bitcoinNetwork,
      accountKeys: accountKeys.value,
      walletUtxos: walletUtxos.value,
      previousTransactions: previousTransactions.value,
      signAtIndex: request.signAtIndex,
      allowedSighash: request.allowedSighash,
      broadcast: request.broadcast,
      requestedDescriptor: request.descriptor,
      requestedNetwork: request.network,
      requestedAccount: request.account,
    });
    if (!result.ok) return result;
    const { reading } = result;
    const inputs = toApprovalInputs(reading);
    const outputs = toApprovalOutputs(reading);
    return {
      ok: true,
      findings: {
        blockReasons: reading.refusals,
        warningReasons: getWarningReasons({
          reading,
          inputs,
          outputs,
          referenceFeeRate: toReferenceFeeRate(shown.referenceFeeRate),
        }),
        signable: reading.signable && {
          psbtHex: request.psbtHex,
          inputsToSign: reading.signable.inputsToSign,
          broadcast: request.broadcast,
        },
        toApproval(base) {
          return {
            ...base,
            bitcoinNetwork: shown.bitcoinNetwork,
            accountAddresses: reading.accountAddresses,
            transaction: getTransaction(reading),
            inputs,
            outputs,
            totals: reading.totals,
            broadcast: request.broadcast,
          };
        },
      },
    };
  });
}
