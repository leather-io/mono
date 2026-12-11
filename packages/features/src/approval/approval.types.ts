import type { NetworkModes } from '@leather.io/models';

import type { ApprovalOriginDisplay } from './approval-format';

export type ApprovalConnection = 'connected' | 'not-connected';

export type ApprovalRequester =
  | { source: 'internal' }
  | { source: 'external'; origin: string; frameOrigin?: string; connection: ApprovalConnection };

export type ApprovalRequesterView =
  | { source: 'internal' }
  | {
      source: 'external';
      origin: ApprovalOriginDisplay;
      frameOrigin?: ApprovalOriginDisplay;
      connection: ApprovalConnection;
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
  | 'unrestricted-post-condition-mode'
  | 'unbounded-sender-outflow'
  | 'unspecified-pox-action'
  | 'unprotected-staking'
  | 'argument-network-mismatch'
  | 'unreadable-payout-settings'
  | 'unreadable-pox-address'
  | 'high-fee'
  | 'vault-repeated-key'
  | 'vault-signer-unverified';

export type ApprovalBlockReason =
  | 'sender-mismatch'
  | 'sender-kind-mismatch'
  | 'network-mismatch'
  | 'chain-id-mismatch'
  | 'recipient-network-mismatch'
  | 'self-transfer'
  | 'invalid-vault-key'
  | 'vault-keys-mismatch'
  | 'signer-not-in-vault'
  | 'signature-outside-vault'
  | 'signer-already-signed'
  | 'signer-out-of-order'
  | 'enough-signatures'
  | 'invalid-requester-origin'
  | 'requester-not-connected';

export type ApprovalReason = ApprovalWarningReason | ApprovalBlockReason;

export type ApprovalReasonTarget =
  | 'requester'
  | 'network'
  | 'sender'
  | 'signer'
  | 'recipient'
  | 'post-condition-mode'
  | 'post-conditions'
  | 'arguments'
  | 'fee';

export type ApprovalState<TSignable> =
  | { status: 'ready'; notes: ApprovalNoteReason[]; signable: TSignable }
  | {
      status: 'warned';
      reasons: ApprovalWarningReason[];
      notes: ApprovalNoteReason[];
      signable: TSignable;
    }
  | { status: 'blocked'; reasons: ApprovalBlockReason[] };
