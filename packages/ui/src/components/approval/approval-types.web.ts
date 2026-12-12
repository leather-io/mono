import type { ReactNode } from 'react';

import type { ApprovalAccountIconName } from './approval-account-icon.web';
import type { ApprovalRequesterContext } from './approval-identity-context.web';

export type ApprovalLines = ReactNode | ReactNode[];

export type ApprovalGuaranteeKind =
  | 'strict'
  | 'account-only'
  | 'unrestricted'
  | 'final'
  | 'open'
  | 'staking';

export type ApprovalPermissionKind = 'can' | 'cannot';

type ApprovalSigner = 'software' | 'ledger';

interface ApprovalVault {
  name: string;
}

export interface ApprovalAccount {
  icon: ApprovalAccountIconName;
  signer: ApprovalSigner;
  vault?: ApprovalVault;
}

export interface ApprovalNamedAccount extends ApprovalAccount {
  name: string;
  address: string;
}

type ApprovalNetworkId = 'mainnet' | 'testnet' | 'testnet4' | 'signet' | 'devnet';

export interface ApprovalNetwork {
  id: ApprovalNetworkId;
  name: string;
}

interface ApprovalInternalRequester {
  source: 'internal';
  context?: ApprovalRequesterContext;
  origin?: undefined;
  frameOrigin?: undefined;
  connection?: undefined;
  transport?: undefined;
}

interface ApprovalSiteRequester {
  source?: undefined;
  context?: ApprovalRequesterContext;
  origin: string;
  frameOrigin?: string;
  connection: 'connected' | 'not-connected';
  transport?: 'walletconnect';
}

export type ApprovalRequester = ApprovalInternalRequester | ApprovalSiteRequester;
