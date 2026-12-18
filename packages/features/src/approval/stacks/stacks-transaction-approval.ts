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
  StacksTransactionView,
} from './stacks-transaction-approval.types';

const highFeeMicroStx = BigInt(HIGH_FEE_AMOUNT_STX) * 10n ** BigInt(STX_DECIMALS);

export function getTransactionWarningReasons({ cautions, fee }: StacksTransactionReading) {
  const reasons: StacksApprovalWarningReason[] = [...cautions];
  if (fee.payer === 'sender' && fee.senderFee > highFeeMicroStx) reasons.push('high-fee');
  return reasons;
}

function getStxOwed({ transfers, fee }: StacksTransactionReading) {
  const transferred = transfers.reduce((total, transfer) => total + transfer.amount, 0n);
  return fee.payer === 'sender' ? transferred + fee.senderFee : transferred;
}

export function getTransactionBlockReasons(
  reading: StacksTransactionReading,
  balance: bigint | null
) {
  const reasons: StacksApprovalBlockReason[] = [...reading.refusals];
  if (balance !== null && getStxOwed(reading) > balance) reasons.push('insufficient-balance');
  return reasons;
}

export function toStacksTransactionView(reading: StacksTransactionReading): StacksTransactionView {
  return {
    transactionNetwork: reading.transactionNetwork,
    sender: reading.sender,
    signerMembership: reading.signerMembership,
    vaultSignatures: reading.vaultSignatures,
    vaultSigners: reading.vaultSigners,
    payload: reading.payload,
    transfers: reading.transfers,
    postConditionMode: reading.postConditionMode,
    postConditions: reading.postConditions,
    fee: reading.fee,
    nonce: reading.nonce,
    anchorMode: reading.anchorMode,
  };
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
  availableStxBalance: bigint | null;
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
  availableStxBalance,
}: StacksTransactionApprovalContext): StacksApprovalExtras {
  return {
    expectedSender: copyExpectedSender(expectedSender),
    chainId,
    availableStxBalance: typeof availableStxBalance === 'bigint' ? availableStxBalance : null,
  };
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
        blockReasons: getTransactionBlockReasons(reading, shown.availableStxBalance),
        warningReasons: getTransactionWarningReasons(reading),
        signable: reading.signable,
        toApproval(base) {
          return {
            ...base,
            ...toStacksTransactionView(reading),
            expectedSender: shown.expectedSender,
            availableStxBalance: shown.availableStxBalance,
          };
        },
      },
    };
  });
}
