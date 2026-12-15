import {
  type PsbtApprovalPolicyReading,
  type PsbtApprovalReading,
  type PsbtApprovalSizedInput,
  bitcoinNetworkModeToCoreNetworkMode,
  estimateFeeRate,
  getEffectiveSighash,
  readPsbtForApproval,
  readPsbtPolicyForApproval,
} from '@leather.io/bitcoin';

import { type ApprovalShownContext, createApproval } from './approval-model';
import type {
  BitcoinProposalApproval,
  BitcoinProposalApprovalContext,
  BitcoinProposalApprovalResult,
  BitcoinProposalBlockReason,
  BitcoinProposalBond,
  BitcoinProposalOutput,
  BitcoinProposalSignable,
  BitcoinProposalTotals,
  BitcoinProposalWarningReason,
} from './bitcoin-proposal-approval.types';
import {
  hasValidAmounts,
  isHighFee,
  parsePreviousTransactions,
  toOutflow,
  toReferenceFeeRate,
  toTotal,
} from './bitcoin-psbt-approval';
import type { BitcoinPsbtApprovalFailure, BitcoinSavedPolicy } from './bitcoin-psbt-approval.types';
import { toBitcoinApprovalScript } from './bitcoin-psbt-display';
import { type BitcoinPsbtRequest, parseBitcoinPsbtRequest } from './bitcoin-psbt-request';

interface ProposalExtras {
  bitcoinNetwork: BitcoinProposalApprovalContext['bitcoinNetwork'];
  accountExtendedKey: string;
  activePolicy: BitcoinSavedPolicy;
  previousTransactions: string[];
  referenceFeeRate: number;
}

interface BitcoinProposalModel {
  context: BitcoinProposalApprovalContext;
  extras: ProposalExtras;
  signable: BitcoinProposalSignable;
  approval: BitcoinProposalApproval;
  failure: BitcoinPsbtApprovalFailure;
  blockReason: BitcoinProposalBlockReason;
  warningReason: BitcoinProposalWarningReason;
}

type Shown = ApprovalShownContext<BitcoinProposalModel>;

const sighashAll = 0x01;
const noAccountKeys = { nativeSegwit: null, taproot: null };

function copyProposalExtras({
  bitcoinNetwork,
  accountExtendedKey,
  activePolicy,
  previousTransactions,
  referenceFeeRate,
}: BitcoinProposalApprovalContext): ProposalExtras {
  const { address, descriptor } = activePolicy;
  return {
    bitcoinNetwork,
    accountExtendedKey,
    activePolicy: { address, descriptor },
    previousTransactions: [...(previousTransactions ?? [])],
    referenceFeeRate,
  };
}

function toBond(policy: PsbtApprovalPolicyReading | null): BitcoinProposalBond | null {
  if (policy?.script.kind !== 'bond') return null;
  const { unlockHeight, hash, counterpartyKey, threshold, keyCount } = policy.script;
  return { address: policy.address, unlockHeight, hash, counterpartyKey, threshold, keyCount };
}

function getContextBlockReasons(request: BitcoinPsbtRequest, shown: Shown) {
  const reasons: BitcoinProposalBlockReason[] = [];
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(shown.bitcoinNetwork);
  const isRequestedNetworkDifferent =
    request.network !== null && request.network !== shown.network.id;
  if (accountNetworkMode !== shown.network.mode || isRequestedNetworkDifferent)
    reasons.push('network-mismatch');
  const { address, index } = shown.signingAccount;
  const isRequestedAccountDifferent = request.account !== null && request.account !== index;
  if (isRequestedAccountDifferent || address !== shown.activePolicy.address)
    reasons.push('account-mismatch');
  return reasons;
}

function getPolicyBlockReasons(reading: PsbtApprovalReading, policy: PsbtApprovalPolicyReading) {
  const reasons: BitcoinProposalBlockReason[] = [];
  const { inputs } = reading;
  const outpoints = new Set(inputs.map(input => `${input.txid}:${input.vout}`));
  if (policy.script.kind !== 'bond') reasons.push('descriptor-signing-unsupported');
  else if (policy.trust.status !== 'bond-of-saved') reasons.push('vault-keys-mismatch');
  if (outpoints.size !== inputs.length) reasons.push('duplicate-input');
  if (inputs.some(input => input.prevout?.matchesOutpoint === false))
    reasons.push('invalid-previous-transaction');
  if (policy.inputs.length !== inputs.length) reasons.push('input-outside-vault');
  if (inputs.some(input => input.prevout?.source === 'witness-utxo'))
    reasons.push('unproven-account-input');
  const hasOtherScript =
    inputs.some(input => !input.hasConsistentScripts) ||
    policy.inputs.some(input => input.hasOtherWitnessScript);
  if (hasOtherScript) reasons.push('inconsistent-input-scripts');
  if (policy.inputs.some(input => input.hasSignatureOutsidePolicy))
    reasons.push('signature-outside-vault');
  const hasOtherSighash =
    inputs.some(input => getEffectiveSighash(input.sighashType, false) !== sighashAll) ||
    policy.inputs.some(input => input.otherSighashTypes.length > 0);
  if (hasOtherSighash) reasons.push('disallowed-sighash');
  return reasons;
}

