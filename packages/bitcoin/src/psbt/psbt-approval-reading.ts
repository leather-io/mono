import { readPsbtFacts } from './psbt-approval-facts';
import { getInputFacts } from './psbt-approval-input-facts';
import { maxMoneySats } from './psbt-approval-limits';
import { getBinding, getSigningPlan, toSigningInput, toSigningKeys } from './psbt-approval-plan';
import type {
  PsbtApprovalFacts,
  PsbtApprovalReadingContext,
  PsbtApprovalReadingResult,
} from './psbt-approval-reading.types';
import { getCautions, getRefusals } from './psbt-approval-refusals';
import { getTotals } from './psbt-approval-totals';
import { toWalletUtxos } from './psbt-approval-wallet-utxos';

function hasValidAmounts(reading: PsbtApprovalFacts) {
  const outputTotal = reading.outputs.reduce((total, output) => total + output.amount, 0n);
  const inputTotal = reading.inputs.reduce(
    (total, input) => total + (input.prevout?.amount ?? 0n),
    0n
  );
  return outputTotal <= maxMoneySats && inputTotal <= maxMoneySats;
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
  const plan = getSigningPlan(
    reading.inputs,
    context.signAtIndex,
    walletUtxos,
    toSigningKeys(context.accountKeys)
  );
  const binding = getBinding(plan.planned);
  const facts = getInputFacts(reading, binding, walletUtxos);
  const { totals, isAccountUnknown, hasSharedPlan, signedFee } = getTotals({
    reading,
    facts,
    binding,
  });
  const refusals = getRefusals({ reading, context, plan, facts, fee: signedFee });
  const signable = { inputsToSign: plan.planned.map(toSigningInput) };

  return {
    ok: true,
    reading: {
      ...reading,
      inputFacts: facts.map(({ reading: input, owner, amount, isScriptFinal }) => ({
        reading: input,
        owner,
        amount,
        isScriptFinal,
      })),
      binding,
      totals,
      refusals,
      cautions: getCautions({ reading, planned: plan.planned, isAccountUnknown, hasSharedPlan }),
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
