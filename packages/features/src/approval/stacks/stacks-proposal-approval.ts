import {
  type StacksProposalPolicy,
  readStacksMessageSigner,
  readStacksProposal,
} from '@leather.io/stacks';

import { createApproval } from '../approval-model';
import type {
  StacksProposalApproval,
  StacksProposalApprovalContext,
  StacksProposalApprovalFailure,
  StacksProposalApprovalResult,
  StacksProposalBlockReason,
  StacksProposalSignable,
  StacksProposalWarningReason,
} from './stacks-proposal-approval.types';
import {
  getTransactionBlockReasons,
  getTransactionWarningReasons,
  toStacksTransactionView,
} from './stacks-transaction-approval';

interface StacksProposalExtras {
  chainId: number;
  activePolicy: StacksProposalPolicy;
  publicKey: string;
  availableStxBalance: bigint | null;
}

interface StacksProposalModel {
  context: StacksProposalApprovalContext;
  extras: StacksProposalExtras;
  signable: StacksProposalSignable;
  approval: StacksProposalApproval;
  failure: StacksProposalApprovalFailure;
  blockReason: StacksProposalBlockReason;
  warningReason: StacksProposalWarningReason;
}

function copyProposalExtras({
  chainId,
  activePolicy,
  publicKey,
  availableStxBalance,
}: StacksProposalApprovalContext): StacksProposalExtras {
  const { address, publicKeys, threshold } = activePolicy;
  return {
    chainId,
    activePolicy: { address, publicKeys: [...publicKeys], threshold },
    publicKey,
    availableStxBalance: typeof availableStxBalance === 'bigint' ? availableStxBalance : null,
  };
}

export function createStacksProposalApproval(
  serializedTransaction: unknown,
  context: StacksProposalApprovalContext
): StacksProposalApprovalResult {
  return createApproval<StacksProposalModel>(context, copyProposalExtras, shown => {
    const { activePolicy, network, chainId, availableStxBalance } = shown;
    const account = readStacksMessageSigner(shown.publicKey, network.mode);
    if (!account) return { ok: false, reason: 'invalid-account-key' };
    const result = readStacksProposal(serializedTransaction, {
      policy: activePolicy,
      accountPublicKey: account.publicKey,
      network,
      chainId,
    });
    if (!result.ok) return result;
    const { reading } = result;
    const blockReasons: StacksProposalBlockReason[] = getTransactionBlockReasons(
      reading,
      availableStxBalance
    );
    if (shown.signingAccount.address !== activePolicy.address)
      blockReasons.push('account-mismatch');
    const rawPayload = reading.signable?.serializedTransaction;
    return {
      ok: true,
      findings: {
        blockReasons,
        warningReasons: getTransactionWarningReasons(reading),
        signable:
          rawPayload === undefined
            ? null
            : {
                network: reading.proposalNetwork,
                multisigAddress: activePolicy.address,
                rawPayload,
                response: { transaction: rawPayload, status: 'proposed' },
              },
        toApproval(base) {
          return {
            ...base,
            ...toStacksTransactionView(reading),
            policyAddress: activePolicy.address,
            threshold: activePolicy.threshold,
            availableStxBalance,
          };
        },
      },
    };
  });
}
