import { keys } from 'remeda';

import { HIGH_FEE_AMOUNT_STX, STX_DECIMALS } from '@leather.io/constants';
import {
  type StacksSignable,
  type StacksTransactionCaution,
  type StacksTransactionReading,
  type StacksTransactionRefusal,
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

const transactionWarningReasonSources: Record<TransactionWarningReason, 'reading' | 'fee'> = {
  'unrestricted-post-condition-mode': 'reading',
  'unprotected-staking': 'reading',
  'unbounded-sender-outflow': 'reading',
  'unspecified-pox-action': 'reading',
  'argument-network-mismatch': 'reading',
  'unreadable-payout-settings': 'reading',
  'unreadable-pox-address': 'reading',
  'high-fee': 'fee',
  'vault-repeated-key': 'reading',
  'vault-signer-unverified': 'reading',
};

const transactionWarningReasonOrder = keys(transactionWarningReasonSources);

const refusalBlockReasons: { [R in StacksTransactionRefusal]: R & ApprovalBlockReason } = {
  'sender-mismatch': 'sender-mismatch',
  'sender-kind-mismatch': 'sender-kind-mismatch',
  'network-mismatch': 'network-mismatch',
  'chain-id-mismatch': 'chain-id-mismatch',
  'recipient-network-mismatch': 'recipient-network-mismatch',
  'self-transfer': 'self-transfer',
  'invalid-vault-key': 'invalid-vault-key',
  'vault-keys-mismatch': 'vault-keys-mismatch',
  'signer-not-in-vault': 'signer-not-in-vault',
  'signature-outside-vault': 'signature-outside-vault',
  'signer-already-signed': 'signer-already-signed',
  'signer-out-of-order': 'signer-out-of-order',
  'enough-signatures': 'enough-signatures',
};

function isKnownCaution(caution: StacksTransactionCaution) {
  return transactionWarningReasonSources[caution] === 'reading';
}

function isKnownRefusal(refusal: StacksTransactionRefusal) {
  return refusalBlockReasons[refusal] === refusal;
}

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
  if (!reading.refusals.every(isKnownRefusal)) return { ok: false, reason: 'internal-error' };
  if (!reading.cautions.every(isKnownCaution)) return { ok: false, reason: 'internal-error' };

  const requester = toApprovalRequesterView(context.requester);

  const blockReasons: ApprovalBlockReason[] = [
    ...reading.refusals.map(refusal => refusalBlockReasons[refusal]),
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
