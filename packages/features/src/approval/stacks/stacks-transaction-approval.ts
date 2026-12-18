import { HIGH_FEE_AMOUNT_STX, STX_DECIMALS } from '@leather.io/constants';
import {
  type StacksExpectedSender,
  type StacksSignable,
  type StacksTransactionApprovalFailure,
  type StacksTransactionReading,
  readStacksTransaction,
} from '@leather.io/stacks';

import { createApproval } from '../approval-model';
import type {
  StacksApprovalBlockReason,
  StacksApprovalWarningReason,
  StacksTransactionApproval,
  StacksTransactionApprovalContext,
  StacksTransactionApprovalResult,
} from './stacks-transaction-approval.types';

const highFeeMicroStx = BigInt(HIGH_FEE_AMOUNT_STX) * 10n ** BigInt(STX_DECIMALS);

function getTransactionWarningReasons({ cautions, fee }: StacksTransactionReading) {
  const reasons: StacksApprovalWarningReason[] = [...cautions];
  if (fee.payer === 'sender' && fee.senderFee > highFeeMicroStx) reasons.push('high-fee');
  return reasons;
}

function copyExpectedSender(expectedSender: StacksExpectedSender): StacksExpectedSender {
  if (expectedSender.kind === 'single-sig') return { kind: 'single-sig' };
  const { address, signerPublicKey, savedPolicy } = expectedSender;
  if (!savedPolicy) return { kind: 'vault', address, signerPublicKey };
  const { publicKeys, threshold } = savedPolicy;
  return {
    kind: 'vault',
    address,
    signerPublicKey,
    savedPolicy: { publicKeys: [...publicKeys], threshold },
  };
}

interface StacksApprovalExtras {
  expectedSender: StacksExpectedSender;
  chainId: number;
}

interface StacksApprovalModel {
  context: StacksTransactionApprovalContext;
  extras: StacksApprovalExtras;
  signable: StacksSignable;
  approval: StacksTransactionApproval;
  failure: StacksTransactionApprovalFailure;
  blockReason: StacksApprovalBlockReason;
  warningReason: StacksApprovalWarningReason;
}

function copyStacksExtras({
  expectedSender,
  chainId,
}: StacksTransactionApprovalContext): StacksApprovalExtras {
  return { expectedSender: copyExpectedSender(expectedSender), chainId };
}

export function createStacksTransactionApproval(
  serializedTransaction: unknown,
  context: StacksTransactionApprovalContext
): StacksTransactionApprovalResult {
  return createApproval<StacksApprovalModel>(context, copyStacksExtras, shown => {
    const result = readStacksTransaction(serializedTransaction, shown);
    if (!result.ok) return result;
    const { reading } = result;
    return {
      ok: true,
      findings: {
        blockReasons: reading.refusals,
        warningReasons: getTransactionWarningReasons(reading),
        signable: reading.signable,
        toApproval(base) {
          return {
            ...base,
            expectedSender: shown.expectedSender,
            transactionNetwork: reading.transactionNetwork,
            sender: reading.sender,
            signerMembership: reading.signerMembership,
            vaultSignatures: reading.vaultSignatures,
            payload: reading.payload,
            transfers: reading.transfers,
            postConditionMode: reading.postConditionMode,
            postConditions: reading.postConditions,
            fee: reading.fee,
            nonce: reading.nonce,
            anchorMode: reading.anchorMode,
          };
        },
      },
    };
  });
}
