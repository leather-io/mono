import { readPsbtFacts } from './psbt-approval-facts';
import { getInputFacts } from './psbt-approval-input-facts';
import { maxMoneySats } from './psbt-approval-limits';
import {
  type SigningPlan,
  getBinding,
  getSigningPlan,
  toSigningInput,
  toSigningKeys,
} from './psbt-approval-plan';
import {
  type PolicyRequest,
  type PolicyUse,
  getPolicyCompletion,
  getPolicySigningPlan,
  readPolicyRequest,
  toPolicySignable,
} from './psbt-approval-policy-plan';
import type {
  PsbtApprovalFacts,
  PsbtApprovalPolicyCompletion,
  PsbtApprovalPolicyTotals,
  PsbtApprovalPolicyUse,
  PsbtApprovalReadingContext,
  PsbtApprovalReadingResult,
  PsbtApprovalRefusal,
  PsbtApprovalSignable,
} from './psbt-approval-reading.types';
import { getCautions, getRefusals } from './psbt-approval-refusals';
import { getTotals } from './psbt-approval-totals';
import { toWalletUtxos } from './psbt-approval-wallet-utxos';

export function hasValidAmounts(reading: PsbtApprovalFacts) {
  const outputTotal = reading.outputs.reduce((total, output) => total + output.amount, 0n);
  const inputTotal = reading.inputs.reduce(
    (total, input) => total + (input.prevout?.amount ?? 0n),
    0n
  );
  return outputTotal <= maxMoneySats && inputTotal <= maxMoneySats;
}

function toSignable(
  plan: SigningPlan,
  policyRequest: PolicyRequest | null,
  ledgerDescriptor: string | null
): PsbtApprovalSignable | null {
  const signable = { inputsToSign: plan.planned.flatMap(toSigningInput) };
  if (!policyRequest) return signable;
  const { descriptor, use } = policyRequest;
  if (!use) return null;
  const { policy } = use;
  return {
    ...signable,
    policy: toPolicySignable({ descriptor, policy, planned: plan.planned, ledgerDescriptor }),
  };
}

function toPolicyUse(
  { policy, targets }: PolicyUse,
  completion: PsbtApprovalPolicyCompletion,
  totals: PsbtApprovalPolicyTotals
): PsbtApprovalPolicyUse {
  return {
    address: policy.address,
    scriptHex: policy.scriptHex,
    script: policy.script,
    trust: policy.trust,
    keys: policy.keys,
    accountPublicKey: policy.accountKey.publicKey,
    inputs: policy.inputs,
    targets,
    completion,
    totals,
  };
}

function deriveReading(
  psbt: Uint8Array,
  context: PsbtApprovalReadingContext
): PsbtApprovalReadingResult {
  const read = readPsbtFacts({
    psbt,
    network: context.bitcoinNetwork,
    accountKeys: context.accountKeys,
    previousTransactions: context.previousTransactions,
  });
  if (!read.ok) return read;
  const { reading } = read;
  if (reading.inputs.length === 0 || reading.outputs.length === 0)
    return { ok: false, reason: 'empty-transaction' };
  if (!hasValidAmounts(reading)) return { ok: false, reason: 'invalid-amount' };

  const walletUtxos = toWalletUtxos(context.walletUtxos);
  const policyRead = readPolicyRequest(psbt, reading, context, walletUtxos);
  if (!policyRead.ok) return policyRead;
  const policyRequest = policyRead.request;
  const policyUse = policyRequest?.use ?? null;
  const policy = policyUse?.policy ?? null;
  const plan = policyRequest
    ? getPolicySigningPlan(reading.inputs, policyRequest)
    : getSigningPlan(
        reading.inputs,
        context.signAtIndex,
        walletUtxos,
        toSigningKeys(context.accountKeys)
      );
  const binding = getBinding(plan.planned);
  const facts = getInputFacts(reading, binding, walletUtxos, policy?.scriptHex ?? null);
  const { totals, policyTotals, isAccountUnknown, hasSharedPlan, signedFee } = getTotals({
    reading,
    facts,
    binding,
    policy,
  });
  const completion = policyUse ? getPolicyCompletion(policyUse, reading.inputs) : null;
  const broadcast =
    context.broadcast && (!policyRequest || (completion === 'complete' && plan.planned.length > 0));
  const otherRefusals = getRefusals({
    reading,
    context,
    plan,
    facts,
    fee: signedFee,
    policyRequest,
  });
  const needsLedgerDescriptor =
    policy !== null && context.signingAccount.signer === 'ledger' && otherRefusals.length === 0;
  const ledgerDescriptor = needsLedgerDescriptor ? policy.resolveLedgerDescriptor() : null;
  const refusals: PsbtApprovalRefusal[] =
    needsLedgerDescriptor && ledgerDescriptor === null
      ? ['ledger-unsupported-spend']
      : otherRefusals;
  const signable = toSignable(plan, policyRequest, ledgerDescriptor);

  return {
    ok: true,
    reading: {
      ...reading,
      inputFacts: facts.map(({ reading: input, owner, amount, isScriptFinal, isPolicy }) => ({
        reading: input,
        owner,
        amount,
        isScriptFinal,
        isPolicy,
      })),
      binding,
      totals,
      policy: policyUse && completion ? toPolicyUse(policyUse, completion, policyTotals) : null,
      broadcast,
      refusals,
      cautions: getCautions({
        reading,
        planned: plan.planned,
        isAccountUnknown,
        hasSharedPlan,
        policyRequest,
      }),
      signable: refusals.length > 0 ? null : signable,
    },
  };
}

export function readPsbtForApproval(
  psbt: Uint8Array,
  context: PsbtApprovalReadingContext
): PsbtApprovalReadingResult {
  try {
    return deriveReading(psbt, context);
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
