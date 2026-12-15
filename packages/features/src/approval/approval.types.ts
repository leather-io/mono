import type { NetworkModes } from '@leather.io/models';

import type { ApprovalOriginDisplay } from './approval-format';

export type ApprovalConnection = 'connected' | 'not-connected';

export type ApprovalRequester =
  | { source: 'internal' }
  | {
      source: 'external';
      origin: string;
      frameOrigin?: string;
      connection: ApprovalConnection;
      flagged?: boolean;
    };

export type ApprovalRequesterView =
  | { source: 'internal' }
  | {
      source: 'external';
      origin: ApprovalOriginDisplay;
      frameOrigin?: ApprovalOriginDisplay;
      connection: ApprovalConnection;
      flagged?: true;
    };

export type ApprovalSigner = 'software' | 'ledger';

export interface ApprovalSigningAccount {
  address: string;
  index: number;
  signer: ApprovalSigner;
}

export interface ApprovalNetwork {
  id: string;
  name: string;
  mode: NetworkModes;
}

export type ApprovalNoteReason = never;

export type ApprovalWarningReason =
  | 'embedded-requester'
  | 'hidden-message-characters'
  | 'unrestricted-post-condition-mode'
  | 'unbounded-sender-outflow'
  | 'unspecified-pox-action'
  | 'unprotected-staking'
  | 'argument-network-mismatch'
  | 'unreadable-payout-settings'
  | 'unreadable-pox-address'
  | 'high-fee'
  | 'vault-repeated-key'
  | 'vault-signer-unverified'
  | 'truncated-value'
  | 'sighash-single'
  | 'sighash-anyone-can-pay'
  | 'unverified-amount'
  | 'taproot-script-path'
  | 'shared-input-signature'
  | 'taproot-script-tree'
  | 'non-address-output';

export type ApprovalBlockReason =
  | 'sender-mismatch'
  | 'sender-kind-mismatch'
  | 'network-mismatch'
  | 'account-mismatch'
  | 'no-account-for-chains'
  | 'missing-payment-key'
  | 'chain-id-mismatch'
  | 'recipient-network-mismatch'
  | 'message-signing-transaction'
  | 'sign-in-domain-mismatch'
  | 'invalid-message-domain'
  | 'message-too-large'
  | 'descriptor-signing-unsupported'
  | 'duplicate-input'
  | 'wallet-utxo-mismatch'
  | 'invalid-previous-transaction'
  | 'unproven-account-input'
  | 'inconsistent-input-scripts'
  | 'inconsistent-taproot-data'
  | 'sighash-none'
  | 'invalid-sighash'
  | 'disallowed-sighash'
  | 'outputs-exceed-inputs'
  | 'self-transfer'
  | 'insufficient-balance'
  | 'invalid-vault-key'
  | 'duplicate-vault-key'
  | 'vault-threshold-out-of-range'
  | 'vault-keys-mismatch'
  | 'signer-not-in-vault'
  | 'vault-already-saved'
  | 'input-outside-vault'
  | 'signature-outside-vault'
  | 'signer-already-signed'
  | 'signer-out-of-order'
  | 'enough-signatures'
  | 'sign-index-out-of-range'
  | 'sign-index-not-owned'
  | 'sign-index-finalized'
  | 'nothing-to-sign'
  | 'input-data-missing'
  | 'ledger-unsupported-spend'
  | 'broadcast-incomplete'
  | 'invalid-requester-origin'
  | 'flagged-requester'
  | 'requester-not-connected';

export type ApprovalReason = ApprovalWarningReason | ApprovalBlockReason;

export type ApprovalRequesterWarningReason = Extract<ApprovalWarningReason, 'embedded-requester'>;

export type ApprovalRequesterBlockReason = Extract<
  ApprovalBlockReason,
  'invalid-requester-origin' | 'flagged-requester' | 'requester-not-connected'
>;

export type ApprovalReasonTarget =
  | 'requester'
  | 'network'
  | 'sender'
  | 'signer'
  | 'recipient'
  | 'message'
  | 'post-condition-mode'
  | 'post-conditions'
  | 'arguments'
  | 'fee'
  | 'inputs'
  | 'outputs'
  | 'signing';

export type ApprovalState<
  TSignable,
  TBlockReason extends ApprovalBlockReason = ApprovalBlockReason,
  TWarningReason extends ApprovalWarningReason = ApprovalWarningReason,
> =
  | { status: 'ready'; notes: ApprovalNoteReason[]; signable: TSignable }
  | {
      status: 'warned';
      reasons: TWarningReason[];
      notes: ApprovalNoteReason[];
      signable: TSignable;
    }
  | { status: 'blocked'; reasons: TBlockReason[] };

export interface ApprovalContextBase {
  requester: ApprovalRequester;
  signingAccount: ApprovalSigningAccount;
  network: ApprovalNetwork;
}

export interface ApprovalBase<
  TSignable,
  TBlockReason extends ApprovalBlockReason = ApprovalBlockReason,
  TWarningReason extends ApprovalWarningReason = ApprovalWarningReason,
> {
  requester: ApprovalRequesterView;
  signingAccount: ApprovalSigningAccount;
  network: ApprovalNetwork;
  state: ApprovalState<TSignable, TBlockReason, TWarningReason>;
}

export type ApprovalRequestFailure = 'invalid-request' | 'invalid-account-key';

export type ApprovalResult<TApproval, TFailure> =
  | { ok: true; approval: TApproval }
  | { ok: false; reason: TFailure | 'internal-error' };
