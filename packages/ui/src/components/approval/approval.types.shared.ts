import type { ReactNode } from 'react';

export type ApprovalAccountIconName =
  | 'pizza'
  | 'sparkles'
  | 'piggyBank'
  | 'orange'
  | 'car'
  | 'alien'
  | 'saturn'
  | 'bank'
  | 'rocket'
  | 'folder'
  | 'smile'
  | 'code'
  | 'zap'
  | 'gift'
  | 'colorPalette'
  | 'home'
  | 'space'
  | 'box'
  | 'heart'
  | 'flag';

export interface ApprovalIdentityContext {
  status: 'clear' | 'neutral' | 'caution' | 'blocked';
  label: string;
}

export interface ApprovalRequesterContext extends ApprovalIdentityContext {
  kind?: 'new-site';
  description: string;
}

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

export interface ApprovalShownNetwork {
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

export type ApprovalShownRequester = ApprovalInternalRequester | ApprovalSiteRequester;
