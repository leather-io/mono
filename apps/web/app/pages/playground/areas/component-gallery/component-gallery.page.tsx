import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';

import { Box, Flex, styled } from 'leather-styles/jsx';
import { CopyAddress } from '~/components/copy-address';

import type {
  AuthNetworkId,
  Vault,
  VaultAccount,
  VaultAccountSigner,
  VaultMember,
} from '@leather.io/models';
import {
  AddressDisplayer,
  ApprovalAccountAvatar,
  ApprovalAccountPicker,
  ApprovalAccountPickerSheet,
  ApprovalArgumentRow,
  ApprovalAssetRow,
  ApprovalCallout,
  ApprovalCaution,
  ApprovalCheck,
  ApprovalChoice,
  ApprovalChoiceList,
  ApprovalContractRow,
  ApprovalCopyAction,
  ApprovalDetailGroup,
  ApprovalDetailGroups,
  ApprovalExactAmount,
  ApprovalFeeIcon,
  ApprovalFeePicker,
  ApprovalFeeRow,
  ApprovalFingerprint,
  ApprovalFooter,
  ApprovalGuarantee,
  ApprovalHeader,
  ApprovalIdentifier,
  ApprovalInlineAction,
  ApprovalLedgerDevice,
  ApprovalLegRow,
  ApprovalNote,
  ApprovalOptionsProvider,
  ApprovalOriginName,
  ApprovalPanel,
  ApprovalPermission,
  ApprovalQueueBar,
  ApprovalRecipientAvatar,
  ApprovalRecipientRow,
  ApprovalRequesterIcon,
  ApprovalRow,
  ApprovalRowAction,
  ApprovalSection,
  ApprovalShell,
  ApprovalSigners,
  ApprovalSourceCheck,
  ApprovalStatusLabel,
  ApprovalSwitchRow,
  ApprovalTray,
  Button,
  FeeSpeedIcon,
  ItemLayout,
  ListContainer,
  ListItemBox,
  LockIcon,
  Sheet,
  SheetHeader,
  StxAvatarIcon,
  Badge as UiBadge,
  type BadgeProps as UiBadgeProps,
} from '@leather.io/ui';

import { AccountDetailsCard } from '../../../multisig/account/components/account-details-card';
import { AvatarCircle } from '../../../multisig/components/avatar-circle';
import { AvatarSq } from '../../../multisig/components/avatar-sq';
import { Badge, type BadgeVariant } from '../../../multisig/components/badge';
import { ChainAvatar } from '../../../multisig/components/chain-avatar';
import { ChainPill } from '../../../multisig/components/chain-pill';
import { MultisigErrorState } from '../../../multisig/components/multisig-error-state';
import { MultisigHero } from '../../../multisig/components/multisig-hero';
import { TextField } from '../../../multisig/components/text-field';
import { VaultActivityList } from '../../../multisig/components/vault-activity-list';
import { CreateVaultTile } from '../../../multisig/dashboard/components/create-vault-tile';
import { vaultThemeFromName } from '../../../multisig/multisig-tokens';
import { VaultStatusCard } from '../../../multisig/vault/components/vault-status-card';
import {
  mockAccountNames,
  mockAccountThresholds,
  mockActivityItems,
  mockVaultNames,
} from '../../data/activity-mock-data';

// Living playground area: every multisig view-surface and component permutation
// stacked on one page with mock data, so the real components can be eyeballed
// and tweaked without the wallet/backend gate.
const NETWORK: AuthNetworkId = 'stx:mainnet';
const ME = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKQVX8X0G';
const ADDR_2 = 'SP3FBR2AGK5H9QBDH3EEN6DF8EK8JY7RX8QJ5SVTE';
const ADDR_3 = 'SP1H1733V5MZ3SZ9XRW9FKYGEZT0JDGEB8Y634C7R';

const members: VaultMember[] = [
  { membershipId: 'm1', address: ME, name: 'Me', membershipStatus: 'joined', user: null },
  { membershipId: 'm2', address: ADDR_2, name: 'Amber', membershipStatus: 'joined', user: null },
  { membershipId: 'm3', address: ADDR_3, name: 'Jane', membershipStatus: 'joined', user: null },
];

const vault: Vault = {
  id: 'vault-preview',
  name: 'Team Treasury',
  theme: 'Orange',
  icon: null,
  network: NETWORK,
  status: 'active',
  createdBy: 'u0',
  createdAt: '',
  members,
};

const signers: VaultAccountSigner[] = members.map((member, index) => ({
  network: NETWORK,
  publicKey: '',
  address: member.address,
  id: `signer-${index}`,
  userId: `u${index}`,
  xpub: null,
  xpubOriginFingerprint: null,
  xpubOriginPath: null,
  signerIndex: index,
  signingPubkey: '',
}));

const account: VaultAccount = {
  id: 'account-preview',
  vaultId: vault.id,
  name: 'Operating account',
  icon: 'piggybank',
  network: NETWORK,
  threshold: 2,
  multisigAddress: 'SM2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKQABCDEFG',
  accountIndex: 0,
  createdAt: '',
  signers,
  pendingTransactionCount: 1,
  queuedTransactionCount: 0,
};

const orangeTheme = vaultThemeFromName('Orange').id;
const blueTheme = vaultThemeFromName('Blue').id;

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Box mb="space.11">
      <styled.h2
        textStyle="heading.05"
        mb="space.01"
        pb="space.02"
        borderBottomWidth="1px"
        borderBottomStyle="solid"
        borderBottomColor="ink.border-default"
      >
        {title}
      </styled.h2>
      {note && (
        <styled.p textStyle="caption.01" color="ink.text-subdued" mb="space.05">
          {note}
        </styled.p>
      )}
      <Box mt="space.05">{children}</Box>
    </Box>
  );
}

function Slot({ label, width, children }: { label: string; width?: string; children: ReactNode }) {
  return (
    <Box width={width ?? '420px'} maxWidth="100%">
      <styled.div textStyle="caption.01" color="ink.text-subdued" mb="space.02">
        {label}
      </styled.div>
      {children}
    </Box>
  );
}

const badgeVariants: BadgeVariant[] = ['default', 'error', 'info', 'pending', 'success', 'warning'];
const uiBadgeSizes: NonNullable<UiBadgeProps['size']>[] = ['sm', 'md'];
const feeSpeeds: ComponentProps<typeof FeeSpeedIcon>['speed'][] = [
  'slow',
  'standard',
  'fast',
  'custom',
];
const galleryAddress = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const sourceStatuses: ComponentProps<typeof ApprovalSourceCheck>['status'][] = [
  'clear',
  'neutral',
  'caution',
  'blocked',
];
type GuaranteeKind = ComponentProps<typeof ApprovalGuarantee>['kind'];
const guaranteeBodies: Record<GuaranteeKind, string> = {
  strict: 'Only the amounts shown can leave.',
  'account-only': 'Only your account can spend from this transaction.',
  unrestricted: 'Any asset can leave.',
  final: 'Outputs cannot change after you sign.',
  open: 'Outputs can change after you sign.',
  staking: 'Your STX stay in your account while locked.',
};
const guaranteeKinds: GuaranteeKind[] = [
  'strict',
  'account-only',
  'final',
  'staking',
  'unrestricted',
  'open',
];
type GalleryAccount = ComponentProps<typeof ApprovalAccountAvatar>['account'];
type StatusTone = NonNullable<ComponentProps<typeof ApprovalStatusLabel>['tone']>;
const softwareAccount: GalleryAccount = { icon: 'pizza', signer: 'software' };
const galleryAccounts: { label: string; account: GalleryAccount }[] = [
  { label: 'software', account: softwareAccount },
  { label: 'ledger', account: { icon: 'rocket', signer: 'ledger' } },
  { label: 'vault', account: { ...softwareAccount, vault: { name: 'Team Treasury' } } },
  {
    label: 'ledger vault',
    account: { icon: 'rocket', signer: 'ledger', vault: { name: 'Team Treasury' } },
  },
];
const accountIconNames: GalleryAccount['icon'][] = [
  'pizza',
  'sparkles',
  'piggyBank',
  'orange',
  'car',
  'alien',
  'saturn',
  'bank',
  'rocket',
  'folder',
  'smile',
  'code',
  'zap',
  'gift',
  'colorPalette',
  'home',
  'space',
  'box',
  'heart',
  'flag',
];
const requesterOrigins = [
  'https://app.leather.io',
  'https://www.bitflow.finance',
  'http://localhost:3000',
  'not an origin',
];
const galleryOrigins = [
  'https://app.bitflow.finance',
  'https://app.bitflow.finance:8443',
  'https://xn--lather-3of.io',
  'https://staging.preview.swap.app.very-long-subdomain.bitflow.finance:8443',
  'https://leather.io.wallet-login.example.co.uk',
  'http://localhost:3000',
  'https://leather.io@evil.com',
  'not an origin',
];
const originSlotWidths = ['280px', '200px', '120px'];
const statusTones: StatusTone[] = ['neutral', 'info', 'success', 'warning', 'error'];
const rowSlotWidths = ['360px', '280px', '200px', '120px'];
const galleryContractId = `${galleryAddress}.bitflow-swap-router-v-1-2`;
const galleryTxId = '0x7c9e6a3f1d2b4c5e8f0a1b2c3d4e5f60718293a4b5c6d7e8f9011223344556677';
const galleryArguments: ComponentProps<typeof ApprovalArgumentRow>['argument'][] = [
  {
    name: 'amount',
    type: 'uint',
    value: 'u1000000000',
    decoded: <ApprovalExactAmount value="1,000.000000" symbol="STX" />,
  },
  { name: 'recipient', type: 'principal', value: galleryContractId },
  { name: 'memo', type: 'optional', value: 'none' },
  {
    name: 'route',
    type: 'tuple',
    fields: [
      { key: 'a', value: `${galleryAddress}.token-wstx` },
      { key: 'b', value: `${galleryAddress}.token-abtc` },
    ],
  },
];
const longUnbroken = 'x'.repeat(180);
const galleryEstimateSource = {
  name: 'Simulation',
  explanation: 'Leather ran this transaction against the current chain state to get this amount.',
};
const hostileRecipientNames: NonNullable<ComponentProps<typeof ApprovalRecipientRow>['name']>[] = [
  { value: galleryAddress, kind: 'bns', source: 'Looked up in BNS by Leather, just now' },
  { value: `alice.btc\u202ESP000000000000000000002Q6VF78`, kind: 'bns' },
  { value: `${longUnbroken}.btc`, kind: 'yours', source: longUnbroken, caution: longUnbroken },
  { value: '', kind: 'bns' },
  { value: '\u200B\u2060', kind: 'bns' },
  { value: 'a          b', kind: 'yours' },
  { value: `alice.btc${'\n'.repeat(6)}SP000000000000000000002Q6VF78`, kind: 'bns' },
  { value: 'bob\u2069\u2069\u202E', kind: 'yours' },
];
const galleryBitcoinAddress = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const galleryFingerprint = '9c41e7b2d05af36e8b17c4290df5a6e3417bc82e5d9f0a6c3b84e1d27f56a09c';
const longFingerprintLength = 100000;
const gallerySigners: ComponentProps<typeof ApprovalSigners>['signers'] = [
  { name: 'Member 2', device: 'ledger', status: 'signed', detail: 'proposed it' },
  { name: 'Account 1 (you)', device: 'extension', status: 'signing', account: softwareAccount },
  { name: 'Member 3', device: 'mobile', status: 'waiting' },
  { name: 'Member 4', device: 'ledger', status: 'declined' },
  { name: 'Member 5', device: 'mobile', status: 'not-needed' },
];
const hostileSigners: ComponentProps<typeof ApprovalSigners>['signers'] = [
  { name: longUnbroken, device: 'ledger', status: 'signed', detail: longUnbroken },
  { name: 'Member\u202E dengiS', device: 'mobile', status: 'declined' },
  { name: 'Signed', device: 'extension', status: 'waiting', detail: 'Signed\u202E dengiS' },
  { name: '', device: 'ledger', status: 'declined' },
];
const hostileSymbols = ['\u202EXTS 000,1', '000 USDC', longUnbroken];
const hostileContractId = `${galleryAddress}\u202E.${'evil-contract-name-'.repeat(8)}`;
const hostileArguments: ComponentProps<typeof ApprovalArgumentRow>['argument'][] = [
  {
    name: `long_argument_name_${longUnbroken}`,
    type: `(tuple (${'very-long-type-'.repeat(8)} uint))`,
    value: longUnbroken,
    decoded: longUnbroken,
  },
  { name: 'override', type: 'string-ascii', value: 'safe\u202Etxet desrever' },
  { name: 'zero\u200Bwidth', type: 'buff', value: '0x00\u200B\u200Bff\nsecond line' },
  { name: '', type: '', value: '' },
  { name: 'spaces', type: 'string-ascii', value: 'a          b' },
  { name: 'spaces', type: 'string-ascii', value: '       ' },
  { name: 'markup', type: 'string-ascii', value: '<img src=x onerror=alert(1)>' },
  { name: 'trailing dot', type: 'principal', value: 'Pay bob.' },
  {
    name: 'fields',
    type: 'tuple',
    fields: [{ key: `key_${longUnbroken}`, value: `${galleryAddress}.${longUnbroken}` }],
  },
];
type FooterAcknowledged = Extract<
  NonNullable<ComponentProps<typeof ApprovalFooter>['confirmation']>,
  { mode: 'acknowledge' }
