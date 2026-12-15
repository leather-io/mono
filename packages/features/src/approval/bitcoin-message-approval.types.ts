import type { BitcoinNetworkModes } from '@leather.io/models';

import type { ApprovalText } from './approval-text';
import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from './approval.types';
import type {
  BitcoinAccountAddresses,
  BitcoinAccountKeys,
  BitcoinSigningKey,
} from './bitcoin-psbt-approval.types';

export type BitcoinMessageBlockReason =
  | ApprovalRequesterBlockReason
  | 'sign-in-domain-mismatch'
  | 'network-mismatch'
  | 'account-mismatch'
  | 'missing-payment-key'
  | 'message-too-large';

export type BitcoinMessageWarningReason =
  | ApprovalRequesterWarningReason
  | 'hidden-message-characters';

export interface BitcoinMessageApprovalContext extends ApprovalContextBase {
  bitcoinNetwork: BitcoinNetworkModes;
  accountKeys: BitcoinAccountKeys;
}

export type BitcoinMessagePaymentType = 'p2wpkh' | 'p2tr';

export interface BitcoinMessageSignable {
  message: string;
  messageHash: string;
  address: string;
  key: BitcoinSigningKey;
  publicKey: string;
  psbtHex: string;
  sighashType: number;
  signatureHash: string;
}

export interface BitcoinMessageApproval
  extends ApprovalBase<
    BitcoinMessageSignable,
    BitcoinMessageBlockReason,
    BitcoinMessageWarningReason
  > {
  bitcoinNetwork: BitcoinNetworkModes;
  accountAddresses: BitcoinAccountAddresses;
  paymentType: BitcoinMessagePaymentType;
  address: string | null;
  message: ApprovalText;
  messageHash: string | null;
}

export type BitcoinMessageApprovalFailure = 'invalid-request' | 'invalid-account-key';

export type BitcoinMessageApprovalResult = ApprovalResult<
  BitcoinMessageApproval,
  BitcoinMessageApprovalFailure
>;
