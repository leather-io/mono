import { type PsbtProposalReading, readPsbtProposalForApproval } from '@leather.io/bitcoin';

import { createApproval } from '../approval-model';
import type {
  BitcoinProposalApproval,
  BitcoinProposalApprovalContext,
  BitcoinProposalApprovalResult,
  BitcoinProposalBlockReason,
  BitcoinProposalOutput,
  BitcoinProposalSignable,
  BitcoinProposalWarningReason,
} from './bitcoin-proposal-approval.types';
import { exceedsFeeLimits } from './bitcoin-psbt-approval';
import type { BitcoinPsbtApprovalFailure, BitcoinSavedPolicy } from './bitcoin-psbt-approval.types';
import { parsePreviousTransactions, toReferenceFeeRate } from './bitcoin-psbt-context';
import { toBitcoinApprovalScript } from './bitcoin-psbt-display';
import { parseBitcoinPsbtRequest } from './bitcoin-psbt-request';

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

function toOutputs(reading: PsbtProposalReading) {
  return reading.outputs.map(
    ({ reading: output, owner }, index): BitcoinProposalOutput => ({
      index,
      script: toBitcoinApprovalScript(output.destination, output.scriptHex),
      amount: output.amount,
      owner,
    })
  );
}

export function createBitcoinProposalApproval(
  rawRequest: unknown,
  context: BitcoinProposalApprovalContext
): BitcoinProposalApprovalResult {
  return createApproval<BitcoinProposalModel>(context, copyProposalExtras, shown => {
    const parsed = parseBitcoinPsbtRequest(rawRequest);
    if (!parsed.ok) return parsed;
    const request = parsed.value;
    const { descriptor } = request;
    if (descriptor === null) return { ok: false, reason: 'invalid-request' };
    const previousTransactions = parsePreviousTransactions(shown.previousTransactions);
    if (!previousTransactions.ok) return previousTransactions;
    const result = readPsbtProposalForApproval(request.psbt, {
      signingAccount: shown.signingAccount,
      network: shown.network,
      bitcoinNetwork: shown.bitcoinNetwork,
      accountExtendedKey: shown.accountExtendedKey,
      activePolicy: shown.activePolicy,
      previousTransactions: previousTransactions.value,
      requestedDescriptor: descriptor,
      requestedNetwork: request.network,
      requestedAccount: request.account,
    });
    if (!result.ok) return result;
    const { reading } = result;
    const policyAddress = shown.activePolicy.address;
    const warningReasons: BitcoinProposalWarningReason[] = [];
    if (exceedsFeeLimits(reading.totals, toReferenceFeeRate(shown.referenceFeeRate)))
      warningReasons.push('high-fee');
    warningReasons.push(...reading.cautions);
    return {
      ok: true,
      findings: {
        blockReasons: reading.refusals,
        warningReasons,
        signable: reading.signable ? { policyAddress, psbtHex: request.psbtHex } : null,
        toApproval(base) {
          return {
            ...base,
            bitcoinNetwork: shown.bitcoinNetwork,
            policyAddress,
            bond: reading.bond,
            outputs: toOutputs(reading),
            totals: reading.totals,
          };
        },
      },
    };
  });
}
