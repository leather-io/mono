import {
  type PsbtApprovalOutflow,
  type PsbtApprovalReading,
  type PsbtApprovalTotals,
  isAccountExtendedKey,
  readPsbtForApproval,
} from '@leather.io/bitcoin';
import {
  DEFAULT_MAX_RAW_TX_FEE_RATE_SATS_PER_VBYTE,
  DEFAULT_TRANSACTION_MAXFEE_SATS,
  MAX_FEE_RATE_MULTIPLIER,
} from '@leather.io/constants';

import { createApproval } from '../approval-model';
import { parseBitcoinAccountKeys } from './bitcoin-account-keys';
import type {
  BitcoinApprovalInput,
  BitcoinApprovalOutput,
  BitcoinApprovalWarningReason,
  BitcoinPsbtApprovalContext,
  BitcoinPsbtApprovalResult,
} from './bitcoin-psbt-approval.types';
import {
  type BitcoinApprovalModel,
  copyBitcoinExtras,
  parsePreviousTransactions,
  parseWalletUtxos,
  toReferenceFeeRate,
} from './bitcoin-psbt-context';
import { isTruncatedScript } from './bitcoin-psbt-display';
import { toApprovalInputs } from './bitcoin-psbt-inputs';
import { toApprovalOutputs } from './bitcoin-psbt-outputs';
import { toApprovalPolicy } from './bitcoin-psbt-policy';
import { parseBitcoinPsbtRequest } from './bitcoin-psbt-request';
import { getTransaction } from './bitcoin-psbt-transaction';

export function exceedsFeeLimits(
  { fee, feeRate }: Pick<PsbtApprovalTotals, 'fee' | 'feeRate'>,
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

function isPaying(outflow: PsbtApprovalOutflow) {
  return outflow.status !== 'known' || (outflow.direction === 'pays' && outflow.sats > 0n);
}

function isHighFee({ totals, policy }: PsbtApprovalReading, referenceFeeRate: number | null) {
  const { accountOutflow } = totals;
  const isReceiving = accountOutflow.status === 'known' && accountOutflow.direction === 'receives';
  const isPolicyPaying = policy !== null && isPaying(policy.totals.outflow);
  return (!isReceiving || isPolicyPaying) && exceedsFeeLimits(totals, referenceFeeRate);
}

function hasTruncatedValue(inputs: BitcoinApprovalInput[], outputs: BitcoinApprovalOutput[]) {
  return (
    outputs.some(output => isTruncatedScript(output.script)) ||
    inputs.some(
      input =>
        (input.prevout !== null && isTruncatedScript(input.prevout.script)) ||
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
    const accountKeys = parseBitcoinAccountKeys(shown.accountKeys);
    if (!accountKeys) return { ok: false, reason: 'invalid-account-key' };
    const { accountExtendedKey } = shown;
    const { nativeSegwit } = accountKeys;
    const isPolicyRequest = request.descriptor !== null;
    const isExtendedKeyUsed = nativeSegwit !== null || isPolicyRequest;
    const hasOtherExtendedKey =
      accountExtendedKey !== undefined &&
      isExtendedKeyUsed &&
      !isAccountExtendedKey(accountExtendedKey, nativeSegwit);
    if (hasOtherExtendedKey) return { ok: false, reason: 'invalid-account-key' };
    const walletUtxos = parseWalletUtxos(shown.walletUtxos);
    if (!walletUtxos.ok) return walletUtxos;
    const previousTransactions = parsePreviousTransactions(shown.previousTransactions);
    if (!previousTransactions.ok) return previousTransactions;
    const result = readPsbtForApproval(request.psbt, {
      signingAccount: shown.signingAccount,
      network: shown.network,
      bitcoinNetwork: shown.bitcoinNetwork,
      accountKeys,
      accountExtendedKey,
      savedPolicies: shown.savedPolicies,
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
    const { broadcast } = reading;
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
          ...reading.signable,
          broadcast,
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
            policy: reading.policy && toApprovalPolicy(reading.policy, request.broadcast),
            broadcast: broadcast && (!isPolicyRequest || base.state.status !== 'blocked'),
          };
        },
      },
    };
  });
}