function toOutputs(
  reading: PsbtApprovalReading,
  bondScriptHex: string | null,
  policyAddress: string
) {
  return reading.outputs.map((output, index): BitcoinProposalOutput => {
    const { destination, scriptHex, amount } = output;
    const isPolicy = destination.kind === 'address' && destination.address === policyAddress;
    const otherOwner = isPolicy ? 'policy' : 'other';
    return {
      index,
      script: toBitcoinApprovalScript(destination, scriptHex),
      amount,
      owner: scriptHex === bondScriptHex ? 'bond' : otherOwner,
    };
  });
}

function sumInputs(reading: PsbtApprovalReading) {
  return reading.inputs.reduce<bigint | null>((total, { prevout }) => {
    const isProven = prevout?.source === 'previous-transaction' && prevout.matchesOutpoint;
    return total === null || !prevout || !isProven ? null : total + prevout.amount;
  }, 0n);
}

function toSizedInputs(reading: PsbtApprovalReading, policy: PsbtApprovalPolicyReading) {
  return reading.inputs.flatMap((input, index): PsbtApprovalSizedInput[] =>
    policy.inputs.some(policyInput => policyInput.index === index)
      ? [
          {
            index,
            reading: input,
            spend: { kind: 'policy', witnessBytes: policy.witnessBytes },
            sighash: sighashAll,
          },
        ]
      : []
  );
}

interface ProposalFacts {
  totals: BitcoinProposalTotals;
  fee: bigint | null;
  isHighFee: boolean;
}

function getTotals(
  reading: PsbtApprovalReading,
  outputs: BitcoinProposalOutput[],
  policy: PsbtApprovalPolicyReading | null,
  referenceFeeRate: number
): ProposalFacts {
  const spend =
    policy && policy.inputs.length === reading.inputs.length ? sumInputs(reading) : null;
  const outputTotal = outputs.reduce((total, output) => total + output.amount, 0n);
  const returned = outputs
    .filter(output => output.owner !== 'other')
    .reduce((total, output) => total + output.amount, 0n);
  const fee = spend === null ? null : spend - outputTotal;
  const feeRate = estimateFeeRate({
    reading,
    planned: policy ? toSizedInputs(reading, policy) : [],
    fee,
  });
  return {
    fee,
    isHighFee: isHighFee(fee, feeRate, toReferenceFeeRate(referenceFeeRate)),
    totals: {
      spend: toTotal(spend),
      returned,
      outflow: toOutflow(spend, returned),
      fee: toTotal(fee !== null && fee >= 0n ? fee : null),
      feeRate,
    },
  };
}

export function createBitcoinProposalApproval(
  rawRequest: unknown,
  context: BitcoinProposalApprovalContext
): BitcoinProposalApprovalResult {
  return createApproval<BitcoinProposalModel>(context, copyProposalExtras, shown => {
    const parsed = parseBitcoinPsbtRequest(rawRequest);
    if (!parsed.ok) return parsed;
    const { request } = parsed;
    const { descriptor } = request;
    if (descriptor === null) return { ok: false, reason: 'invalid-request' };
    const previousTransactions = parsePreviousTransactions(shown.previousTransactions);
    if (!previousTransactions.ok) return previousTransactions;
    const read = readPsbtForApproval({
      psbt: request.psbt,
      network: shown.bitcoinNetwork,
      accountKeys: noAccountKeys,
      previousTransactions: previousTransactions.value,
    });
    if (!read.ok) return read;
    const { reading } = read;
    if (reading.inputs.length === 0 || reading.outputs.length === 0)
      return { ok: false, reason: 'empty-transaction' };
    if (!hasValidAmounts(reading)) return { ok: false, reason: 'invalid-amount' };
    const policyRead = readPsbtPolicyForApproval({
      psbt: request.psbt,
      reading,
      descriptor,
      network: shown.bitcoinNetwork,
      accountExtendedKey: shown.accountExtendedKey,
      savedPolicies: [shown.activePolicy],
    });
    if (policyRead.status === 'failed') return { ok: false, reason: policyRead.reason };
    const policy = policyRead.status === 'read' ? policyRead.policy : null;
    const policyAddress = shown.activePolicy.address;
    const outputs = toOutputs(reading, policy?.scriptHex ?? null, policyAddress);
    const { totals, fee, isHighFee } = getTotals(reading, outputs, policy, shown.referenceFeeRate);
    const blockReasons = getContextBlockReasons(request, shown);
    if (policyRead.status === 'refused') blockReasons.push(policyRead.reason);
    if (policy) blockReasons.push(...getPolicyBlockReasons(reading, policy));
    if (fee !== null && fee < 0n) blockReasons.push('outputs-exceed-inputs');
    const warningReasons: BitcoinProposalWarningReason[] = [];
    if (isHighFee) warningReasons.push('high-fee');
    if (outputs.some(output => output.script.kind === 'unknown'))
      warningReasons.push('non-address-output');
    return {
      ok: true,
      findings: {
        blockReasons,
        warningReasons,
        signable: policy ? { policyAddress, psbtHex: request.psbtHex } : null,
        toApproval(base) {
          return {
            ...base,
            bitcoinNetwork: shown.bitcoinNetwork,
            policyAddress,
            bond: toBond(policy),
            outputs,
            totals,
          };
        },
      },
    };
  });
}
