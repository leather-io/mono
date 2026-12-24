import type { ReactElement, ReactNode } from 'react';

import { Box, Flex, HStack, Stack, styled } from 'leather-styles/jsx';

import {
  AddressDisplayer,
  Avatar,
  Badge,
  BasicTooltip,
  BlockchainActivityAvatarIcon,
  BlockchainActivityIndicatorIcon,
  BtcAvatarIcon,
  Button,
  CheckmarkCircleIcon,
  ChevronDownIcon,
  IconButton,
  InfoCircleIcon,
  InlineIcon,
  Link,
  ListItemBox,
  Pressable,
  SbtcAvatarIcon,
  SettingsGearIcon,
  SheetHeader,
  Spinner,
  StxAvatarIcon,
  Tabs,
  UsdcxAvatarIcon,
  VaultIcon,
} from '@leather.io/ui';

import type { FrameId } from '../../../shared/exploration/frame';
import { PageFooter } from '../../../shared/recipes/page-header';
import {
  type ActivityItem,
  type AssetId,
  type ChainStatus,
  type SendScenario,
  cryptoAssets,
  failureLabel,
  home,
} from './fixtures';

const gutter = 'space.05';

// ── Asset and status ────────────────────────────────────────────────────────

export function AssetIcon({ asset, indicator }: { asset: AssetId; indicator?: ReactElement }) {
  if (asset === 'btc') return <BtcAvatarIcon indicator={indicator} />;
  if (asset === 'sbtc') return <SbtcAvatarIcon indicator={indicator} />;
  if (asset === 'usdcx') return <UsdcxAvatarIcon indicator={indicator} />;
  return <StxAvatarIcon indicator={indicator} />;
}

// Mirrors apps/extension/src/app/features/tx-status-badge/tx-status-badge.tsx
// L21-36: "In mempool" with the scaled spinner, "Confirmed", and on failure the
// raw API status capitalised ("Abort by response"). `readable` is the concepts'
// change: the label says "Failed" and the raw status moves to supporting text.
export function TxStatusBadge({
  scenario,
  readable = false,
}: {
  scenario: Pick<SendScenario, 'status' | 'failureStatus'>;
  readable?: boolean;
}) {
  if (scenario.status === 'pending')
    return (
      <Badge
        label="In mempool"
        icon={
          <Box transform="scale(0.65) translateY(2px)" display="inline-block">
            <Spinner />
          </Box>
        }
      />
    );
  if (scenario.status === 'failed')
    return (
      <Badge
        variant="error"
        label={readable ? 'Failed' : failureLabel(scenario.failureStatus ?? 'failed')}
      />
    );
  return <Badge variant="success" label="Confirmed" />;
}

// Mirrors pages/send/send-crypto-asset-form/components/tx-done.tsx (the wax seal,
// 208×181, mt space.04). The web app serves the same image for multisig.
export function WaxSeal() {
  return (
    <Flex direction="column" alignItems="center">
      <styled.img
        src="/multisig/illustrations/wax-seal.png"
        width="208px"
        height="181px"
        alt="All done"
        mt="space.04"
      />
    </Flex>
  );
}

// Mirrors components/address-displayer/form-address-displayer.tsx (maxWidth 300px,
// right-aligned), narrowed so the "To" label keeps its line beside it at 390px.
// FormAddressDisplayer's mr -8px is dropped: it pushed the address past the rail.
export function RecipientAddress({ address }: { address: string }) {
  return <AddressDisplayer address={address} maxWidth="276px" justifyContent="end" />;
}

// ── Sheets ──────────────────────────────────────────────────────────────────

interface InlineSheetProps {
  frame: FrameId;
  title?: string;
  onClose?(): void;
  footer?: ReactNode;
  children: ReactNode;
}

// The ui Sheet (dialog variant, packages/ui/src/components/sheet/sheet.web.tsx
// L60-64), drawn inline because the real one portals out of the device frame.
// Below `md` it is the full height of the popup, so it covers the screen it
// opened over; in a tab it is a centred dialog on the overlay.
export function InlineSheet({ frame, title, onClose, footer, children }: InlineSheetProps) {
  const isPopup = frame === 'popup';
  const sheet = (
    <Flex
      role="dialog"
      direction="column"
      width="100%"
      maxWidth={isPopup ? undefined : 'pageWidth'}
      height={isPopup ? '100%' : undefined}
      maxHeight="100%"
      minHeight={0}
      bg="ink.background-primary"
      borderRadius={isPopup ? undefined : 'md'}
      overflow="hidden"
    >
      <Box flexShrink={0}>
        <SheetHeader title={title} onClose={onClose} />
      </Box>
      <Box flex="1" minHeight={0} overflowY="auto" mb={footer ? undefined : 'space.04'}>
        {children}
      </Box>
      {footer ? <PageFooter sticky={false}>{footer}</PageFooter> : null}
    </Flex>
  );
  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={10}
      alignItems="center"
      justifyContent="center"
      p={isPopup ? 'space.00' : 'space.05'}
      bg="ink.background-overlay"
    >
      {sheet}
    </Flex>
  );
}

