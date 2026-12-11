import { keys } from 'remeda';

import { HIGH_FEE_AMOUNT_STX, STX_DECIMALS } from '@leather.io/constants';
import {
  type StacksSignable,
  type StacksTransactionCaution,
  type StacksTransactionReading,
  readStacksTransaction,
} from '@leather.io/stacks';

import {
  getRequesterBlockReasons,
  getRequesterWarningReasons,
  toApprovalRequesterView,
} from './approval-requester';
import { resolveApprovalState } from './approval-state';
import type { ApprovalBlockReason, ApprovalState } from './approval.types';
import type {
  StacksTransactionApprovalContext,
  StacksTransactionApprovalResult,
} from './stacks-transaction-approval.types';

const highFeeMicroStx = BigInt(HIGH_FEE_AMOUNT_STX) * 10n ** BigInt(STX_DECIMALS);

type TransactionWarningReason = StacksTransactionCaution | 'high-fee';

const transactionWarningReasons: Record<TransactionWarningReason, true> = {
  'unrestricted-post-condition-mode': true,
  'unprotected-staking': true,
  'unbounded-sender-outflow': true,
  'unspecified-pox-action': true,
  'argument-network-mismatch': true,
  'unreadable-payout-settings': true,
  'unreadable-pox-address': true,
  'high-fee': true,
  'vault-repeated-key': true,
  'vault-signer-unverified': true,
};

const transactionWarningReasonOrder = keys(transactionWarningReasons);

function getTransactionWarningReasons({ cautions, fee }: StacksTransactionReading) {
  const found = new Set<TransactionWarningReason>(cautions);
  if (fee.payer === 'sender' && fee.senderFee > highFeeMicroStx) found.add('high-fee');
  return transactionWarningReasonOrder.filter(reason => found.has(reason));
}

function toSignableState(
  state: ApprovalState<StacksSignable | null>
): ApprovalState<StacksSignable> | null {
  if (state.status === 'blocked') return state;
  const { signable } = state;
  if (!signable) return null;
  return { ...state, signable };
}

function deriveApproval(
  serializedTransaction: unknown,
  context: StacksTransactionApprovalContext
): StacksTransactionApprovalResult {
  const result = readStacksTransaction(serializedTransaction, context);
  if (!result.ok) return result;
  const { reading } = result;

  const requester = toApprovalRequesterView(context.requester);

  const blockReasons: ApprovalBlockReason[] = [
    ...reading.refusals,
    ...getRequesterBlockReasons(requester),
  ];
  const state = toSignableState(
    resolveApprovalState({
      blockReasons,
      warningReasons: [
        ...getRequesterWarningReasons(requester),
        ...getTransactionWarningReasons(reading),
      ],
      noteReasons: [],
      signable: reading.signable,
    })
  );
  if (!state) return { ok: false, reason: 'internal-error' };

  return {
    ok: true,
    approval: {
      requester,
      signingAccount: context.signingAccount,
      expectedSender: context.expectedSender,
      network: context.network,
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
      state,
    },
  };
}

export function createStacksTransactionApproval(
  serializedTransaction: unknown,
  context: StacksTransactionApprovalContext
): StacksTransactionApprovalResult {
  try {
    return deriveApproval(serializedTransaction, context);
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