>['acknowledged'];
type FooterEntry = Extract<
  NonNullable<ComponentProps<typeof ApprovalFooter>['confirmation']>,
  { mode: 'retype' }
>['entry'];
type FooterStage = 'ready' | 'warned' | 'blocked' | 'busy';
const footerStages: FooterStage[] = ['ready', 'warned', 'blocked', 'busy'];
const footerStatement = 'I understand this isn’t Bitflow’s contract';
const footerHighlight = { start: 16, length: 4 };
const footerTotal = { amount: { value: '2,400.002100', symbol: 'STX' }, fiat: '$1,949.76' };
const hostileOrigin = `https://app.bitflow.finance\u202Emoc.live`;

type ShellRequester = ComponentProps<typeof ApprovalHeader>['requester'];
type ShellAccount = NonNullable<ComponentProps<typeof ApprovalHeader>['account']>;
type ShellNetwork = ComponentProps<typeof ApprovalHeader>['network'];
const shellWidths = ['360px', '280px', '200px', '120px'];
const shellHeights = ['600px', '400px'];
const shellMainnet: ShellNetwork = { id: 'mainnet', name: 'Mainnet' };
const shellTestnet: ShellNetwork = { id: 'testnet', name: 'Testnet' };
const shellAccount: ShellAccount = {
  ...softwareAccount,
  name: 'Account 1',
  address: galleryAddress,
};
const shellLedgerAccount: ShellAccount = {
  icon: 'rocket',
  signer: 'ledger',
  name: 'Ledger 1',
  address: galleryBitcoinAddress,
};
const shellVaultAccount: ShellAccount = {
  ...shellAccount,
  vault: { name: 'Team Treasury' },
};
const shellHostileAccount: ShellAccount = {
  icon: 'pizza',
  signer: 'software',
  name: `Account 1 \u202E${longUnbroken}`,
  address: `${galleryAddress}\u202Eevil`,
};
const shellSite: ShellRequester = {
  origin: 'https://app.bitflow.finance',
  connection: 'connected',
};
const shellNewSite: ShellRequester = {
  origin: 'http://localhost:3000',
  connection: 'not-connected',
  context: {
    status: 'caution',
    label: 'New site',
    description: 'You have not used this site with Leather before.',
  },
};
const shellFlaggedSite: ShellRequester = {
  origin: 'https://claim-sbtc.net',
  connection: 'connected',
  context: {
    status: 'blocked',
    label: 'Reported site',
    description: 'This example site is reported for stealing funds.',
  },
};
const shellInternal: ShellRequester = {
  source: 'internal',
  context: {
    status: 'neutral',
    label: 'Started in Leather',
    description: 'This is a send you started in Leather, rather than a request from another site.',
  },
};
const shellEmbedded: ShellRequester = {
  origin: 'https://stx.asigna.io',
  frameOrigin: 'https://app.velar.com',
  connection: 'connected',
  transport: 'walletconnect',
};
const shellLongHost: ShellRequester = {
  origin: `https://${'leather.io.'.repeat(8)}evil.example`,
  connection: 'not-connected',
  context: {
    status: 'caution',
    label: `New site \u202E${longUnbroken}`,
    description: `\u202E${longUnbroken}`,
  },
};
const shellLongHint = 'Leather keeps this text in view without hiding the buttons. '.repeat(17);
const shellLongRows = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];

const cautionDetails =
  'Without post-conditions, nothing limits what this contract can take from your account.';

type TrayWallets = ComponentProps<typeof ApprovalAccountPickerSheet>['wallets'];
type TrayAccountSet = 'few' | 'hostile' | 'many' | 'none';
type TrayFooterMode = 'tap' | 'hold' | 'acknowledge';
type TrayOpen = 'none' | 'account' | 'fee';
const trayAccountSets: TrayAccountSet[] = ['few', 'hostile', 'many', 'none'];
const trayFooterModes: TrayFooterMode[] = ['tap', 'hold', 'acknowledge'];
const trayManyCount = 200;
const trayOpenDelayMs = 1000;
const trayStatement = 'I checked the account and the fee';
const trayMessage = 'Sign in to Bitflow.\n\nNonce: 8f3a1c9e\nIssued: 2026-12-12T09:30:00Z\n'.repeat(
  6
);
const trayFees = [
  { value: 'low', label: 'Slow', amount: '0.001000' },
  { value: 'standard', label: 'Standard', amount: '0.002100' },
  { value: 'high', label: 'Fast', amount: '0.004800' },
];
const trayFewWallets: TrayWallets = [
  {
    name: 'Wallet 1',
    accounts: [
      {
        id: 'few-1',
        account: shellAccount,
        bitcoinAddress: galleryBitcoinAddress,
        fiatBalance: '$1,949.76',
      },
      {
        id: 'few-2',
        account: { icon: 'rocket', signer: 'software', name: 'Savings', address: ADDR_2 },
        bitcoinAddress: galleryBitcoinAddress,
        fiatBalance: '$12.40',
      },
      {
        id: 'few-3',
        account: { icon: 'pizza', signer: 'software', name: 'Team', address: ADDR_3 },
      },
    ],
  },
  {
    name: 'Ledger wallet',
    isLedger: true,
    accounts: [{ id: 'few-4', account: shellLedgerAccount, fiatBalance: '$0.00' }],
  },
];
const trayHostileWallets: TrayWallets = [
  {
    name: `Wallet \u202E${longUnbroken}`,
    accounts: [
      {
        id: 'hostile-1',
        account: { ...softwareAccount, name: longUnbroken, address: longUnbroken },
        bitcoinAddress: longUnbroken,
        fiatBalance: longUnbroken,
      },
      {
        id: 'hostile-2',
        account: { ...softwareAccount, name: galleryAddress, address: ADDR_2 },
      },
      {
        id: 'hostile-3',
        account: {
          ...softwareAccount,
          name: `Savings\u202E tnerruC`,
          address: `SP2J\u202E6ZY4`,
        },
        bitcoinAddress: 'bc1q    ar0s',
      },
      { id: 'hostile-4', account: { ...softwareAccount, name: '', address: '' } },
      { id: 'hostile-5', account: { ...softwareAccount, name: 'Connected', address: ADDR_3 } },
      { id: 'hostile-6', account: { ...softwareAccount, name: 'Current', address: ME } },
      {
        id: 'hostile-7',
        account: { ...softwareAccount, name: `Account 1\nSP2J6ZY48GV1`, address: ADDR_2 },
      },
    ],
  },
  { name: '', isLedger: true, accounts: [{ id: 'hostile-8', account: shellLedgerAccount }] },
  { name: 'Empty wallet', accounts: [] },
];
const trayManyWallets: TrayWallets = [
  {
    name: 'Wallet 1',
    accounts: Array.from({ length: trayManyCount }, (_, index) => ({
      id: `many-${index}`,
      account: {
        ...softwareAccount,
        name: `Account ${index + 1}`,
        address: `SP${String(index).padStart(3, '0')}J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7`,
      },
    })),
  },
];
const trayWalletSets: Record<TrayAccountSet, TrayWallets> = {
  few: trayFewWallets,
  hostile: trayHostileWallets,
  many: trayManyWallets,
  none: [],
};
const trayFirstIds: Record<TrayAccountSet, string> = {
  few: 'few-1',
  hostile: 'hostile-1',
  many: 'many-149',
  none: '',
};

function findTrayOption(wallets: TrayWallets, id: string) {
  return wallets.flatMap(wallet => wallet.accounts).find(option => option.id === id);
}

const legTaprootAddress = 'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297';
const legLongAddress = `bc1p${'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.repeat(3).slice(0, 86)}`;
const legManyCount = 200;