// ── Toast ───────────────────────────────────────────────────────────────────

// Mirrors packages/ui/src/components/toast/toast.web.tsx L13-22 and
// toast.layout.web.tsx: the success toast. The real one portals out of the
// frame, floats over the header at the viewport's top inset and times out. Here
// it sits in the page flow under the header, so the header stays readable in a
// still, and it goes away when clicked.
export function InlineToast({ message, onDismiss }: { message: string; onDismiss(): void }) {
  return (
    <Flex justifyContent="center">
      <Pressable
        width="auto"
        bg="ink.text-primary"
        color="ink.background-primary"
        boxShadow="elevation"
        pl="space.03"
        pr="space.04"
        py="space.03"
        borderRadius="xs"
        role="status"
        onClick={onDismiss}
        _before={{ display: 'none' }}
      >
        <HStack gap="space.03">
          <CheckmarkCircleIcon color="green.action-primary-default" />
          <styled.span textStyle="label.02">{message}</styled.span>
        </HStack>
      </Pressable>
    </Flex>
  );
}

// ── Home · Activity ─────────────────────────────────────────────────────────

// Mirrors apps/extension/src/app/features/container/headers/home.header.tsx with
// components/layout/headers/header-account-selector.tsx: the account name and a
// chevron on the left (16px header padding + 8px HeaderGrid ml = the 24px rail),
// settings on the right.
// What Home shows for the current account. Defaults to the `home` fixture.
interface HomeAccount {
  name: string;
  balance: string;
  // A vault (policy) account: #3096's icon in the header, no Buy or Sell, Swap
  // disabled, and no Collectibles tab for a Bitcoin vault.
  vault?: 'stacks' | 'bitcoin';
}

// Mirrors components/account/vault-account-avatar.tsx L9-33 at origin/dev
// 255b7b324 (#3096): the vault icon in a square Avatar on the default
// component fill, 48px in lists and 32px (`compact`) in the Home header.
export function VaultAccountAvatar({ compact = false }: { compact?: boolean }) {
  return (
    <Flex
      boxSize={compact ? '32px' : '48px'}
      align="center"
      justify="center"
      flexShrink={0}
      role="img"
      aria-label="Vault account"
    >
      <Avatar
        size={compact ? 'md' : 'lg'}
        variant="square"
        bg="ink.component-background-default"
        icon={
          <VaultIcon
            variant={compact ? 'small' : 'medium'}
            color="ink.text-primary"
            transform="translate(0 1)"
            aria-hidden
          />
        }
      />
    </Flex>
  );
}

function HomeHeader({
  account,
  onOpenAccounts,
}: {
  account: HomeAccount;
  onOpenAccounts?(): void;
}) {
  return (
    <Flex
      as="header"
      alignItems="center"
      justifyContent="space-between"
      gap="space.02"
      px="space.04"
      minHeight="popupHeaderHeight"
      flexShrink={0}
    >
      {/* Shipped as a text Link without href (header-account-selector.tsx L12-36):
          like the original, it is not reachable by keyboard. */}
      <Link
        variant="text"
        ml="space.02"
        minWidth={0}
        _before={{ bg: 'transparent' }}
        aria-label="Switch account"
        data-proto-target="accounts"
        onClick={onOpenAccounts}
      >
        {/* header-account-selector.tsx L26-43 at origin/dev: a vault account gets
            the compact vault icon in front of its name. */}
        <Flex align="center" minWidth={0}>
          {account.vault ? (
            <Box mr="space.02" flexShrink={0}>
              <VaultAccountAvatar compact />
            </Box>
          ) : null}
          <styled.span textStyle="label.01" color="ink.text-primary" truncate>
            {account.name}
            <InlineIcon icon={ChevronDownIcon} placement="end" />
          </styled.span>
        </Flex>
      </Link>
      <IconButton icon={<SettingsGearIcon />} aria-label="Settings" />
    </Flex>
  );
}

// Mirrors apps/extension/src/app/pages/home/components/account-card.tsx: "Total
// balance ⓘ" in label.02 over the heading.02 total.
function AccountCard({ balance }: { balance: string }) {
  return (
    <Stack gap="space.02">
      <styled.h2 textStyle="label.02" color="ink.text-primary">
        Total balance
        <BasicTooltip
          label="Your total tokens on chain. Includes both available and locked amounts."
          side="right"
          asChild
        >
          <InlineIcon icon={InfoCircleIcon} tone="subdued" placement="end" tabIndex={0} />
        </BasicTooltip>
      </styled.h2>
      <styled.p textStyle="heading.02" color="ink.text-primary">
        {balance}
      </styled.p>
    </Stack>
  );
}

