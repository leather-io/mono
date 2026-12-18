import type {
  Bip322ApprovalPaymentType,
  PsbtApprovalAccountAddresses,
  PsbtApprovalSigningKey,
} from '@leather.io/bitcoin';
import type { BitcoinNetworkModes } from '@leather.io/models';

import type { ApprovalText } from '../approval-text';
import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequestFailure,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from '../approval.types';
import type { BitcoinAccountKeys } from './bitcoin-psbt-approval.types';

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

export type BitcoinMessagePaymentType = Bip322ApprovalPaymentType;

export interface BitcoinMessageSignable {
  message: string;
  messageHash: string;
  address: string;
  key: PsbtApprovalSigningKey;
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
  accountAddresses: PsbtApprovalAccountAddresses;
  paymentType: BitcoinMessagePaymentType;
  address: string | null;
  message: ApprovalText;
  messageHash: string | null;
}

export type BitcoinMessageApprovalFailure = ApprovalRequestFailure;

export type BitcoinMessageApprovalResult = ApprovalResult<
  BitcoinMessageApproval,
  BitcoinMessageApprovalFailure
>;