function ApprovalLegGallery() {
  const [width, setWidth] = useState(shellWidths[0]);

  return (
    <Section
      title="Approval Bitcoin leg rows"
      note="One input or output of a Bitcoin transaction: a send with change, a PSBT with flagged legs, hostile legs, and a shell holding 200 legs."
    >
      <Flex
        gap="space.02"
        flexWrap="wrap"
        alignItems="center"
        mb="space.05"
        color="ink.text-primary"
      >
        {shellWidths.map(option => (
          <Button
            key={option}
            size="sm"
            variant={width === option ? 'solid' : 'outline'}
            data-gallery-leg-width={option}
            onClick={() => setWidth(option)}
          >
            {option}
          </Button>
        ))}
      </Flex>
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Send with change" width={width}>
            <Box
              bg="ink.background-primary"
              color="ink.text-primary"
              style={{ width }}
              data-gallery-leg="send"
            >
              <ApprovalSection label="Inputs">
                <ApprovalLegRow
                  side="input"
                  index={0}
                  owner="yours"
                  address={galleryBitcoinAddress}
                  amount={{ value: '0.00600000', symbol: 'BTC' }}
                />
                <ApprovalLegRow
                  side="input"
                  index={1}
                  owner="yours"
                  address={galleryBitcoinAddress}
                  amount={{ value: '0.00400000', symbol: 'BTC' }}
                />
              </ApprovalSection>
              <ApprovalSection label="Outputs">
                <ApprovalLegRow
                  side="output"
                  index={0}
                  owner="external"
                  address={legTaprootAddress}
                  amount={{ value: '0.00750000', symbol: 'BTC' }}
                  caption="Recipient 1 of 1"
                />
                <ApprovalLegRow
                  side="output"
                  index={1}
                  owner="change"
                  address={galleryBitcoinAddress}
                  amount={{ value: '0.00240000', symbol: 'BTC' }}
                  caption="Native SegWit change"
                />
              </ApprovalSection>
            </Box>
          </Slot>
          <Slot label="PSBT with flagged legs" width={width}>
            <Box
              bg="ink.background-primary"
              color="ink.text-primary"
              style={{ width }}
              data-gallery-leg="flagged"
            >
              <ApprovalSection label="Inputs">
                <ApprovalLegRow
                  side="input"
                  index={0}
                  owner="yours"
                  address={galleryBitcoinAddress}
                  flags={['unverified']}
                />
                <ApprovalLegRow
                  side="input"
                  index={1}
                  owner="yours"
                  address={galleryBitcoinAddress}
                  amount={{ value: '0.00000546', symbol: 'BTC' }}
                  flags={['inscription-or-rune']}
                />
                <ApprovalLegRow
                  side="input"
                  index={2}
                  owner="external"
                  address={legTaprootAddress}
                  amount={{ value: '0.00010000', symbol: 'BTC' }}
                  caption="Signed by its owner"
                />
              </ApprovalSection>
              <ApprovalSection label="Outputs">
                <ApprovalLegRow
                  side="output"
                  index={0}
                  owner="yours"
                  address={legTaprootAddress}
                  amount={{ value: '0.00010000', symbol: 'BTC' }}
                  caption="A script that includes your key"
                  flags={['script-path']}
                />
                <ApprovalLegRow
                  side="output"
                  index={1}
                  script="unreadable"
                  amount={{ value: '0.00120000', symbol: 'BTC' }}
                />
                <ApprovalLegRow
                  side="output"
                  index={2}
                  script="data"
                  amount={{ value: '0.00000000', symbol: 'BTC' }}
                  caption="Data only, no bitcoin"
                />
              </ApprovalSection>
            </Box>
          </Slot>
          <Slot label="Hostile legs" width={width}>
            <Box
              bg="ink.background-primary"
              color="ink.text-primary"
              style={{ width }}
              data-gallery-leg="hostile"
            >
              <ApprovalSection label="Outputs">
                <ApprovalLegRow
                  side="output"
                  index={0}
                  owner="external"
                  address={legLongAddress}
                  amount={{ value: '20999999.97690000', symbol: 'BTC' }}
                  caption={`Yours ${galleryBitcoinAddress}`}
                />
                <ApprovalLegRow
                  side="output"
                  index={123456789}
                  owner="external"
                  address={`bc1q\u202E${longUnbroken}`}
                  amount={{ value: longUnbroken, symbol: '\u202ECTB' }}
                  caption={longUnbroken}
                  flags={['script-path', 'inscription-or-rune']}
                />
                <ApprovalLegRow
                  side="output"
                  index={-1}
                  owner="change"
                  address=""
                  amount={{ value: '0.00000001', symbol: 'BTC' }}
                />
              </ApprovalSection>
            </Box>
          </Slot>
          <Slot label="200 inputs in a shell">
            <Box style={{ width, height: shellHeights[0] }} data-gallery-leg="shell">
              <ApprovalShell
                title="Sign a transaction"
                header={
                  <ApprovalHeader
                    requester={shellSite}
                    account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="leg-gallery"
                    primaryLabel="Sign"
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <ApprovalSection label="Inputs">
                  {Array.from({ length: legManyCount }, (_, index) => (
                    <ApprovalLegRow
                      key={index}
                      side="input"
                      index={index}
                      owner="yours"
                      address={galleryBitcoinAddress}
                      amount={{ value: '0.00000600', symbol: 'BTC' }}
                    />
                  ))}
                </ApprovalSection>
              </ApprovalShell>
            </Box>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}

type LedgerStage = ComponentProps<typeof ApprovalLedgerDevice>['stage'];
const ledgerStages: LedgerStage[] = [
  'connect',
  'locked',
  'opening-app',
  'chooser',
  'chooser-canceled',
  'checking',
  'policy',
  'device',
  'connected',
  'signed',
  'rejected',
  'disconnected',
  'wrong-device',
  'wrong-app',
  'busy',
  'outdated-app',
  'invalid-payload',
];

function ApprovalLedgerGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [liveStage, setLiveStage] = useState<LedgerStage>('connect');

  return (
    <Section
      title="Approval Ledger device"
      note="The device picture and its fixed text for every stage, with the animation off. The live example runs the connection animation (not under reduced motion) and announces a stage change once."
    >
      <Flex
        gap="space.02"
        flexWrap="wrap"
        alignItems="center"
        mb="space.05"
        color="ink.text-primary"
      >
        {shellWidths.map(option => (
          <Button
            key={option}
            size="sm"
            variant={width === option ? 'solid' : 'outline'}
            data-gallery-ledger-width={option}
            onClick={() => setWidth(option)}
          >
            {option}
          </Button>
        ))}
      </Flex>
      <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
        <Slot label="Live example" width={width}>
          <Flex direction="column" gap="space.03" color="ink.text-primary">
            <Box
              bg="ink.background-primary"
              px="space.05"
              style={{ width }}
              data-gallery-ledger="live"
            >
              <ApprovalOptionsProvider>
                <ApprovalLedgerDevice stage={liveStage} />
              </ApprovalOptionsProvider>
            </Box>
            <Flex gap="space.02" flexWrap="wrap">
              {ledgerStages.map(stage => (
                <Button
                  key={stage}
                  size="sm"
                  variant={liveStage === stage ? 'solid' : 'outline'}
                  data-gallery-ledger-stage={stage}
                  onClick={() => setLiveStage(stage)}
                >
                  {stage}
                </Button>
              ))}
            </Flex>
          </Flex>
        </Slot>
        <ApprovalOptionsProvider isSolo={false}>
          {ledgerStages.map(stage => (
            <Slot key={stage} label={stage} width={width}>
              <Box
                bg="ink.background-primary"
                color="ink.text-primary"
                px="space.05"
                style={{ width }}
                data-gallery-ledger-still={stage}
              >
                <ApprovalLedgerDevice stage={stage} />
              </Box>
            </Slot>
          ))}
        </ApprovalOptionsProvider>
      </Flex>
    </Section>
  );
}

type QueueFeeOptions = ComponentProps<typeof ApprovalFeePicker>['options'];
const queueFeeOptions: QueueFeeOptions = [
  {
    id: 'slow',
    speed: 'slow',
    label: 'Slow',
    amount: { value: '0.001000', symbol: 'STX' },
    fiat: '< $0.01',
    caption: 'About 30 min',
  },
  {
    id: 'standard',
    speed: 'standard',
    label: 'Standard',
    amount: { value: '0.003000', symbol: 'STX' },
    fiat: '< $0.01',
    caption: 'About 10 min',
  },
  {
    id: 'fast',
    speed: 'fast',
    label: 'Fast',
    amount: { value: '9.000000', symbol: 'STX' },
    fiat: '$7.31',
    caption: 'About 1 min',
    disabledReason: 'Not enough STX in Account 1',
  },
];
const queueHostileFeeOptions: QueueFeeOptions = [
  {
    id: 'standard',
    speed: 'standard',
    label: `Standard\u202E ${longUnbroken}`,
    amount: { value: longUnbroken, symbol: '\u202EXTS' },
    fiat: longUnbroken,
    caption: longUnbroken,
  },
  {
    id: 'fast',
    speed: 'fast',
    label: 'Fast',
    amount: { value: '9.000000', symbol: 'STX' },
    disabledReason: longUnbroken,
  },
];
const queueOrigins = [
  'https://app.bitflow.finance',
  'https://app.bitflow.finance',
  'https://gamma.io',
];

function readQueueSiteChange(index: number) {
  const current = queueOrigins[index - 1];
  const earlier = queueOrigins.slice(0, index - 1);
  if (index < 2 || current === undefined || earlier.includes(current)) return undefined;
  return { earlierCount: earlier.length, earlierOrigin: earlier[0] };
}

function ApprovalQueueGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [height, setHeight] = useState(shellHeights[0]);
  const [index, setIndex] = useState(1);
  const [fee, setFee] = useState('standard');
  const [draftFee, setDraftFee] = useState('standard');
  const [isFeeOpen, setIsFeeOpen] = useState(false);
  const [isHostile, setIsHostile] = useState(false);
  const [applyCount, setApplyCount] = useState(0);
  const [confirmCount, setConfirmCount] = useState(0);
  const [cancelCount, setCancelCount] = useState(0);
  const [rejectAllCount, setRejectAllCount] = useState(0);
  const feeTriggerRef = useRef<HTMLButtonElement>(null);
  const options = isHostile ? queueHostileFeeOptions : queueFeeOptions;
  const shownFee = queueFeeOptions.find(option => option.id === fee) ?? queueFeeOptions[1];
  const origin = queueOrigins[index - 1] ?? '';
  const requestKey = `queue:${index}:${fee}`;

  return (
    <Section
      title="Approval fee picker and queue"
      note="A shell with a queue bar above its header and a fee picker tray. Moving through the queue and applying a fee both change the footer's requestKey. The Fast option is unavailable. Beside it: queue bars at the ends, with a new site, with unreadable sites and with a bad position."
    >
      <Flex
        gap="space.02"
        flexWrap="wrap"
        alignItems="center"
        mb="space.03"
        color="ink.text-primary"
      >
        {shellWidths.map(option => (
          <Button
            key={option}
            size="sm"
            variant={width === option ? 'solid' : 'outline'}
            data-gallery-queue-width={option}
            onClick={() => setWidth(option)}
          >
            {option}
          </Button>
        ))}
        {shellHeights.map(option => (
          <Button
            key={option}
            size="sm"
            variant={height === option ? 'solid' : 'outline'}
            data-gallery-queue-height={option}
            onClick={() => setHeight(option)}
          >
            {option}
          </Button>
        ))}
        <Button
          size="sm"
          variant={isHostile ? 'solid' : 'outline'}
          data-gallery-queue-hostile
          onClick={() => setIsHostile(current => !current)}
        >
          Hostile fee options
        </Button>
      </Flex>
      <styled.p
        textStyle="caption.01"
        color="ink.text-primary"
        mb="space.05"
        data-gallery-queue-log
      >
        requestKey {requestKey} · draft {draftFee} · applied {applyCount} · confirmed {confirmCount}{' '}
        · cancelled {cancelCount} · rejected all {rejectAllCount}
      </styled.p>
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Queue and fee picker">
            <Box style={{ width, height }} data-gallery-queue="shell">
              <ApprovalShell
                title={`Send 500\u00A0STX`}
                overlay={
                  isFeeOpen && (
                    <ApprovalFeePicker
                      options={options}
                      value={draftFee}
                      returnFocusRef={feeTriggerRef}
                      onValueChange={setDraftFee}
                      onApply={id => {
                        setFee(id);
                        setApplyCount(count => count + 1);
                        setIsFeeOpen(false);
                      }}
                      onDismiss={() => setIsFeeOpen(false)}
                    />
                  )
                }
                header={
                  <>
                    <ApprovalQueueBar
                      index={index}
                      total={queueOrigins.length}
                      origin={origin}
                      siteChange={readQueueSiteChange(index)}
                      onPrevious={() => setIndex(current => Math.max(1, current - 1))}
                      onNext={() => setIndex(current => Math.min(queueOrigins.length, current + 1))}
                      onRejectAll={() => setRejectAllCount(count => count + 1)}
                    />
                    <ApprovalHeader
                      requester={{ origin, connection: 'connected' }}
                      account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                      network={shellMainnet}
                    />
                  </>
                }
                footer={
                  <ApprovalFooter
                    requestKey={requestKey}
                    primaryLabel="Approve"
                    total={footerTotal}
                    onPrimaryClick={() => setConfirmCount(count => count + 1)}
                    onSecondaryClick={() => setCancelCount(count => count + 1)}
                  />
                }
              >
                <ApprovalSection label="Network">
                  <ApprovalFeeRow
                    amount={
                      <ApprovalExactAmount
                        value={shownFee?.amount.value ?? ''}
                        symbol={shownFee?.amount.symbol ?? ''}
                      />
                    }
                    fiat={shownFee?.fiat}
                    speed={shownFee?.speed}
                    caption={shownFee?.label}
                    editTriggerRef={feeTriggerRef}
                    onEdit={() => {
                      setDraftFee(fee);
                      setIsFeeOpen(true);
                    }}
                  />
                </ApprovalSection>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Queue bars: ends, new site, unreadable sites, bad position" width={width}>
            <Flex direction="column" gap="space.03" data-gallery-queue="bars">
              <ApprovalQueueBar
                index={1}
                total={1}
                origin={queueOrigins[0] ?? ''}
                onPrevious={() => undefined}
                onNext={() => undefined}
              />
              <ApprovalQueueBar
                index={12}
                total={12}
                origin="https://gamma.io"
                siteChange={{ earlierCount: 11 }}
                onPrevious={() => undefined}
                onNext={() => undefined}
                onRejectAll={() => undefined}
              />
              <ApprovalQueueBar
                index={2}
                total={3}
                origin={hostileOrigin}
                siteChange={{ earlierCount: 1, earlierOrigin: `https://${longUnbroken}.example` }}
                onPrevious={() => undefined}
                onNext={() => undefined}
                onRejectAll={() => undefined}
              />
              <ApprovalQueueBar
                index={4}
                total={3}
                origin={queueOrigins[0] ?? ''}
                onPrevious={() => undefined}
                onNext={() => undefined}
              />
            </Flex>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}

const sectionHostileTitle = `Details\u202E tnuoccA ${longUnbroken}`;

function ApprovalSectionGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [height, setHeight] = useState(shellHeights[0]);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isHostileOpen, setIsHostileOpen] = useState(true);
  const [isProtectedOn, setIsProtectedOn] = useState(false);
  const [editCount, setEditCount] = useState(0);

  return (
    <Section
      title="Approval section"
      note="One full screen built from sections: movements with a limit and a recipient, controls, a panel, signers and one collapsible section. Beside it: a swap, a weak limit, a hidden heading, a level 3 heading and hostile titles."
    >
      <Flex
        gap="space.02"
        flexWrap="wrap"
        alignItems="center"
        mb="space.05"
        color="ink.text-primary"
      >
        {shellWidths.map(option => (
          <Button
            key={option}
            size="sm"
            variant={width === option ? 'solid' : 'outline'}
            data-gallery-section-width={option}
            onClick={() => setWidth(option)}
          >
            {option}
          </Button>
        ))}
        {shellHeights.map(option => (
          <Button
            key={option}
            size="sm"
            variant={height === option ? 'solid' : 'outline'}
            data-gallery-section-height={option}
            onClick={() => setHeight(option)}
          >
            {option}
          </Button>
        ))}
        <styled.span textStyle="caption.01" data-gallery-section-log>
          fee edits {editCount}
        </styled.span>
      </Flex>
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Full screen">
            <Box style={{ width, height }} data-gallery-section="shell">
              <ApprovalShell
                title={`Send 500\u00a0STX`}
                header={
                  <ApprovalHeader
                    requester={shellSite}
                    account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="section-gallery"
                    primaryLabel="Approve"
                    total={footerTotal}
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <ApprovalSection label="What moves">
                  <ApprovalAssetRow
                    icon={<StxAvatarIcon size="md" />}
                    label="You send"
                    direction="out"
                    qualifier="Exactly"
                    amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
                    fiat="$406.20"
                    updated="Was 480 STX a moment ago"
                  />
                  <ApprovalGuarantee kind="strict">
                    Nothing else can leave your account.
                  </ApprovalGuarantee>
                  <ApprovalRecipientRow
                    address={galleryAddress}
                    name={{ value: 'Savings', kind: 'yours', source: 'One of your accounts' }}
                  />
                </ApprovalSection>
                <ApprovalSection label="Network">
                  <ApprovalFeeRow
                    amount={<ApprovalExactAmount value="0.002100" symbol="STX" />}
                    fiat="< $0.01"
                    speed="standard"
                    caption="Standard"
                    onEdit={() => setEditCount(count => count + 1)}
                  />
                  <ApprovalSwitchRow
                    title="Let this send use protected coins"
                    caption="Only if they hold nothing you want to keep"
                    isChecked={isProtectedOn}
                    onCheckedChange={setIsProtectedOn}
                  />
                  <ApprovalNote>Fees go to the network, not to Leather.</ApprovalNote>
                </ApprovalSection>
                <ApprovalSection label="Message">
                  <ApprovalPanel>{trayMessage}</ApprovalPanel>
                </ApprovalSection>
                <ApprovalSection
                  label="Signers"
                  trailing={<styled.span textStyle="label.03">3 of 5 must sign</styled.span>}
                >
                  <ApprovalSigners
                    required={3}
                    signers={gallerySigners}
                    caption="Any 3 of 5 signatures make it ready to broadcast."
                  />
                </ApprovalSection>
                <ApprovalSection
                  label="Details"
                  summary="Nonce 42 · Mainnet"
                  isOpen={isDetailsOpen}
                  onToggle={() => setIsDetailsOpen(isOpen => !isOpen)}
                >
                  <ApprovalDetailGroups>
                    <ApprovalDetailGroup label="Call">
                      <ApprovalContractRow label="Contract" contractId={galleryContractId} />
                      <ApprovalRow
                        label="Function"
                        value={<ApprovalIdentifier>stake</ApprovalIdentifier>}
                      />
                    </ApprovalDetailGroup>
                    <ApprovalDetailGroup label="Transaction">
                      <ApprovalRow label="Nonce" value="42" />
                      <ApprovalRow label="Network" value="Mainnet" />
                    </ApprovalDetailGroup>
                  </ApprovalDetailGroups>
                </ApprovalSection>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Swap, limits, headings, hostile titles" width={width}>
            <Box bg="ink.background-primary" color="ink.text-primary" data-gallery-section="states">
              <ApprovalSection label="What moves" isSwap>
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  qualifier="Exactly"
                  amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
                  fiat="$406.20"
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You receive"
                  direction="in"
                  qualifier="At least, set by the app"
                  amount={<ApprovalExactAmount value="1,187.420000" symbol="STX" />}
                  fiat="$964.66"
                />
                <ApprovalGuarantee kind="strict">
                  Nothing else can leave your account.
                </ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection label="Two sends">
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  amount={<ApprovalExactAmount value="12.000000" symbol="STX" />}
                />
                <ApprovalGuarantee kind="strict">
                  Nothing else can leave your account.
                </ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection label="Stays the same" isHeadingHidden>
                <ApprovalGuarantee kind="unrestricted">
                  The contract can move any of your tokens.
                </ApprovalGuarantee>
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="Stake"
                  direction="neutral"
                  amount={<ApprovalExactAmount value="1,200.000000" symbol="STX" />}
                />
                <ApprovalGuarantee kind="staking" isStandalone>
                  Your STX stay in your account while locked.
                </ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection
                label="Request"
                headingLevel={3}
                trailing={<ApprovalCopyAction value={galleryTxId} caption="64 bytes" />}
              >
                <ApprovalRow label="Nonce" value="42" />
                <ApprovalContractRow label="Contract" contractId={hostileContractId} />
                <ApprovalRow
                  label="Policy"
                  value="2 of 3"
                  action={<ApprovalRowAction label="View" />}
                  onAction={() => undefined}
                />
              </ApprovalSection>
              <ApprovalSection
                label={sectionHostileTitle}
                trailing={<styled.span textStyle="label.03">{longUnbroken}</styled.span>}
              >
                <ApprovalRow label="Memo" value={longUnbroken} />
              </ApprovalSection>
              <ApprovalSection
                label={sectionHostileTitle}
                summary={longUnbroken}
                isOpen={isHostileOpen}
                onToggle={() => setIsHostileOpen(isOpen => !isOpen)}
              >
                <ApprovalRow label="Memo" value={longUnbroken} />
                <ApprovalGuarantee kind="final">Outputs cannot change.</ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection label="Empty">{null}</ApprovalSection>
            </Box>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}

function ApprovalTrayGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [height, setHeight] = useState(shellHeights[0]);
  const [accountSet, setAccountSet] = useState<TrayAccountSet>('few');
  const [footerMode, setFooterMode] = useState<TrayFooterMode>('tap');
  const [accountId, setAccountId] = useState(trayFirstIds.few);
  const [draftAccountId, setDraftAccountId] = useState(trayFirstIds.few);
  const [fee, setFee] = useState('standard');
  const [draftFee, setDraftFee] = useState('standard');
  const [open, setOpen] = useState<TrayOpen>('none');
  const [acknowledged, setAcknowledged] = useState<FooterAcknowledged>();
  const [confirmCount, setConfirmCount] = useState(0);
  const [cancelCount, setCancelCount] = useState(0);
  const [applyCount, setApplyCount] = useState(0);
  const [dismissCount, setDismissCount] = useState(0);
  const [escapeCount, setEscapeCount] = useState(0);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const feeTriggerRef = useRef<HTMLButtonElement>(null);
  const wallets = trayWalletSets[accountSet];
  const applied = findTrayOption(wallets, accountId);
  const shownFee = trayFees.find(option => option.value === fee) ?? trayFees[1];
  const requestKey = `tray:${accountId}:${fee}`;

  useEffect(() => {
    function countEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) setEscapeCount(count => count + 1);
    }
    document.addEventListener('keydown', countEscape);
    return () => document.removeEventListener('keydown', countEscape);
  }, []);

  function openAccounts() {
    setDraftAccountId(accountId);
    setOpen('account');
  }
  function openFees() {
    setDraftFee(fee);
    setOpen('fee');
  }
  function dismiss() {
    setDismissCount(count => count + 1);
    setOpen('none');
  }
  function readConfirmation(): ComponentProps<typeof ApprovalFooter>['confirmation'] {
    if (footerMode === 'hold') return { mode: 'hold', holdLabel: 'Hold to approve' };
    if (footerMode === 'acknowledge') {
      return {
        mode: 'acknowledge',
        statement: trayStatement,
        acknowledged,
        onAcknowledgedChange: setAcknowledged,
      };
    }
    return undefined;
  }
  function readOverlay() {
    if (open === 'account') {
      return (
        <ApprovalAccountPickerSheet
          wallets={wallets}
          value={draftAccountId}
          currentId={accountId}
          returnFocusRef={accountTriggerRef}
          onValueChange={setDraftAccountId}
          onApply={id => {
            setApplyCount(count => count + 1);
            setAccountId(id);
            setOpen('none');
          }}
          onDismiss={dismiss}
        />
      );
    }
    if (open === 'fee') {
      return (
        <ApprovalTray
          title="Network fee"
          returnFocusRef={feeTriggerRef}
          action={{
            label: 'Apply fee',
            onClick() {
              setApplyCount(count => count + 1);
              setFee(draftFee);
              setOpen('none');
            },
          }}
          onDismiss={dismiss}
        >
          <Box px="space.05" pb="space.01">
            <ApprovalChoiceList label="Fee speed" value={draftFee} onValueChange={setDraftFee}>
              {trayFees.map(option => (
                <ApprovalChoice
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  amount={{ value: option.amount, symbol: 'STX' }}
                  amountCaption="< $0.01"
                />
              ))}
            </ApprovalChoiceList>
          </Box>
        </ApprovalTray>
      );
    }
    return undefined;
  }

  return (
    <Section
      title="Approval tray and account picker"
      note="A complete shell with two trays: the account picker sheet and a fee tray. Applying either changes the footer's requestKey. While a tray is open the shell is inert and the primary cannot fire. Panels plain and labelled."
    >
      <Flex
        gap="space.02"
        flexWrap="wrap"
        alignItems="center"
        mb="space.03"
        color="ink.text-primary"
      >
        {shellWidths.map(option => (
          <Button
            key={option}
            size="sm"
            variant={width === option ? 'solid' : 'outline'}
            data-gallery-tray-width={option}
            onClick={() => setWidth(option)}
          >
            {option}
          </Button>
        ))}
        {shellHeights.map(option => (
          <Button
            key={option}
            size="sm"
            variant={height === option ? 'solid' : 'outline'}
            data-gallery-tray-height={option}
            onClick={() => setHeight(option)}
          >
            {option}
          </Button>
        ))}
        {trayAccountSets.map(option => (
          <Button
            key={option}
            size="sm"
            variant={accountSet === option ? 'solid' : 'outline'}
            data-gallery-tray-accounts={option}
            onClick={() => {
              setAccountSet(option);
              setAccountId(trayFirstIds[option]);
            }}
          >
            Accounts: {option}
          </Button>
        ))}
        {trayFooterModes.map(option => (
          <Button
            key={option}
            size="sm"
            variant={footerMode === option ? 'solid' : 'outline'}
            data-gallery-tray-footer={option}
            onClick={() => setFooterMode(option)}
          >
            Footer: {option}
          </Button>
        ))}
        <Button
          size="sm"
          variant="outline"
          data-gallery-tray-delayed
          onClick={() => window.setTimeout(openAccounts, trayOpenDelayMs)}
        >
          Open accounts in 1s
        </Button>
      </Flex>
      <styled.p textStyle="caption.01" color="ink.text-primary" mb="space.05" data-gallery-tray-log>
        requestKey {requestKey} · confirmed {confirmCount} · cancelled {cancelCount} · applied{' '}
        {applyCount} · dismissed {dismissCount} · unhandled Escape {escapeCount}
      </styled.p>
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Shell with trays">
            <Box style={{ width, height }} data-gallery-tray="shell">
              <ApprovalShell
                title={`Send 2,400\u00a0STX`}
                overlay={readOverlay()}
                header={
                  <ApprovalHeader
                    requester={shellSite}
                    account={applied?.account}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey={requestKey}
                    primaryLabel="Approve"
                    total={footerTotal}
                    confirmation={readConfirmation()}
                    onPrimaryClick={() => setConfirmCount(count => count + 1)}
                    onSecondaryClick={() => setCancelCount(count => count + 1)}
                  />
                }
              >
                <Flex direction="column" gap="space.03" px="space.05">
                  <ApprovalAccountPicker
                    account={applied?.account ?? { ...softwareAccount, name: '', address: '' }}
                    bitcoinAddress={applied?.bitcoinAddress}
                    isOpen={open === 'account'}
                    triggerRef={accountTriggerRef}
                    onChange={openAccounts}
                  />
                  <ApprovalFeeRow
                    amount={<ApprovalExactAmount value={shownFee.amount} symbol="STX" />}
                    fiat="< $0.01"
                    speed="standard"
                    caption={shownFee.label}
                    editTriggerRef={feeTriggerRef}
                    onEdit={openFees}
                  />
                  <ApprovalPanel label="Message">{trayMessage}</ApprovalPanel>
                </Flex>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Panels: plain, labelled, mono, blank, hostile" width={width}>
            <Flex direction="column" gap="space.03" data-gallery-tray="panels">
              <ApprovalPanel>Sign in to Bitflow.</ApprovalPanel>
              <ApprovalPanel label="Message">Sign in to Bitflow.</ApprovalPanel>
              <ApprovalPanel label="Message" maxHeight="132px">
                {trayMessage}
              </ApprovalPanel>
              <ApprovalPanel isMono maxHeight="68px">
                {galleryFingerprint.repeat(6)}
              </ApprovalPanel>
              <ApprovalPanel label="Blank">{' \u200B'}</ApprovalPanel>
              <ApprovalPanel label={`Message \u202E${longUnbroken}`}>
                {`Pay Bob\u202E 000,1\n${longUnbroken}\n    indented    spaces\n\ttab`}
              </ApprovalPanel>
            </Flex>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}