// Mirrors pages/home/components/account-actions-current/* for a standard account
// on mainnet: the popup shows a solid "Buy & Sell", then Transfer and Swap
// (fund-buttons.tsx L75-91, transfer-buttons.tsx); a tab shows Buy, Sell, Send,
// Receive and Swap. The row scrolls sideways when it runs out of room, as shipped.
interface AccountActionsProps {
  frame: FrameId;
  isVault: boolean;
  onAction?(label: string): void;
}

// A vault account has no Buy or Sell (fund-buttons.tsx L26-27) and its Swap is
// disabled, with "Swaps are not available for this account." as its tooltip
// (account-actions.tsx L33-36, L61-79).
function AccountActions({ frame, isVault, onAction }: AccountActionsProps) {
  const isPopup = frame === 'popup';
  const solid = isPopup ? 'Buy & Sell' : 'Buy';
  const standard = isPopup ? ['Transfer', 'Swap'] : ['Sell', 'Send', 'Receive', 'Swap'];
  const outline = isVault ? standard.filter(label => label !== 'Sell') : standard;
  return (
    <Flex gap={isPopup ? 'space.01' : 'space.04'} overflowX="scroll">
      {isVault ? null : (
        <Button minWidth={100} display="flex" flexGrow={1}>
          {solid}
        </Button>
      )}
      {outline.map(label => (
        <Button
          key={label}
          variant="outline"
          minWidth={100}
          display="flex"
          flexGrow={1}
          disabled={isVault && label === 'Swap'}
          title={
            isVault && label === 'Swap' ? 'Swaps are not available for this account.' : undefined
          }
          onClick={onAction ? () => onAction(label) : undefined}
          data-proto-target={`action-${label.toLowerCase()}`}
        >
          {label}
        </Button>
      ))}
    </Flex>
  );
}

const homeTabs = [
  { value: 'tokens', label: 'Tokens' },
  { value: 'collectibles', label: 'Collectibles' },
  { value: 'activity', label: 'Activity' },
];

export type HomeTab = 'tokens' | 'collectibles' | 'activity';

interface HomeLayoutProps {
  frame: FrameId;
  tab: HomeTab;
  // Variant f's walkable flow wires these; elsewhere Home is a still.
  onSelectTab?(tab: string): void;
  onAction?(label: string): void;
  account?: HomeAccount;
  onOpenAccounts?(): void;
  children: ReactNode;
}

const defaultAccount: HomeAccount = { name: home.accountName, balance: home.balance };

