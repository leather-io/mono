import { bitcoinNetworkModeToCoreNetworkMode } from '../utils/bitcoin.utils';
import { readPsbtFacts } from './psbt-approval-facts';
import { readPsbtPolicyForApproval } from './psbt-approval-policy';
import type { PsbtApprovalPolicyReading } from './psbt-approval-policy.types';
import type {
  PsbtProposalBond,
  PsbtProposalCaution,
  PsbtProposalOutput,
  PsbtProposalReadingContext,
  PsbtProposalReadingResult,
  PsbtProposalRefusal,
  PsbtProposalTotals,
} from './psbt-approval-proposal.types';
import { hasValidAmounts } from './psbt-approval-reading';
import type { PsbtApprovalFacts, PsbtApprovalSizedInput } from './psbt-approval-reading.types';
import { getEffectiveSighash } from './psbt-approval-sighash';
import { estimateFeeRate } from './psbt-approval-size';
import { toOutflow, toTotal } from './psbt-approval-totals';
import { toOutpointKey } from './psbt-approval-wallet-utxos';

const sighashAll = 0x01;
const noAccountKeys = { nativeSegwit: null, taproot: null };

function toBond(policy: PsbtApprovalPolicyReading | null): PsbtProposalBond | null {
  if (policy?.script.kind !== 'bond') return null;
  const { unlockHeight, hash, counterpartyKey, threshold, keyCount } = policy.script;
  return { address: policy.address, unlockHeight, hash, counterpartyKey, threshold, keyCount };
}

function getContextRefusals(context: PsbtProposalReadingContext) {
  const refusals: PsbtProposalRefusal[] = [];
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(context.bitcoinNetwork);
  const isRequestedNetworkDifferent =
    context.requestedNetwork !== null && context.requestedNetwork !== context.network.id;
  if (accountNetworkMode !== context.network.mode || isRequestedNetworkDifferent)
    refusals.push('network-mismatch');
  const { address, index } = context.signingAccount;
  const isRequestedAccountDifferent =
    context.requestedAccount !== null && context.requestedAccount !== index;
  if (isRequestedAccountDifferent || address !== context.activePolicy.address)
    refusals.push('account-mismatch');
  return refusals;
}

function getPolicyRefusals(reading: PsbtApprovalFacts, policy: PsbtApprovalPolicyReading) {
  const refusals: PsbtProposalRefusal[] = [];
  const { inputs } = reading;
  const outpoints = new Set(inputs.map(input => toOutpointKey(input.txid, input.vout)));
  if (policy.script.kind !== 'bond') refusals.push('descriptor-signing-unsupported');
  else if (policy.trust.status !== 'bond-of-saved') refusals.push('vault-keys-mismatch');
  if (outpoints.size !== inputs.length) refusals.push('duplicate-input');
  if (inputs.some(input => input.prevout?.matchesOutpoint === false))
    refusals.push('invalid-previous-transaction');
  if (policy.inputs.length !== inputs.length) refusals.push('input-outside-vault');
  if (inputs.some(input => input.prevout?.source === 'witness-utxo'))
    refusals.push('unproven-account-input');
  const hasOtherScript =
    inputs.some(input => !input.hasConsistentScripts) ||
    policy.inputs.some(input => input.hasOtherWitnessScript);
  if (hasOtherScript) refusals.push('inconsistent-input-scripts');
  if (policy.inputs.some(input => input.hasSignatureOutsidePolicy))
    refusals.push('signature-outside-vault');
  const hasOtherSighash =
    inputs.some(input => getEffectiveSighash(input.sighashType, false) !== sighashAll) ||
    policy.inputs.some(input => input.otherSighashTypes.length > 0);
  if (hasOtherSighash) refusals.push('disallowed-sighash');
  return refusals;
}

