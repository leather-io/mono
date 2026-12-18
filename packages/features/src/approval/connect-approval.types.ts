import type { BitcoinNetworkModes } from '@leather.io/models';

import type {
  ApprovalBase,
  ApprovalContextBase,
  ApprovalRequestFailure,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
} from './approval.types';

export type ConnectMethod = 'getAddresses' | 'stx_getAddresses';

export type ConnectChain = 'bitcoin' | 'stacks';

export type ConnectBlockReason =
  | ApprovalRequesterBlockReason
  | 'network-mismatch'
  | 'account-mismatch'
  | 'no-account-for-chains';

export type ConnectWarningReason = ApprovalRequesterWarningReason;

export interface ConnectBitcoinKey {
  publicKey: string;
  derivationPath: string;
  descriptor: string;
}

export type ConnectPolicyAccount =
  | { id: string; chain: 'bitcoin'; address: string; descriptor: string }
  | {
      id: string;
      chain: 'stacks';
      address: string;
      threshold: number;
      publicKeys: string[];
    };

export interface ConnectApprovalContext extends ApprovalContextBase {
  bitcoinNetwork: BitcoinNetworkModes;
  fingerprint: string;
  nativeSegwit?: ConnectBitcoinKey;
  taproot?: ConnectBitcoinKey;
  stacksPublicKey?: string;
  activePolicy?: ConnectPolicyAccount;
}

interface ConnectBitcoinAddressBase {
  symbol: 'BTC';
  address: string;
  publicKey: string;
  derivationPath: string;
  descriptor: string;
  fingerprint: string;
}

export type ConnectAddress =
  | (ConnectBitcoinAddressBase & { type: 'p2wpkh' })
  | (ConnectBitcoinAddressBase & { type: 'p2tr'; tweakedPublicKey: string })
  | { symbol: 'BTC'; type: 'p2wsh'; address: string; descriptor: string }
  | { symbol: 'STX'; kind: 'single-sig'; address: string; publicKey: string }
  | { symbol: 'STX'; kind: 'multisig'; address: string; threshold: number; publicKeys: string[] };

export interface ConnectSignable {
  addresses: ConnectAddress[];
  policyId: string | null;
}

export interface ConnectApproval
  extends ApprovalBase<ConnectSignable, ConnectBlockReason, ConnectWarningReason> {
  method: ConnectMethod;
  account: 'wallet' | 'policy';
  chains: ConnectChain[];
  missingChains: ConnectChain[];
  addresses: ConnectAddress[];
}

export type ConnectApprovalFailure = ApprovalRequestFailure;

export type ConnectApprovalResult = ApprovalResult<ConnectApproval, ConnectApprovalFailure>;