// Mirrors apps/extension/src/app/pages/home/home.tsx and components/home-tabs.tsx.
// The tabs run edge to edge in the popup; the tab content sits on the 24px rail.
export function HomeLayout({
  frame,
  tab,
  onSelectTab,
  onAction,
  account = defaultAccount,
  onOpenAccounts,
  children,
}: HomeLayoutProps) {
  const isPopup = frame === 'popup';
  // pages/home/home.tsx L66: a Bitcoin vault has no Collectibles tab.
  const tabs = homeTabs.filter(
    item => item.value !== 'collectibles' || account.vault !== 'bitcoin'
  );
  return (
    <Flex direction="column" flex="1" minWidth={0} bg="ink.background-primary">
      <HomeHeader account={account} onOpenAccounts={onOpenAccounts} />
      <Flex
        direction="column"
        flex="1"
        minWidth={0}
        px={isPopup ? 0 : gutter}
        data-gutter={isPopup ? undefined : ''}
      >
        <Stack
          gap="space.05"
          px={isPopup ? gutter : 0}
          pt="space.04"
          pb="space.05"
          data-gutter={isPopup ? '' : undefined}
        >
          <AccountCard balance={account.balance} />
          <AccountActions frame={frame} isVault={Boolean(account.vault)} onAction={onAction} />
        </Stack>
        <Stack gap="space.05" flex="1">
          <Tabs.Root value={tab}>
            <Tabs.List>
              {tabs.map(item => (
                <Tabs.Trigger
                  key={item.value}
                  value={item.value}
                  onClick={onSelectTab ? () => onSelectTab(item.value) : undefined}
                  data-proto-target={`tab-${item.value}`}
                >
                  {item.label}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs.Root>
          <Box px={isPopup ? gutter : 0} pb="space.05" data-gutter={isPopup ? '' : undefined}>
            {children}
          </Box>
        </Stack>
      </Flex>
    </Flex>
  );
}

// Home with the Activity tab selected.
export function HomeActivityLayout({ frame, children }: { frame: FrameId; children: ReactNode }) {
  return (
    <HomeLayout frame={frame} tab="activity">
      <ActivityList>{children}</ActivityList>
    </HomeLayout>
  );
}

// features/activity-list/components/activity-list.layout.tsx: the list hangs
// 16px into the gutter so the ListItemBox padding puts content on the rail.
export function ActivityList({ children }: { children: ReactNode }) {
  return (
    <Stack gap="0" mx="-space.04">
      {children}
    </Stack>
  );
}

// Mirrors features/activity-list/components/activity-group-header.tsx.
function ActivityGroupHeader({ label, first }: { label: string; first: boolean }) {
  return (
    <Box px="space.04" pt={first ? 'space.00' : 'space.04'} pb="space.02">
      <styled.span textStyle="body.02" color="ink.text-subdued">
        {label}
      </styled.span>
    </Box>
  );
}

// Mirrors components/stacks-transaction-item/stacks-transaction-action-menu.tsx
// L18-31: the closed "Options" trigger of a pending Stacks row the user started
// (Increase fee, Cancel transaction). Drawn closed; DropdownMenu portals out of
// the frame.
function OptionsTrigger() {
  return (
    <Pressable
      width="auto"
      borderRadius="sm"
      px="space.01"
      aria-label="Options"
      _before={{ display: 'none' }}
      _hover={{ bg: 'ink.component-background-hover' }}
    >
      <HStack gap="space.02">
        <styled.span textStyle="label.03">Options</styled.span>
        <ChevronDownIcon variant="small" />
      </HStack>
    </Pressable>
  );
}

function valueColor(status: ChainStatus, direction: ActivityItem['direction']) {
  if (status !== 'success') return 'ink.text-subdued';
  return direction === 'received' ? 'green.action-primary-default' : 'ink.text-primary';
}

function rowIndicator(item: ActivityItem) {
  if (item.status === 'pending') return 'pending';
  if (item.status === 'failed') return 'failed';
  return item.direction;
}

interface ActivityRowsProps {
  items: ActivityItem[];
  // Today: a pending row the user started carries its actions (the Options menu).
  showRowActions: boolean;
  // What tapping the pending row does. Today every row opens the block explorer
  // in a new tab (activity-row.tsx L54-62); the Playground does not leave the page.
  onOpenPending?(): void;
  // Runs as the press on the pending row starts, before the click the
  // click-through canvas may take over for a transition.
  onPressPending?(): void;
  // Variant f's walkable flow: every row opens its details screen.
  onOpenItem?(item: ActivityItem): void;
  // Token details lists its rows without the date groups.
  showGroups?: boolean;
}

function openExplorer() {
  return undefined;
}

// Mirrors features/activity-list/components/activity-row.tsx: on-chain items
// grouped by date; pending and failed rows set their title and amount in
// ink.text-subdued (L40, L85).
export function ActivityRows({
  items,
  showRowActions,
  onOpenPending,
  onPressPending,
  onOpenItem,
  showGroups = true,
}: ActivityRowsProps) {
  function openerFor(item: ActivityItem) {
    if (onOpenItem) return () => onOpenItem(item);
    return item.status === 'pending' ? (onOpenPending ?? openExplorer) : openExplorer;
  }
  const groups = [...new Set(items.map(item => item.group))];
  return (
    <>
      {groups.map((group, index) => (
        <Box key={group}>
          {showGroups ? <ActivityGroupHeader label={group} first={index === 0} /> : null}
          {items
            .filter(item => item.group === group)
            .map(item => (
              <Box
                key={item.id ?? item.caption}
                data-proto-target={item.id ? `row-${item.id}` : undefined}
                onPointerDownCapture={item.status === 'pending' ? onPressPending : undefined}
                onKeyDownCapture={item.status === 'pending' ? onPressPending : undefined}
              >
                <ListItemBox
                  onClick={openerFor(item)}
                  leading={
                    <BlockchainActivityAvatarIcon
                      avatar={{ kind: 'single', asset: cryptoAssets[item.asset ?? 'stx'] }}
                      indicator={
                        <BlockchainActivityIndicatorIcon indicator={rowIndicator(item)} size={12} />
                      }
                    />
                  }
                  title={
                    <styled.span
                      textStyle="label.02"
                      color={item.status === 'success' ? 'ink.text-primary' : 'ink.text-subdued'}
                    >
                      {item.title}
                    </styled.span>
                  }
                  caption={item.caption}
                  trailing={
                    <styled.span
                      textStyle="label.02"
                      whiteSpace="nowrap"
                      color={valueColor(item.status, item.direction)}
                    >
                      {item.amount}
                    </styled.span>
                  }
                  trailingCaption={
                    <styled.span
                      textStyle="caption.01"
                      color="ink.text-subdued"
                      whiteSpace="nowrap"
                    >
                      {item.fiat}
                    </styled.span>
                  }
                  action={showRowActions && item.manageable ? <OptionsTrigger /> : undefined}
                />
              </Box>
            ))}
        </Box>
      ))}
    </>
  );
}
