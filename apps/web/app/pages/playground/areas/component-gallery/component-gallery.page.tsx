import { type ComponentProps, type ReactNode, useState } from 'react';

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
  ApprovalArgumentRow,
  ApprovalAssetRow,
  ApprovalCallout,
  ApprovalCaution,
  ApprovalCheck,
  ApprovalContractRow,
  ApprovalCopyAction,
  ApprovalExactAmount,
  ApprovalFeeIcon,
  ApprovalFeeRow,
  ApprovalGuarantee,
  ApprovalIdentifier,
  ApprovalInlineAction,
  ApprovalNote,
  ApprovalOriginName,
  ApprovalPermission,
  ApprovalRecipientAvatar,
  ApprovalRecipientRow,
  ApprovalRequesterIcon,
  ApprovalRow,
  ApprovalRowAction,
  ApprovalSourceCheck,
  ApprovalStatusLabel,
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
  { label: 'vault', account: { ...softwareAccount, isVault: true } },
  { label: 'ledger vault', account: { icon: 'rocket', signer: 'ledger', isVault: true } },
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
const cautionDetails =
  'Without post-conditions, nothing limits what this contract can take from your account.';

export function ComponentGalleryPage() {
  const [isContainedSheetShowing, setIsContainedSheetShowing] = useState(false);
  const [rowActionCount, setRowActionCount] = useState(0);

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
    </Box>
  );
}
