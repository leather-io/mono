import type { ComponentProps } from 'react';

import type {
  ApprovalAccountAvatar,
  ApprovalFooter,
  ApprovalHeader,
  ApprovalRecipientRow,
  ApprovalSigners,
  FeeSpeedIcon,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';

export const feeSpeeds: ComponentProps<typeof FeeSpeedIcon>['speed'][] = [
  'slow',
  'standard',
  'fast',
  'custom',
];

export type GalleryAccount = ComponentProps<typeof ApprovalAccountAvatar>['account'];

export const softwareAccount: GalleryAccount = { icon: 'pizza', signer: 'software' };

export const rowSlotWidths = ['360px', '280px', '200px', '120px'];

export const galleryContractId = `${galleryAddress}.bitflow-swap-router-v-1-2`;

export const galleryTxId = '0x7c9e6a3f1d2b4c5e8f0a1b2c3d4e5f60718293a4b5c6d7e8f9011223344556677';

export const longUnbroken = 'x'.repeat(180);

export const hostileRecipientNames: NonNullable<
  ComponentProps<typeof ApprovalRecipientRow>['name']
>[] = [
  { value: galleryAddress, kind: 'bns', source: 'Looked up in BNS by Leather, just now' },
  { value: `alice.btc\u202ESP000000000000000000002Q6VF78`, kind: 'bns' },
  { value: `${longUnbroken}.btc`, kind: 'yours', source: longUnbroken, caution: longUnbroken },
  { value: '', kind: 'bns' },
  { value: '\u200B\u2060', kind: 'bns' },
  { value: 'a          b', kind: 'yours' },
  { value: `alice.btc${'\n'.repeat(6)}SP000000000000000000002Q6VF78`, kind: 'bns' },
  { value: 'bob\u2069\u2069\u202E', kind: 'yours' },
];

export const galleryBitcoinAddress = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';

export const galleryFingerprint =
  '9c41e7b2d05af36e8b17c4290df5a6e3417bc82e5d9f0a6c3b84e1d27f56a09c';

export const gallerySigners: ComponentProps<typeof ApprovalSigners>['signers'] = [
  { name: 'Member 2', device: 'ledger', status: 'signed', detail: 'proposed it' },
  { name: 'Account 1 (you)', device: 'extension', status: 'signing', account: softwareAccount },
  { name: 'Member 3', device: 'mobile', status: 'waiting' },
  { name: 'Member 4', device: 'ledger', status: 'declined' },
  { name: 'Member 5', device: 'mobile', status: 'not-needed' },
];

export const hostileSymbols = ['\u202EXTS 000,1', '000 USDC', longUnbroken];

export const hostileContractId = `${galleryAddress}\u202E.${'evil-contract-name-'.repeat(8)}`;

export type FooterAcknowledged = Extract<
  NonNullable<ComponentProps<typeof ApprovalFooter>['confirmation']>,
  { mode: 'acknowledge' }
>['acknowledged'];

export const footerStatement = 'I understand this isn’t Bitflow’s contract';

export const footerTotal = { amount: { value: '2,400.002100', symbol: 'STX' }, fiat: '$1,949.76' };

export const hostileOrigin = `https://app.bitflow.finance\u202Emoc.live`;

export type ShellRequester = ComponentProps<typeof ApprovalHeader>['requester'];

export type ShellAccount = NonNullable<ComponentProps<typeof ApprovalHeader>['account']>;

export type ShellNetwork = ComponentProps<typeof ApprovalHeader>['network'];

export const shellWidths = ['360px', '280px', '200px', '120px'];

export const shellHeights = ['600px', '400px'];

export const shellMainnet: ShellNetwork = { id: 'mainnet', name: 'Mainnet' };

export const shellAccount: ShellAccount = {
  ...softwareAccount,
  name: 'Account 1',
  address: galleryAddress,
};

export const shellLedgerAccount: ShellAccount = {
  icon: 'rocket',
  signer: 'ledger',
  name: 'Ledger 1',
  address: galleryBitcoinAddress,
};

export const shellSite: ShellRequester = {
  origin: 'https://app.bitflow.finance',
  connection: 'connected',
};

export const cautionDetails =
  'Without post-conditions, nothing limits what this contract can take from your account.';

export const trayMessage =
  'Sign in to Bitflow.\n\nNonce: 8f3a1c9e\nIssued: 2026-12-12T09:30:00Z\n'.repeat(6);