function toOutputs(
  reading: PsbtApprovalFacts,
  bondScriptHex: string | null,
  policyAddress: string
) {
  return reading.outputs.map((output): PsbtProposalOutput => {
    const { destination, scriptHex } = output;
    const isPolicy = destination.kind === 'address' && destination.address === policyAddress;
    const otherOwner = isPolicy ? 'policy' : 'other';
    return { reading: output, owner: scriptHex === bondScriptHex ? 'bond' : otherOwner };
  });
}

function sumInputs(reading: PsbtApprovalFacts) {
  return reading.inputs.reduce<bigint | null>((total, { prevout }) => {
    const isProven = prevout?.source === 'previous-transaction' && prevout.matchesOutpoint;
    return total === null || !prevout || !isProven ? null : total + prevout.amount;
  }, 0n);
}

function toSizedInputs(reading: PsbtApprovalFacts, policy: PsbtApprovalPolicyReading) {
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

interface ProposalTotals {
  totals: PsbtProposalTotals;
  fee: bigint | null;
}

function getTotals(
  reading: PsbtApprovalFacts,
  outputs: PsbtProposalOutput[],
  policy: PsbtApprovalPolicyReading | null
): ProposalTotals {
  const spend =
    policy && policy.inputs.length === reading.inputs.length ? sumInputs(reading) : null;
  const outputTotal = outputs.reduce((total, output) => total + output.reading.amount, 0n);
  const returned = outputs
    .filter(output => output.owner !== 'other')
    .reduce((total, output) => total + output.reading.amount, 0n);
  const fee = spend === null ? null : spend - outputTotal;
  const feeRate = estimateFeeRate({
    reading,
    planned: policy ? toSizedInputs(reading, policy) : [],
    fee,
  });
  return {
    fee,
    totals: {
      spend: toTotal(spend),
      returned,
      outflow: toOutflow(spend, returned),
      fee: toTotal(fee !== null && fee >= 0n ? fee : null),
      feeRate,
    },
  };
}

function deriveProposal(
  psbt: Uint8Array,
  context: PsbtProposalReadingContext
): PsbtProposalReadingResult {
  const read = readPsbtFacts({
    psbt,
    network: context.bitcoinNetwork,
    accountKeys: noAccountKeys,
    previousTransactions: context.previousTransactions,
  });
  if (!read.ok) return read;
  const { reading } = read;
  if (reading.inputs.length === 0 || reading.outputs.length === 0)
    return { ok: false, reason: 'empty-transaction' };
  if (!hasValidAmounts(reading)) return { ok: false, reason: 'invalid-amount' };
  const policyRead = readPsbtPolicyForApproval({
    psbt,
    reading,
    descriptor: context.requestedDescriptor,
    network: context.bitcoinNetwork,
    accountExtendedKey: context.accountExtendedKey,
    savedPolicies: [context.activePolicy],
  });
  if (policyRead.status === 'failed') return { ok: false, reason: policyRead.reason };
  const policy = policyRead.status === 'read' ? policyRead.policy : null;
  const outputs = toOutputs(reading, policy?.scriptHex ?? null, context.activePolicy.address);
  const { totals, fee } = getTotals(reading, outputs, policy);
  const refusals = getContextRefusals(context);
  if (policyRead.status === 'refused') refusals.push(policyRead.reason);
  if (policy) refusals.push(...getPolicyRefusals(reading, policy));
  if (fee !== null && fee < 0n) refusals.push('outputs-exceed-inputs');
  const cautions: PsbtProposalCaution[] = [];
  if (outputs.some(output => output.reading.destination.kind === 'unknown'))
    cautions.push('non-address-output');
  return {
    ok: true,
    reading: {
      bond: toBond(policy),
      outputs,
      totals,
      refusals,
      cautions,
      signable: policy !== null,
    },
  };
}

export function readPsbtProposalForApproval(
  psbt: Uint8Array,
  context: PsbtProposalReadingContext
): PsbtProposalReadingResult {
  try {
    return deriveProposal(psbt, context);
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