export function ComponentGalleryPage() {
  const [isContainedSheetShowing, setIsContainedSheetShowing] = useState(false);
  const [rowActionCount, setRowActionCount] = useState(0);
  const [choiceValue, setChoiceValue] = useState('standard');
  const [hostileChoiceValue, setHostileChoiceValue] = useState('long');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isProtectedOn, setIsProtectedOn] = useState(false);
  const [isAppSwitchOn, setIsAppSwitchOn] = useState(true);
  const [isTestnetOn, setIsTestnetOn] = useState(false);
  const [isHostileSwitchOn, setIsHostileSwitchOn] = useState(false);
  const [isAfterLongOn, setIsAfterLongOn] = useState(false);
  const [hasLongFingerprint, setHasLongFingerprint] = useState(false);
  const [footerStage, setFooterStage] = useState<FooterStage>('ready');
  const [footerAcknowledged, setFooterAcknowledged] = useState<FooterAcknowledged>();
  const [staticAcknowledged, setStaticAcknowledged] = useState<FooterAcknowledged>();
  const [hostileAcknowledged, setHostileAcknowledged] = useState<FooterAcknowledged>();
  const [footerEntry, setFooterEntry] = useState<FooterEntry>();
  const [hostileEntry, setHostileEntry] = useState<FooterEntry>();
  const [footerConfirmCount, setFooterConfirmCount] = useState(0);
  const [footerCancelCount, setFooterCancelCount] = useState(0);
  const [shellWidth, setShellWidth] = useState(shellWidths[0]);
  const [shellHeight, setShellHeight] = useState(shellHeights[0]);
  const [isShellLaunching, setIsShellLaunching] = useState(false);
  const [shellAcknowledged, setShellAcknowledged] = useState<FooterAcknowledged>();
  const [isShellSwitchOn, setIsShellSwitchOn] = useState(false);
  const [shellChoice, setShellChoice] = useState('standard');
  const shellFrame = { width: shellWidth, height: shellHeight };
  function confirmFooter() {
    setFooterConfirmCount(count => count + 1);
  }
  function cancelFooter() {
    setFooterCancelCount(count => count + 1);
  }

  return (
    <Box p="space.07" maxWidth="1100px">
      <styled.h1 textStyle="heading.04" mb="space.02">
        Multisig component gallery
      </styled.h1>
      <styled.p textStyle="caption.01" color="ink.text-subdued" mb="space.09">
        Every surface + permutation stacked with mock data. Living playground area.
      </styled.p>

      <Section
        title="Balance heroes"
        note="Account, vault and tx-detail share the bold MultisigHero (variant=balance). Tx-detail adds a proposer byline below the title."
      >
        <Flex direction="column" gap="space.05" maxWidth="640px">
          <Slot label="Account hero — balance variant" width="100%">
            <MultisigHero
              variant="balance"
              themeId={orangeTheme}
              primary={<styled.span>1,250.00 STX</styled.span>}
              secondary={<styled.span>$2,318.40</styled.span>}
            />
          </Slot>
          <Slot label="Vault hero — balance variant (shows a value here)" width="100%">
            <MultisigHero
              variant="balance"
              themeId={blueTheme}
              primary={<styled.span>0.0452 BTC</styled.span>}
              secondary={<styled.span>$3,140.00</styled.span>}
            />
          </Slot>
          <Slot label="Tx-detail hero — balance variant" width="100%">
            <MultisigHero
              variant="balance"
              themeId={orangeTheme}
              primary={<styled.span>Send STX</styled.span>}
            >
              <styled.div mt="space.02" textStyle="label.02">
                <Flex alignItems="center" gap="space.02">
                  <styled.span>Proposed 2h ago by</styled.span>
                  <AvatarCircle name="Amber" size="sm" />
                  <styled.span>Amber</styled.span>
                </Flex>
              </styled.div>
            </MultisigHero>
          </Slot>
        </Flex>
      </Section>

      <Section title="Detail cards" note="The two sidebar cards, side by side.">
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="AccountDetailsCard">
            <AccountDetailsCard
              vault={vault}
              account={account}
              currentUserAddress={ME}
              onAddToWallet={() => undefined}
            />
          </Slot>
          <Slot label="VaultStatusCard">
            <VaultStatusCard
              vault={vault}
              canCancel={false}
              isCancelling={false}
              pendingCount={0}
              onShareInvite={() => undefined}
              onCancelVault={() => undefined}
            />
          </Slot>
        </Flex>
      </Section>

      <Section
        title="Activity feed"
        note="VaultActivityList: two-line rows in a flat tiered feed (Needs signatures / In progress / History). Transaction detail leads the row; the vault account name + signature progress sit beneath. Review CTA + attention wash on actionable rows; crypto value leading (precision policy), fiat beneath. Tier labels are dropped when only one tier has items."
      >
        <Flex gap="space.08" flexWrap="wrap" alignItems="flex-start">
          <Slot label="dashboard context (vault names)" width="480px">
            <VaultActivityList
              items={mockActivityItems}
              scale="compact"
              vaultNamesById={mockVaultNames}
              accountNamesById={mockAccountNames}
              accountThresholdsById={mockAccountThresholds}
              onSelect={() => undefined}
            />
          </Slot>
          <Slot label="account context (no location)" width="480px">
            <VaultActivityList
              items={mockActivityItems}
              scale="compact"
              onSelect={() => undefined}
            />
          </Slot>
          <Slot label="single tier (history only) — no labels" width="480px">
            <VaultActivityList
              items={mockActivityItems.filter(item => item.view.status === 'success')}
              scale="compact"
              vaultNamesById={mockVaultNames}
              accountNamesById={mockAccountNames}
              accountThresholdsById={mockAccountThresholds}
              onSelect={() => undefined}
            />
          </Slot>
        </Flex>
      </Section>

      <Section
        title="ListItemBox primitive"
        note="The shared row: density (default / compact) × highlight (plain / attention), with leading + trailing."
      >
        <Flex gap="space.08" flexWrap="wrap" alignItems="flex-start">
          <Slot label="density=default">
            <ListContainer>
              <ListItemBox
                leading={<ChainAvatar chain="stx" size="lg" />}
                title={<styled.span textStyle="label.02">Plain row</styled.span>}
                caption="Supporting caption"
                trailing={<styled.span textStyle="label.02">12.50</styled.span>}
                onClick={() => undefined}
              />
              <ListItemBox
                leading={<ChainAvatar chain="btc" size="lg" />}
                title={<styled.span textStyle="label.02">Attention row</styled.span>}
                caption="Needs action"
                highlight="attention"
                onClick={() => undefined}
              />
            </ListContainer>
          </Slot>
          <Slot label="density=compact">
            <ListContainer>
              <ListItemBox
                density="compact"
                leading={<ChainAvatar chain="stx" size="md" />}
                title={<styled.span textStyle="label.03">Plain row</styled.span>}
                caption="Supporting caption"
                trailing={<styled.span textStyle="label.03">12.50</styled.span>}
                onClick={() => undefined}
              />
              <ListItemBox
                density="compact"
                leading={<ChainAvatar chain="btc" size="md" />}
                title={<styled.span textStyle="label.03">Attention row</styled.span>}
                caption="Needs action"
                highlight="attention"
                onClick={() => undefined}
              />
            </ListContainer>
          </Slot>
        </Flex>
      </Section>

      <Section title="Badges" note="All status variants.">
        <Flex gap="space.03" flexWrap="wrap" alignItems="center">
          {badgeVariants.map(v => (
            <Badge key={v} variant={v} label={v} />
          ))}
        </Flex>
      </Section>

      <Section
        title="Approval building blocks"
        note="@leather.io/ui Badge, FeeSpeedIcon, AddressDisplayer and ItemLayout."
      >
        <Flex direction="column" gap="space.06">
          <Slot label="Badge — sm / md, without and with icon" width="100%">
            <Flex gap="space.03" flexWrap="wrap" alignItems="center">
              {uiBadgeSizes.map(size => (
                <Flex key={size} gap="space.03" alignItems="center">
                  <UiBadge size={size} label={size} />
                  <UiBadge size={size} label={size} icon={<LockIcon variant="small" />} />
                </Flex>
              ))}
            </Flex>
          </Slot>
          <Slot label="FeeSpeedIcon — slow / standard / fast / custom" width="100%">
            <Flex gap="space.04" alignItems="center">
              {feeSpeeds.map(speed => (
                <FeeSpeedIcon key={speed} speed={speed} />
              ))}
            </Flex>
          </Slot>
          <Slot label="AddressDisplayer — default / textStyle=label.03">
            <Flex direction="column" gap="space.03">
              <AddressDisplayer address={galleryAddress} />
              <AddressDisplayer address={galleryAddress} textStyle="label.03" />
            </Flex>
          </Slot>
          <Flex direction="column" gap="space.05">
            <Slot label="ItemLayout — no wrap" width="240px">
              <Box
                overflow="hidden"
                p="space.03"
                borderWidth="1px"
                borderStyle="solid"
                borderColor="ink.border-default"
                borderRadius="sm"
                color="ink.text-primary"
              >
                <ItemLayout
                  columnGap="space.02"
                  titleLeft="Recipient address"
                  captionLeft="Stacks mainnet"
                  titleRight="1,250.000000 STX"
                  captionRight="≈ $2,318.40 USD"
                />
              </Box>
            </Slot>
            <Slot label="ItemLayout — wrap" width="240px">
              <Box
                overflow="hidden"
                p="space.03"
                borderWidth="1px"
                borderStyle="solid"
                borderColor="ink.border-default"
                borderRadius="sm"
                color="ink.text-primary"
              >
                <ItemLayout
                  wrap
                  columnGap="space.02"
                  gap="space.02"
                  titleLeft="Recipient address"
                  captionLeft="Stacks mainnet"
                  titleRight="1,250.000000 STX"
                  captionRight="≈ $2,318.40 USD"
                />
              </Box>
            </Slot>
          </Flex>
          <Slot label="Sheet — variant=contained-drawer" width="360px">
            <Box
              position="relative"
              height="420px"
              overflow="hidden"
              p="space.04"
              borderWidth="1px"
              borderStyle="solid"
              borderColor="ink.border-default"
              borderRadius="sm"
              color="ink.text-primary"
            >
              <Button onClick={() => setIsContainedSheetShowing(true)}>Open sheet</Button>
              <Sheet
                variant="contained-drawer"
                isShowing={isContainedSheetShowing}
                onClose={() => setIsContainedSheetShowing(false)}
                title="Choose fee"
                containedMaxHeight="80%"
                header={<SheetHeader title="Choose fee" />}
                footer={
                  <Button fullWidth onClick={() => setIsContainedSheetShowing(false)}>
                    Confirm
                  </Button>
                }
              >
                <Box p="space.04">
                  <styled.p textStyle="body.02">
                    Stays inside its container and keeps focus until it closes.
                  </styled.p>
                </Box>
              </Sheet>
            </Box>
          </Slot>
        </Flex>
      </Section>

      <Section
        title="Avatars & pills"
        note="AvatarCircle (sizes), AvatarSq (icons/chains/badge), ChainAvatar, ChainPill."
      >
        <Flex direction="column" gap="space.06">
          <Slot label="AvatarCircle — xs / sm / md / lg / xl" width="100%">
            <Flex gap="space.04" alignItems="center">
              {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map(s => (
                <AvatarCircle key={s} name="Amber" size={s} />
              ))}
            </Flex>
          </Slot>
          <Slot label="AvatarSq — chains / icons / chain badge" width="100%">
            <Flex gap="space.04" alignItems="center">
              <AvatarSq chain="stx" icon="vault" themeId={orangeTheme} size="lg" />
              <AvatarSq chain="btc" icon="vault" themeId={blueTheme} size="lg" />
              <AvatarSq
                chain="stx"
                icon="piggybank"
                themeId={orangeTheme}
                size="md"
                withChainBadge
              />
              <AvatarSq chain="btc" icon="piggybank" themeId={blueTheme} size="sm" />
            </Flex>
          </Slot>
          <Slot label="ChainAvatar — sizes / chains" width="100%">
            <Flex gap="space.04" alignItems="center">
              <ChainAvatar chain="stx" size="sm" />
              <ChainAvatar chain="stx" size="md" />
              <ChainAvatar chain="btc" size="lg" />
            </Flex>
          </Slot>
          <Slot label="ChainPill" width="100%">
            <Flex gap="space.04" alignItems="center">
              <ChainPill chain="stx" />
              <ChainPill chain="btc" />
              <ChainPill chain="btc" logo />
            </Flex>
          </Slot>
        </Flex>
      </Section>

      <Section
        title="CopyAddress"
        note="One muted style for truncated + full; grouped is the multi-line block with the icon trailing the address. Wide fills the available width and middle-truncates only when the container is too tight — never wrapping."
      >
        <Flex direction="column" gap="space.03" maxWidth="520px" alignItems="flex-start">
          <CopyAddress addr={ME} />
          <CopyAddress addr={ME} full />
          <CopyAddress addr={ME} grouped />
        </Flex>
        <Flex direction="column" gap="space.02" mt="space.05" alignItems="flex-start">
          <Flex
            width="440px"
            borderRadius="sm"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="ink.border-transparent"
          >
            <CopyAddress addr={ME} wide />
          </Flex>
          <Flex
            width="300px"
            borderRadius="sm"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="ink.border-transparent"
          >
            <CopyAddress addr={ME} wide />
          </Flex>
          <Flex
            width="200px"
            borderRadius="sm"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="ink.border-transparent"
          >
            <CopyAddress addr={ME} wide />
          </Flex>
          <styled.span textStyle="caption.01" color="ink.text-subdued">
            wide — one address in 440 / 300 / 200px containers
          </styled.span>
        </Flex>
      </Section>

      <Section title="Form fields & states" note="TextField, CreateVaultTile, error state.">
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="TextField">
            <Flex direction="column" gap="space.04">
              <TextField label="Vault name" value="Team Treasury" onChange={() => undefined} />
              <TextField
                label="Address"
                value="SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKQVX8X0G"
                mono
                onChange={() => undefined}
              />
              <TextField
                label="Invalid"
                value="not-an-address"
                invalid
                help="Enter a valid address"
                onChange={() => undefined}
              />
            </Flex>
          </Slot>
          <Slot label="CreateVaultTile">
            <CreateVaultTile onClick={() => undefined} />
          </Slot>
          <Slot label="MultisigErrorState">
            <MultisigErrorState body="No vault found. It may not exist, or you may not be a member." />
          </Slot>
        </Flex>
      </Section>

      <Section
        title="Approval notices"
        note="Notes, callouts, cautions, checks, permissions and guarantees from @leather.io/ui."
      >
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
          <Slot label="ApprovalCaution — caution, no details">
            <ApprovalCaution title="Unrestricted">
              This contract can move any asset.
            </ApprovalCaution>
          </Slot>
          <Slot label="ApprovalCaution — caution, details behind a footnote">
            <ApprovalCaution title="Unrestricted" details={cautionDetails} source="Leather">
              This contract can move any asset.
            </ApprovalCaution>
          </Slot>
          <Slot label="ApprovalCaution — blocking, no details">
            <ApprovalCaution title="Can't read this request" tone="blocking">
              Leather can't show what you would sign.
            </ApprovalCaution>
          </Slot>
          <Slot label="ApprovalCaution — blocking, details inline">
            <ApprovalCaution
              title="Can't read this request"
              tone="blocking"
              details={cautionDetails}
            >
              Leather can't show what you would sign.
            </ApprovalCaution>
          </Slot>
          <Slot label="ApprovalCallout — default, with an inline action">
            <ApprovalCallout title="Fee updated">
              The network fee changed while you were reviewing.
              <ApprovalInlineAction label="See the new fee" onSelect={() => undefined} />
            </ApprovalCallout>
          </Slot>
          <Slot label="ApprovalNote — info and shield">
            <ApprovalNote>
              Signing proves you own this account.{' '}
              <ApprovalInlineAction label="Learn more" isInline onSelect={() => undefined} />
            </ApprovalNote>
            <ApprovalNote icon="shield">This message can't move your funds.</ApprovalNote>
          </Slot>
          <Slot label="ApprovalGuarantee — six kinds; unrestricted and open are cautions">
            <Flex direction="column" gap="space.03">
              {guaranteeKinds.map(kind => (
                <ApprovalGuarantee key={kind} kind={kind}>
                  {guaranteeBodies[kind]}
                </ApprovalGuarantee>
              ))}
            </Flex>
          </Slot>
          <Slot label="ApprovalCheck — with and without caption; ApprovalPermission — can and cannot">
            <ApprovalCheck title="Simulation passed" caption="Checked a moment ago" />
            <ApprovalCheck title="Simulation passed" />
            <ApprovalPermission>See your addresses and balances</ApprovalPermission>
            <ApprovalPermission kind="cannot">
              It can't move funds or sign anything without asking you first
            </ApprovalPermission>
          </Slot>
          <Slot label="ApprovalSourceCheck — four statuses">
            {sourceStatuses.map(status => (
              <ApprovalSourceCheck
                key={status}
                status={status}
                title={`Source is ${status}`}
                caption="From the site's published contract"
              />
            ))}
          </Slot>
        </Flex>
      </Section>

      <Section
        title="Approval identity"
        note="Account, recipient and site avatars, origin names and status labels from @leather.io/ui."
      >
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
          <Slot label="ApprovalAccountAvatar — md and lg: software, Ledger, vault, with tile">
            <Flex direction="column" gap="space.03">
              {galleryAccounts.map(({ label, account }) => (
                <Flex key={label} gap="space.03" alignItems="center">
                  <ApprovalAccountAvatar account={account} />
                  <ApprovalAccountAvatar account={account} size="lg" />
                </Flex>
              ))}
              <Flex gap="space.03" alignItems="center" p="space.03" bg="ink.background-secondary">
                <ApprovalAccountAvatar account={softwareAccount} hasTile />
                <ApprovalAccountAvatar account={softwareAccount} size="lg" hasTile />
              </Flex>
            </Flex>
          </Slot>
          <Slot label="ApprovalAccountAvatar — the twenty icons">
            <Flex gap="space.02" flexWrap="wrap">
              {accountIconNames.map(icon => (
                <ApprovalAccountAvatar
                  key={icon}
                  account={{ ...softwareAccount, icon }}
                  size="lg"
                />
              ))}
            </Flex>
          </Slot>
          <Slot label="ApprovalRecipientAvatar — sm and md">
            <Flex gap="space.03" alignItems="center">
              <ApprovalRecipientAvatar size="sm" />
              <ApprovalRecipientAvatar />
            </Flex>
          </Slot>
          <Slot label="ApprovalRequesterIcon — Leather, https site, not https, unknown">
            <Flex gap="space.03" alignItems="center">
              {requesterOrigins.map(origin => (
                <ApprovalRequesterIcon key={origin} origin={origin} />
              ))}
            </Flex>
          </Slot>
          {originSlotWidths.map(width => (
            <Slot
              key={width}
              label={`ApprovalOriginName at ${width} — short, port, IDN, long, look-alike, not https, user info, unknown`}
            >
              <Flex direction="column" gap="space.02" style={{ width }}>
                {galleryOrigins.map(origin => (
                  <ApprovalOriginName key={origin} origin={origin} />
                ))}
              </Flex>
            </Slot>
          ))}
          <Slot label="ApprovalStatusLabel — five tones">
            <Flex gap="space.04" flexWrap="wrap">
              {statusTones.map(tone => (
                <ApprovalStatusLabel key={tone} tone={tone}>
                  {tone}
                </ApprovalStatusLabel>
              ))}
            </Flex>
          </Slot>
        </Flex>
      </Section>

      <Section
        title="Approval rows"
        note="Plain rows, contract and argument rows, row actions, copy and exact amounts from @leather.io/ui, at four widths."
      >
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Rows at ${width}`}>
              <Flex direction="column" style={{ width }} data-gallery-rows={width}>
                <ApprovalRow
                  label="Network"
                  value="Stacks mainnet"
                  caption={['Chain ID 1', 'Set by the app']}
                />
                <ApprovalRow
                  label="Amount"
                  value={<ApprovalExactAmount value="0.00100000" symbol="BTC" />}
                />
                <ApprovalRow
                  label="Paying from"
                  value="Native SegWit"
                  caption={`3 coins · pressed ${rowActionCount} times`}
                  action={<ApprovalRowAction label="Edit sources" />}
                  onAction={() => setRowActionCount(count => count + 1)}
                />
                <ApprovalRow
                  label="No handler"
                  value="Plain row"
                  action={<ApprovalRowAction label="Edit" />}
                />
                <ApprovalRow
                  label="Transaction ID"
                  value={<ApprovalIdentifier>{galleryTxId}</ApprovalIdentifier>}
                  action={<ApprovalCopyAction value={galleryTxId} label="Copy transaction ID" />}
                />
                <ApprovalCopyAction
                  value={galleryTxId}
                  caption="base64 · 1,234 bytes"
                  label="Copy raw transaction"
                />
                <ApprovalContractRow
                  label="Contract"
                  contractId={galleryContractId}
                  caption="recognised by Leather"
                />
                <ApprovalRow
                  label="Contract"
                  value={<ApprovalIdentifier principal>{galleryContractId}</ApprovalIdentifier>}
                />
                {galleryArguments.map((argument, index) => (
                  <ApprovalArgumentRow key={index} argument={argument} />
                ))}
              </Flex>
            </Slot>
          ))}
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Hostile text at ${width}`}>
              <Flex direction="column" style={{ width }} data-gallery-rows={`hostile-${width}`}>
                <ApprovalRow
                  label={longUnbroken}
                  value={longUnbroken}
                  caption={[longUnbroken, 'second line']}
                  action={<ApprovalRowAction label="Edit" />}
                  onAction={() => setRowActionCount(count => count + 1)}
                />
                <ApprovalRow
                  label="Amount"
                  value={<ApprovalExactAmount value={`1${'0'.repeat(60)}.5000`} symbol="TOKEN" />}
                />
                <ApprovalRow
                  label="Identifier"
                  value={<ApprovalIdentifier>{longUnbroken}</ApprovalIdentifier>}
                  action={<ApprovalCopyAction value={longUnbroken} />}
                />
                <ApprovalRow label="Empty" value="" />
                <ApprovalContractRow
                  label="Contract"
                  contractId={hostileContractId}
                  caption="recognised by Leather"
                />
                <ApprovalContractRow label="No name" contractId={galleryAddress} />
                {hostileArguments.map((argument, index) => (
                  <ApprovalArgumentRow key={index} argument={argument} />
                ))}
              </Flex>
            </Slot>
          ))}
        </Flex>
      </Section>

      <Section
        title="Approval asset, fee and recipient rows"
        note="Asset rows (out, in, estimated, updated), fee rows (editable, locked, footnote, default estimate, set by app) and recipient rows (name, no name, context, no address) from @leather.io/ui, at four widths."
      >
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
          <Slot label="ApprovalFeeIcon: four speeds">
            <Flex gap="space.03" alignItems="center">
              {feeSpeeds.map((speed, index) => (
                <ApprovalFeeIcon key={index} speed={speed} />
              ))}
              <ApprovalFeeIcon />
              <ApprovalFeeIcon speed="fast" size={24} />
            </Flex>
          </Slot>
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Value rows at ${width}`}>
              <Flex direction="column" style={{ width }} data-gallery-rows={`value-${width}`}>
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  qualifier="Exactly"
                  amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
                  fiat="$406.20"
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You receive"
                  qualifier="At least, set by the app"
                  amount={<ApprovalExactAmount value="1,200.000000" symbol="STX" />}
                  fiat="$974.88"
                  direction="in"
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You receive"
                  qualifier="At least, set by the app"
                  amount={<ApprovalExactAmount value="1,187.420000" symbol="STX" />}
                  fiat="$964.66"
                  direction="in"
                  estimateSource={galleryEstimateSource}
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  qualifier="Exactly"
                  amount={<ApprovalExactAmount value="510.000000" symbol="STX" />}
                  fiat="$414.32"
                  updated="Was 500.000000 STX a moment ago"
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="Stays with you"
                  direction="neutral"
                  amount={<ApprovalExactAmount value="40.000000" symbol="STX" />}
                  fiat="$32.50"
                />
                <ApprovalFeeRow
                  amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                  fiat="< $0.01"
                  speed="standard"
                  caption={`Standard · about 10 min · pressed ${rowActionCount} times`}
                  onEdit={() => setRowActionCount(count => count + 1)}
                />
                <ApprovalFeeRow
                  amount={<ApprovalExactAmount value="0.004500" symbol="STX" />}
                  fiat="< $0.01"
                  icon={<LockIcon variant="small" color="ink.text-subdued" />}
                  caption={[
                    'Locked · 19 sat/vB · part of You send',
                    'Leather signs the trade as the app built it',
                  ]}
                />
                <ApprovalFeeRow
                  amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                  fiat="< $0.01"
                  speed="standard"
                  caption="Standard"
                  footnote="The fee is paid in STX from this account."
                  updated="Was 0.002000 STX"
                  onEdit={() => setRowActionCount(count => count + 1)}
                />
                <ApprovalFeeRow
                  amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                  speed="standard"
                  caption="Standard"
                  footnote="The app set this fee. You cannot change it."
                  updated="Was 0.002000 STX"
                />
                <ApprovalFeeRow
                  amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                  fiat="< $0.01"
                  caption={['Default estimate', 'Leather couldn’t get a live estimate.']}
                  updated="Was 0.002000 STX"
                  onEdit={() => setRowActionCount(count => count + 1)}
                />
                <ApprovalFeeRow
                  amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                  icon={<ApprovalRequesterIcon origin="https://app.leather.io" />}
                  caption="Set by app"
                />
                <ApprovalRecipientRow
                  address={galleryAddress}
                  name={{
                    value: 'alice.btc',
                    kind: 'bns',
                    source: 'Looked up in BNS by Leather, just now',
                    caution: 'Owner changed 3 days ago',
                  }}
                />
                <ApprovalRecipientRow
                  address={galleryAddress}
                  name={{ value: 'Savings', kind: 'yours', source: 'One of your accounts' }}
                  context={{ status: 'clear', label: 'Your account' }}
                  avatar={<ApprovalAccountAvatar account={softwareAccount} />}
                />
                <ApprovalRecipientRow address={galleryAddress} />
                <ApprovalRecipientRow
                  label="Into"
                  address={galleryAddress}
                  context={{ status: 'neutral', label: 'New recipient' }}
                  caption={['First transfer to this address', 'Check it with the recipient']}
                />
                <ApprovalRecipientRow
                  address={galleryAddress}
                  context={{ status: 'caution', label: 'Lookalike' }}
                />
              </Flex>
            </Slot>
          ))}
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Hostile value rows at ${width}`}>
              <Flex
                direction="column"
                style={{ width }}
                data-gallery-rows={`value-hostile-${width}`}
              >
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label={`You send ${longUnbroken}`}
                  direction="out"
                  qualifier={`Exactly, ${longUnbroken}`}
                  amount={<ApprovalExactAmount value={`1${'0'.repeat(60)}.5000`} symbol="TOKEN" />}
                  fiat={longUnbroken}
                  updated={longUnbroken}
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You receive"
                  qualifier={longUnbroken}
                  amount={longUnbroken}
                  fiat={longUnbroken}
                  direction="in"
                  estimateSource={{ name: longUnbroken, explanation: longUnbroken }}
                />
                <ApprovalFeeRow
                  label={longUnbroken}
                  amount={longUnbroken}
                  fiat={longUnbroken}
                  caption={[longUnbroken, longUnbroken]}
                  footnote={longUnbroken}
                  updated={longUnbroken}
                  onEdit={() => setRowActionCount(count => count + 1)}
                />
                {hostileSymbols.map((symbol, index) => (
                  <ApprovalAssetRow
                    key={index}
                    icon={<StxAvatarIcon size="md" />}
                    label="You send"
                    direction="out"
                    qualifier="Exactly"
                    amount={<ApprovalExactAmount value="1.500000" symbol={symbol} />}
                    fiat="$1.00"
                  />
                ))}
                <ApprovalFeeRow
                  amount={<ApprovalExactAmount value="0.004500" symbol="STX" />}
                  fiat="< $0.01"
                  caption={`Fast\u202E · about 5 min ago`}
                />
                {hostileRecipientNames.map((name, index) => (
                  <ApprovalRecipientRow key={index} address={galleryAddress} name={name} />
                ))}
                <ApprovalRecipientRow
                  label={longUnbroken}
                  address={longUnbroken}
                  context={{ status: 'caution', label: longUnbroken }}
                  caption={[longUnbroken, longUnbroken]}
                />
                <ApprovalRecipientRow address={`${galleryAddress}.${'pool-'.repeat(30)}v2`} />
                <ApprovalRecipientRow
                  address=""
                  name={{ value: 'alice.btc', kind: 'bns' }}
                  context={{ status: 'clear', label: 'Your account' }}
                  caption="SP2J…9EJ7 · checked by Leather"
                />
              </Flex>
            </Slot>
          ))}
        </Flex>
      </Section>

      <Section
        title="Approval controls and details"
        note="Choice list, switch row, account picker (pressable and plain card), detail groups, fingerprint and signer panel from @leather.io/ui, at four widths."
      >
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Controls at ${width}`}>
              <Flex
                direction="column"
                gap="space.03"
                style={{ width }}
                data-gallery-rows={`controls-${width}`}
              >
                <ApprovalChoiceList
                  label="Fee speed"
                  value={choiceValue}
                  onValueChange={setChoiceValue}
                >
                  <ApprovalChoice
                    value="app"
                    label="App’s fee"
                    avatar={<ApprovalRequesterIcon origin="https://app.leather.io" />}
                    caption="Set by app"
                    amount={{ value: '0.004500', symbol: 'STX' }}
                    amountCaption="< $0.01"
                  />
                  <ApprovalChoice
                    value="standard"
                    label="Standard"
                    icon={<ApprovalFeeIcon speed="standard" />}
                    caption="Estimated by Leather"
                    amount={{ value: '0.003000', symbol: 'STX' }}
                    amountCaption="< $0.01"
                  />
                  <ApprovalChoice
                    value="custom"
                    label="Custom"
                    icon={<ApprovalFeeIcon speed="custom" />}
                    caption="Set your own fee"
                  >
                    <styled.p textStyle="caption.01" color="ink.text-subdued">
                      Shown only while this choice is selected.
                    </styled.p>
                  </ApprovalChoice>
                  <ApprovalChoice
                    value="other"
                    label="This transfer"
                    caption={['Proposed by Member 2', 'Yours makes 2 of 2.']}
                  />
                </ApprovalChoiceList>
                <ApprovalSwitchRow
                  title="Let this send use protected coins"
                  caption="Only if they hold nothing you want to keep"
                  isChecked={isProtectedOn}
                  onCheckedChange={setIsProtectedOn}
                />
                <ApprovalSwitchRow
                  icon={<ApprovalRequesterIcon origin="https://app.leather.io" />}
                  title="app.leather.io"
                  caption="On Account 1 · on at first"
                  isChecked={isAppSwitchOn}
                  onCheckedChange={setIsAppSwitchOn}
                />
                <ApprovalSwitchRow
                  title="Use Testnet"
                  isChecked={isTestnetOn}
                  onCheckedChange={setIsTestnetOn}
                />
                <ApprovalAccountPicker
                  account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                  bitcoinAddress={galleryBitcoinAddress}
                  isConnected
                  isOpen={isPickerOpen}
                  onChange={() => setIsPickerOpen(isOpen => !isOpen)}
                />
                <ApprovalAccountPicker
                  account={{ ...softwareAccount, name: 'Account 2', address: galleryAddress }}
                />
                <ApprovalDetailGroups>
                  <ApprovalDetailGroup label="Call">
                    <ApprovalRow
                      label="Contract"
                      value={<ApprovalIdentifier principal>{galleryContractId}</ApprovalIdentifier>}
                    />
                    <ApprovalRow
                      label="Function"
                      value={<ApprovalIdentifier>stake</ApprovalIdentifier>}
                    />
                  </ApprovalDetailGroup>
                  <ApprovalDetailGroup label="Transaction">
                    <ApprovalRow label="Nonce" value="42" />
                    <ApprovalRow label="Network" value="Mainnet" />
                  </ApprovalDetailGroup>
                </ApprovalDetailGroups>
                <ApprovalFingerprint
                  label="Transaction hash"
                  value={galleryFingerprint}
                  caption="Worked out by Leather from the transaction, the same for every signer."
                />
                <ApprovalSigners
                  required={3}
                  signers={gallerySigners}
                  caption="Any 3 of 5 signatures make it ready to broadcast."
                />
              </Flex>
            </Slot>
          ))}
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Hostile controls at ${width}`}>
              <Flex
                direction="column"
                gap="space.03"
                style={{ width }}
                data-gallery-rows={`controls-hostile-${width}`}
              >
                <ApprovalChoiceList
                  label={longUnbroken}
                  value={hostileChoiceValue}
                  onValueChange={setHostileChoiceValue}
                >
                  <ApprovalChoice
                    value="long"
                    label={longUnbroken}
                    icon={<ApprovalFeeIcon speed="fast" />}
                    caption={[longUnbroken, longUnbroken]}
                    amount={{ value: `1${'0'.repeat(60)}.5000`, symbol: longUnbroken }}
                    amountCaption={longUnbroken}
                  >
                    <styled.p
                      textStyle="caption.01"
                      color="ink.text-subdued"
                      overflowWrap="anywhere"
                    >
                      {longUnbroken}
                    </styled.p>
                  </ApprovalChoice>
                  <ApprovalChoice
                    value="reversed"
                    label={`Standard\u202E eerf`}
                    amount={{ value: '1.500000', symbol: `\u202EXTS 000,1` }}
                    amountCaption="$1.00"
                  />
                </ApprovalChoiceList>
                <ApprovalSwitchRow
                  title={longUnbroken}
                  caption={longUnbroken}
                  isChecked={isHostileSwitchOn}
                  onCheckedChange={setIsHostileSwitchOn}
                />
                <ApprovalAccountPicker
                  account={{ ...softwareAccount, name: longUnbroken, address: longUnbroken }}
                  bitcoinAddress={longUnbroken}
                  isConnected
                  isOpen={false}
                  onChange={() => setRowActionCount(count => count + 1)}
                />
                <ApprovalAccountPicker
                  account={{
                    ...softwareAccount,
                    name: `Savings\u202E detcennoC`,
                    address: `SP2J\u202E6ZY4`,
                  }}
                  bitcoinAddress="bc1q    ar0s"
                />
                <ApprovalAccountPicker account={{ ...softwareAccount, name: '', address: '' }} />
                <ApprovalDetailGroups>
                  <ApprovalDetailGroup label={longUnbroken}>
                    <ApprovalRow label={longUnbroken} value={longUnbroken} />
                    <ApprovalRow label="Second" value={longUnbroken} />
                  </ApprovalDetailGroup>
                  <ApprovalDetailGroup label="Second group">
                    <ApprovalRow label="Only row" value="1" />
                  </ApprovalDetailGroup>
                </ApprovalDetailGroups>
                <ApprovalFingerprint
                  label={longUnbroken}
                  value={`${galleryFingerprint}${galleryFingerprint.toUpperCase()}9c4`}
                  caption={longUnbroken}
                />
                <ApprovalFingerprint label="Not hex" value={`9c41 e7b2\u202Ed05a`} />
                <ApprovalFingerprint label="Message hash" value="" />
                <ApprovalSigners required={2} signers={hostileSigners} caption={longUnbroken} />
                <ApprovalSigners required={9} signers={gallerySigners} />
                <ApprovalSigners required={Number.NaN} signers={gallerySigners} />
              </Flex>
            </Slot>
          ))}
          <Slot label="Fingerprint with 100,000 characters">
            <Flex direction="column" gap="space.03" width="360px" data-gallery-long-fingerprint>
              <Button variant="outline" onClick={() => setHasLongFingerprint(isShown => !isShown)}>
                {hasLongFingerprint ? 'Hide long value' : 'Show long value'}
              </Button>
              {hasLongFingerprint && (
                <ApprovalFingerprint
                  label="Transaction hash"
                  value={'9c41e7b2d0'.repeat(longFingerprintLength / 10)}
                />
              )}
              <ApprovalSwitchRow
                title="Control after the long value"
                isChecked={isAfterLongOn}
                onCheckedChange={setIsAfterLongOn}
              />
            </Flex>
          </Slot>
        </Flex>
      </Section>
      <Section
        title="Approval footer and highlighted address"
        note="ApprovalFooter in every state, the look-alike highlight on the recipient row from @leather.io/ui, at four widths. The first footer in each slot follows the state buttons."
      >
        <Flex
          gap="space.03"
          flexWrap="wrap"
          alignItems="center"
          mb="space.05"
          color="ink.text-primary"
        >
          {footerStages.map(stage => (
            <Button
              key={stage}
              size="sm"
              variant={footerStage === stage ? 'solid' : 'outline'}
              data-gallery-footer-stage={stage}
              onClick={() => setFooterStage(stage)}
            >
              {stage}
            </Button>
          ))}
          <styled.span textStyle="caption.01" data-gallery-footer-counts>
            {`Confirmed ${footerConfirmCount} · Cancelled ${footerCancelCount}`}
          </styled.span>
        </Flex>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Footer at ${width}`}>
              <Flex
                direction="column"
                gap="space.07"
                style={{ width }}
                data-gallery-rows={`footer-${width}`}
              >
                <Box data-gallery-footer="sequence">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Approve"
                    total={footerTotal}
                    isBusy={footerStage === 'busy'}
                    blockedReason={
                      footerStage === 'blocked'
                        ? 'Switch networks in the app to continue.'
                        : undefined
                    }
                    confirmation={
                      footerStage === 'ready'
                        ? undefined
                        : {
                            mode: 'acknowledge',
                            statement: footerStatement,
                            acknowledged: footerAcknowledged,
                            onAcknowledgedChange: setFooterAcknowledged,
                          }
                    }
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="warned">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Approve"
                    total={footerTotal}
                    confirmation={{
                      mode: 'acknowledge',
                      statement: footerStatement,
                      acknowledged: staticAcknowledged,
                      onAcknowledgedChange: setStaticAcknowledged,
                    }}
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="ready">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Confirm"
                    total={{ ...footerTotal, priced: 'Priced 1 min ago' }}
                    reversibility="replaceable"
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="hold">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Approve"
                    confirmation={{ mode: 'hold', holdLabel: 'Hold to approve' }}
                    total={{
                      label: 'Listed total',
                      amount: { value: '1,500.003000', symbol: 'STX' },
                    }}
                    hint="Unlisted transfers are not counted."
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="retype">
                  <Box pb="space.06">
                    <ApprovalRecipientRow
                      address={galleryAddress}
                      addressHighlight={footerHighlight}
                      context={{ status: 'caution', label: 'Lookalike' }}
                      caption="You haven’t sent to this address before"
                    />
                  </Box>
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Send"
                    confirmation={{
                      mode: 'retype',
                      prompt: 'Type the highlighted characters from the address',
                      value: galleryAddress,
                      start: footerHighlight.start,
                      length: footerHighlight.length,
                      entry: footerEntry,
                      onEntryChange: setFooterEntry,
                    }}
                    total={footerTotal}
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="blocked">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Sign"
                    secondaryLabel="Reject"
                    total={{ label: 'Leaving', amount: { value: '0.00021000', symbol: 'BTC' } }}
                    blockedReason="Leather won’t sign an input it can’t verify."
                    reversibility="signed-copy"
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="busy">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Sign"
                    isBusy
                    total={{
                      amount: [
                        { value: '0.01003000', symbol: 'sBTC' },
                        { value: '0.003000', symbol: 'STX' },
                      ],
                      fiat: '$1,101.07',
                    }}
                    secondaryTotal={{
                      label: 'Locked, stays in your account',
                      amount: { value: '5,000.000000', symbol: 'STX' },
                    }}
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="disabled">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Sign on Ledger"
                    isPrimaryDisabled
                    hint="Unlock your Ledger to continue."
                    reversibility="proposal"
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="danger">
                  <ApprovalFooter
                    requestKey="gallery"
                    primaryLabel="Cancel transaction"
                    secondaryLabel="Close"
                    primaryIntent="danger"
                    reversibility="cycle-end"
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="single">
                  <ApprovalFooter
                    requestKey="gallery"
                    isSingle
                    primaryLabel="Close"
                    reversibility="signed-copy"
                    outcome="Nothing moves until it is broadcast."
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
                <Box data-gallery-footer="single-busy">
                  <ApprovalFooter
                    requestKey="gallery"
                    isSingle
                    isBusy
                    primaryLabel="Continue on Ledger"
                    secondaryLabel="Close"
                    onPrimaryClick={confirmFooter}
                    onSecondaryClick={cancelFooter}
                  />
                </Box>
              </Flex>
            </Slot>
          ))}
          {rowSlotWidths.map(width => (
            <Slot key={width} label={`Hostile footer at ${width}`}>
              <Flex
                direction="column"
                gap="space.07"
                style={{ width }}
                data-gallery-rows={`footer-hostile-${width}`}
              >
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel={longUnbroken}
                  secondaryLabel={longUnbroken}
                  total={{
                    label: longUnbroken,
                    amount: { value: '1,000', symbol: hostileSymbols[0] },
                    fiat: longUnbroken,
                    priced: longUnbroken,
                  }}
                  secondaryTotal={{
                    label: longUnbroken,
                    amount: { value: '9'.repeat(60), symbol: longUnbroken },
                  }}
                  hint={longUnbroken}
                  outcome={`${hostileOrigin} gets the signed transaction and can send it later.`}
                  confirmation={{
                    mode: 'acknowledge',
                    statement: `${hostileOrigin} ${longUnbroken}`,
                    acknowledged: hostileAcknowledged,
                    onAcknowledgedChange: setHostileAcknowledged,
                  }}
                  onPrimaryClick={confirmFooter}
                  onSecondaryClick={cancelFooter}
                />
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Approve this request for a very long action name"
                  secondaryLabel="Discard both of them"
                  blockedReason={`${hostileOrigin} ${longUnbroken}`}
                  onPrimaryClick={confirmFooter}
                  onSecondaryClick={cancelFooter}
                />
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Sign"
                  blockedReason=" "
                  onPrimaryClick={confirmFooter}
                  onSecondaryClick={cancelFooter}
                />
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Send"
                  confirmation={{
                    mode: 'retype',
                    prompt: longUnbroken,
                    value: galleryAddress,
                    start: 60,
                    length: 4,
                    entry: hostileEntry,
                    onEntryChange: setHostileEntry,
                  }}
                  onPrimaryClick={confirmFooter}
                  onSecondaryClick={cancelFooter}
                />
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Send"
                  confirmation={{
                    mode: 'retype',
                    prompt: longUnbroken,
                    value: galleryAddress,
                    start: footerHighlight.start,
                    length: footerHighlight.length,
                    entry: hostileEntry,
                    onEntryChange: setHostileEntry,
                  }}
                  onPrimaryClick={confirmFooter}
                  onSecondaryClick={cancelFooter}
                />
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Approve"
                  confirmation={{ mode: 'hold', holdLabel: longUnbroken }}
                  onPrimaryClick={confirmFooter}
                  onSecondaryClick={cancelFooter}
                />
                <ApprovalFooter
                  requestKey="gallery"
                  isSingle
                  primaryLabel={longUnbroken}
                  onPrimaryClick={confirmFooter}
                  onSecondaryClick={cancelFooter}
                />
                <ApprovalRecipientRow
                  address={galleryAddress}
                  addressHighlight={{ start: 60, length: 4 }}
                />
                <ApprovalRecipientRow
                  address={`${galleryAddress}.pool-v2`}
                  addressHighlight={footerHighlight}
                />
              </Flex>
            </Slot>
          ))}
        </Flex>
      </Section>
      <Section
        title="Approval shell and header"
        note="Complete shells from @leather.io/ui: header, scrolling body and the footer. The buttons set the frame size of every shell."
      >
        <Flex
          gap="space.03"
          flexWrap="wrap"
          alignItems="center"
          mb="space.05"
          color="ink.text-primary"
        >
          {shellWidths.map(width => (
            <Button
              key={width}
              size="sm"
              variant={shellWidth === width ? 'solid' : 'outline'}
              data-gallery-shell-width={width}
              onClick={() => setShellWidth(width)}
            >
              {width}
            </Button>
          ))}
          {shellHeights.map(height => (
            <Button
              key={height}
              size="sm"
              variant={shellHeight === height ? 'solid' : 'outline'}
              data-gallery-shell-height={height}
              onClick={() => setShellHeight(height)}
            >
              {height}
            </Button>
          ))}
          <Button
            size="sm"
            variant={isShellLaunching ? 'solid' : 'outline'}
            data-gallery-shell-launching
            onClick={() => setIsShellLaunching(isLaunching => !isLaunching)}
          >
            Launching
          </Button>
        </Flex>
        <ApprovalOptionsProvider isSolo={false}>
          <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
            <Slot label="Ready">
              <Box style={shellFrame} data-gallery-shell="ready">
                <ApprovalShell
                  title={`Send 2,400\u00a0STX`}
                  isLaunching={isShellLaunching}
                  header={
                    <ApprovalHeader
                      requester={shellSite}
                      account={shellAccount}
                      network={shellMainnet}
                    />
                  }
                  footer={
                    <ApprovalFooter
                      requestKey="shell-ready"
                      primaryLabel="Approve"
                      total={footerTotal}
                      onPrimaryClick={confirmFooter}
                      onSecondaryClick={cancelFooter}
                    />
                  }
                >
                  <Flex direction="column" gap="space.03" px="space.05">
                    <ApprovalAssetRow
                      icon={<StxAvatarIcon size="md" />}
                      label="You send"
                      direction="out"
                      qualifier="Exactly"
                      amount={<ApprovalExactAmount value="2,400.000000" symbol="STX" />}
                      fiat="$1,949.76"
                    />
                    <ApprovalRecipientRow address={galleryAddress} />
                    <ApprovalFeeRow
                      amount={<ApprovalExactAmount value="0.002100" symbol="STX" />}
                      fiat="< $0.01"
                      speed="standard"
                      caption="Standard"
                      onEdit={() => setRowActionCount(count => count + 1)}
                    />
                  </Flex>
                </ApprovalShell>
              </Box>
            </Slot>
            <Slot label="Warned, hold to confirm">
              <Box style={shellFrame} data-gallery-shell="warned">
                <ApprovalShell
                  title="Call a contract"
                  isLaunching={isShellLaunching}
                  header={
                    <ApprovalHeader
                      requester={shellNewSite}
                      account={shellAccount}
                      network={shellTestnet}
                    />
                  }
                  footer={
                    <ApprovalFooter
                      requestKey="shell-warned"
                      primaryLabel="Approve"
                      primaryIntent="danger"
                      total={footerTotal}
                      reversibility="signed-copy"
                      confirmation={{ mode: 'hold', holdLabel: 'Hold to approve' }}
                      onPrimaryClick={confirmFooter}
                      onSecondaryClick={cancelFooter}
                    />
                  }
                >
                  <Flex direction="column" gap="space.03" px="space.05">
                    <ApprovalCaution title="No limit on what this call can move">
                      {cautionDetails}
                    </ApprovalCaution>
                    <ApprovalContractRow label="Contract" contractId={galleryContractId} />
                    <ApprovalFeeRow
                      amount={<ApprovalExactAmount value="0.002100" symbol="STX" />}
                      fiat="< $0.01"
                      speed="standard"
                      caption="Standard"
                    />
                  </Flex>
                </ApprovalShell>
              </Box>
            </Slot>
            <Slot label="Blocked">
              <Box style={shellFrame} data-gallery-shell="blocked">
                <ApprovalShell
                  title="Leather won’t sign this"
                  isLaunching={isShellLaunching}
                  header={
                    <ApprovalHeader
                      requester={shellFlaggedSite}
                      account={shellAccount}
                      network={shellMainnet}
                    />
                  }
                  footer={
                    <ApprovalFooter
                      requestKey="shell-blocked"
                      primaryLabel="Approve"
                      secondaryLabel="Close"
                      blockedReason="Leather won’t sign requests from a reported site."
                      onPrimaryClick={confirmFooter}
                      onSecondaryClick={cancelFooter}
                    />
                  }
                >
                  <Flex direction="column" gap="space.03" px="space.05">
                    <ApprovalCaution
                      tone="blocking"
                      title="This site is reported for stealing funds"
                    >
                      Close this request and leave the site.
                    </ApprovalCaution>
                    <ApprovalRecipientRow
                      address={galleryAddress}
                      context={{ status: 'blocked', label: 'Reported address' }}
                    />
                  </Flex>
                </ApprovalShell>
              </Box>
            </Slot>
            <Slot label="Busy, started in Leather">
              <Box style={shellFrame} data-gallery-shell="busy">
                <ApprovalShell
                  title="Send BTC"
                  isLaunching={isShellLaunching}
                  header={
                    <ApprovalHeader
                      requester={shellInternal}
                      account={shellLedgerAccount}
                      network={shellMainnet}
                    />
                  }
                  footer={
                    <ApprovalFooter
                      requestKey="shell-busy"
                      primaryLabel="Approve"
                      total={footerTotal}
                      hint="Waiting for your Ledger"
                      isBusy
                      onPrimaryClick={confirmFooter}
                      onSecondaryClick={cancelFooter}
                    />
                  }
                >
                  <Flex direction="column" gap="space.03" px="space.05">
                    <ApprovalRecipientRow address={galleryBitcoinAddress} />
                  </Flex>
                </ApprovalShell>
              </Box>
            </Slot>
            <Slot label="Long content, connecting, 1,000 characters in the footer">
              <Box style={shellFrame} data-gallery-shell="long">
                <ApprovalShell
                  title="Review a long request before you sign it"
                  isLaunching={isShellLaunching}
                  header={
                    <ApprovalHeader
                      requester={shellEmbedded}
                      connecting={shellVaultAccount}
                      network={shellMainnet}
                    />
                  }
                  footer={
                    <ApprovalFooter
                      requestKey="shell-long"
                      primaryLabel="Approve"
                      total={footerTotal}
                      hint={shellLongHint}
                      confirmation={{
                        mode: 'acknowledge',
                        statement: footerStatement,
                        acknowledged: shellAcknowledged,
                        onAcknowledgedChange: setShellAcknowledged,
                      }}
                      onPrimaryClick={confirmFooter}
                      onSecondaryClick={cancelFooter}
                    />
                  }
                >
                  <Flex direction="column" gap="space.03" px="space.05">
                    {shellLongRows.map((label, index) => (
                      <ApprovalRow key={index} label={`${label} detail`} value={galleryTxId} />
                    ))}
                    <ApprovalSwitchRow
                      title="Let this send use protected coins"
                      caption="Only if they hold nothing you want to keep"
                      isChecked={isShellSwitchOn}
                      onCheckedChange={setIsShellSwitchOn}
                    />
                    <ApprovalChoiceList
                      label="Fee speed"
                      value={shellChoice}
                      onValueChange={setShellChoice}
                    >
                      <ApprovalChoice
                        value="standard"
                        label="Standard"
                        icon={<ApprovalFeeIcon speed="standard" />}
                        caption="Estimated by Leather"
                      />
                      <ApprovalChoice
                        value="fast"
                        label="Fast"
                        icon={<ApprovalFeeIcon speed="fast" />}
                        caption="Estimated by Leather"
                      />
                    </ApprovalChoiceList>
                    <Box px="space.04">
                      <ApprovalDetailGroups>
                        <ApprovalDetailGroup label="Transaction">
                          <ApprovalRow label="Nonce" value="42" />
                          <ApprovalRow label="Transaction ID" value={galleryTxId} />
                        </ApprovalDetailGroup>
                        <ApprovalDetailGroup label="Last detail">
                          <ApprovalRow label="Last row" value="End of the request" />
                        </ApprovalDetailGroup>
                      </ApprovalDetailGroups>
                    </Box>
                  </Flex>
                </ApprovalShell>
              </Box>
            </Slot>
            <Slot label="Hostile text">
              <Box style={shellFrame} data-gallery-shell="hostile">
                <ApprovalShell
                  title={`Send to \u202E${longUnbroken}`}
                  isLaunching={isShellLaunching}
                  header={
                    <ApprovalHeader
                      requester={shellLongHost}
                      account={shellHostileAccount}
                      network={{ id: 'devnet', name: `Mainnet \u202E${longUnbroken}` }}
                    />
                  }
                  footer={
                    <ApprovalFooter
                      requestKey="shell-hostile"
                      primaryLabel="Approve"
                      total={{
                        label: `Total \u202E${longUnbroken}`,
                        amount: { value: '1,000', symbol: hostileSymbols[0] },
                      }}
                      blockedReason={`${hostileOrigin} ${longUnbroken}`}
                      onPrimaryClick={confirmFooter}
                      onSecondaryClick={cancelFooter}
                    />
                  }
                >
                  <Flex direction="column" gap="space.03" px="space.05">
                    <ApprovalRecipientRow
                      address={`${galleryAddress}\u202Eevil`}
                      name={hostileRecipientNames[0]}
                    />
                    <ApprovalContractRow label="Contract" contractId={hostileContractId} />
                    <ApprovalRow label={longUnbroken} value={`\u202E${longUnbroken}`} />
                  </Flex>
                </ApprovalShell>
              </Box>
            </Slot>
            <Slot label="Unknown origin, no account, blank title">
              <Box style={shellFrame} data-gallery-shell="unknown">
                <ApprovalShell
                  title=""
                  isLaunching={isShellLaunching}
                  header={
                    <ApprovalHeader
                      requester={{ origin: hostileOrigin, connection: 'connected' }}
                      network={{ id: 'signet', name: '' }}
                    />
                  }
                  footer={
                    <ApprovalFooter
                      requestKey="shell-unknown"
                      primaryLabel="Close"
                      isSingle
                      onPrimaryClick={confirmFooter}
                      onSecondaryClick={cancelFooter}
                    />
                  }
                >
                  <Flex direction="column" gap="space.03" px="space.05">
                    <ApprovalRow label="Request" value="Nothing to show" />
                  </Flex>
                </ApprovalShell>
              </Box>
            </Slot>
          </Flex>
        </ApprovalOptionsProvider>
      </Section>
      <ApprovalTrayGallery />
      <ApprovalSectionGallery />
      <ApprovalQueueGallery />
      <ApprovalLedgerGallery />
      <ApprovalLegGallery />
    </Box>
  );
}
