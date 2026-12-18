import type { ComponentProps, ReactNode } from 'react';

import { Box, Flex, HStack, Stack, styled } from 'leather-styles/jsx';

import {
  Avatar,
  BasicTooltip,
  Button,
  ChevronDownIcon,
  Flag,
  IconButton,
  InboxIcon,
  InfoCircleIcon,
  InlineIcon,
  Input,
  ItemLayout,
  Link,
  PaperPlaneIcon,
  PlusIcon,
  Pressable,
  SettingsGearIcon,
  SettingsSliderIcon,
  Tabs,
} from '@leather.io/ui';

import type { FrameId } from '../../../../shared/exploration/frame';
import { PrototypeTarget } from '../../../../shared/exploration/prototype-target';
import { AmountDisplay } from '../../../../shared/recipes/amount-display';
import { AssetRow } from '../../../../shared/recipes/list-row';
import { PageHeader } from '../../../../shared/recipes/page-header';
import { FramePage } from '../../../../shared/recipes/tab-page';
import {
  ActivityList,
  ActivityRows,
  AssetIcon,
  HomeLayout,
  type HomeTab,
  InlineSheet,
  VaultAccountAvatar,
} from '../../shared/extension-parts';
import {
  type AccountFixture,
  type AccountKey,
  type ActivityItem,
  type AssetId,
  type SendScenario,
  type TokenFixture,
  accounts,
  btcFeeTiers,
  scenarios,
  stayOnPage,
  switcherRows,
  tokens,
  vaultBtcFeeTiers,
  walletName,
} from '../../shared/fixtures';

// The shipped screens around the send, recreated for variant f's walkable flow:
// Home · Tokens, the Transfer sheet, choose asset, the STX and BTC send forms,
// the BTC fee choice and token details. Every value is a fixture and every
// field is read-only: the flow is walked by pressing, not typing. Each screen
// takes its navigation as callbacks; f-flow.tsx wires them. Paths in the
// comments are relative to apps/extension/src/app/.

export type SendChain = 'stacks' | 'bitcoin';
export type SendableAsset = 'stx' | 'btc';

const gutter = 'space.05';

function isSendable(asset: AssetId) {
  return asset === 'stx' || asset === 'btc';
}

function tokenFor(asset: AssetId) {
  return tokens.find(token => token.asset === asset);
}

// ── Home ────────────────────────────────────────────────────────────────────

// pages/home/components/tokens-tab-header.tsx L36-69: "Available ⓘ" in label.02
// over the heading.05 amount, and the 40px manage-tokens button.
function TokensTabHeader({ balance }: { balance: string }) {
  return (
    <Flex justifyContent="space-between" alignItems="flex-start">
      <Box>
        <styled.span textStyle="label.02" color="ink.text-primary">
          Available
          <BasicTooltip
            label="The amount of tokens available to send, excluding any locked amounts."
            side="right"
            asChild
          >
            <InlineIcon icon={InfoCircleIcon} tone="subdued" placement="end" tabIndex={0} />
          </BasicTooltip>
        </styled.span>
        <Box pt="space.01">
          <styled.h2 textStyle="heading.05" color="ink.text-primary">
            {balance}
          </styled.h2>
        </Box>
      </Box>
      <IconButton
        icon={<SettingsSliderIcon variant="small" />}
        aria-label="Manage tokens"
        width="40px"
        height="40px"
        mr="-space.03"
      />
    </Flex>
  );
}

interface TokenRowsProps {
  // The account's tokens. A vault lists only its chain's token.
  list: TokenFixture[];
  // Assets whose row does something in the walk; the rest are drawn but inert.
  onSelect(asset: SendableAsset): void;
}

// features/asset-list/token-list.tsx L70-147: BTC, STX, then the SIP-10 tokens,
// each a CryptoAssetItemLayout (the AssetRow recipe mirrors it).
function TokenRows({ list, onSelect }: TokenRowsProps) {
  function selectorFor(token: TokenFixture) {
    const { asset } = token;
    return isSendable(asset) ? () => onSelect(asset) : stayOnPage;
  }
  return (
    <Stack>
      {list.map(token => (
        <PrototypeTarget key={token.asset} id={`asset-${token.asset}`}>
          <AssetRow
            icon={<AssetIcon asset={token.asset} />}
            name={token.name}
            symbol={token.symbol}
            balance={token.balance}
            fiat={token.fiat}
            onClick={selectorFor(token)}
          />
        </PrototypeTarget>
      ))}
    </Stack>
  );
}

interface HomeScreenProps {
  frame: FrameId;
  tab: HomeTab;
  account: AccountFixture;
  activity: ActivityItem[];
  onOpenAccounts(): void;
  onSelectTab(tab: string): void;
  onAction(label: string): void;
  onOpenToken(asset: SendableAsset): void;
  onOpenItem(item: ActivityItem): void;
}

// pages/home/home.tsx L47-75 with components/tokens.tsx L31-41 (Tokens tab) or
// features/activity-list (Activity tab).
export function HomeScreen({
  frame,
  tab,
  account,
  activity,
  onOpenAccounts,
  onSelectTab,
  onAction,
  onOpenToken,
  onOpenItem,
}: HomeScreenProps) {
  return (
    <HomeLayout
      frame={frame}
      tab={tab}
      account={account}
      onOpenAccounts={onOpenAccounts}
      onSelectTab={onSelectTab}
      onAction={onAction}
    >
      {tab === 'activity' ? (
        <ActivityList>
          <ActivityRows items={activity} showRowActions={false} onOpenItem={onOpenItem} />
        </ActivityList>
      ) : (
        <Stack gap="space.05" pb="space.03">
          <TokensTabHeader balance={account.balance} />
          <TokenRows list={account.tokens} onSelect={onOpenToken} />
        </Stack>
      )}
    </HomeLayout>
  );
}

// ── Transfer sheet ──────────────────────────────────────────────────────────

interface ActionDrawerButtonProps {
  title: string;
  caption: string;
  icon: ComponentProps<typeof Avatar>['icon'];
  onClick(): void;
}

// pages/home/components/account-actions-current/action-drawer-button.tsx L12-30.
function ActionDrawerButton({ title, caption, icon, onClick }: ActionDrawerButtonProps) {
  return (
    <Pressable onClick={onClick} data-proto-target={`transfer-${title.toLowerCase()}`}>
      <ItemLayout
        showChevron
        titleRight={null}
        img={
          <Avatar
            size="lg"
            bg="ink.component-background-hover"
            outlineColor="ink.component-background-hover"
            icon={icon}
          />
        }
        titleLeft={title}
        captionLeft={caption}
      />
    </Pressable>
  );
}

interface TransferSheetProps {
  frame: FrameId;
  onSend(): void;
  onClose(): void;
}

// pages/home/components/account-actions-current/transfer-sheet.tsx L13-30 in
// action-drawer.tsx L13-27: the ui Sheet's `drawer` variant (anchored to the
// bottom below `md`, rounded top; packages/ui/src/components/sheet/sheet.web.tsx
// L65-72) with no header. Drawn inline because the real one portals out of the
// device frame. Pressing the overlay closes it, as shipped.
export function TransferSheet({ frame, onSend, onClose }: TransferSheetProps) {
  const isPopup = frame === 'popup';
  return (
    <Flex
      position="fixed"
      inset="0"
      zIndex={10}
      direction="column"
      alignItems="center"
      justifyContent={isPopup ? 'flex-end' : 'center'}
    >
      <Pressable
        aria-label="Close"
        onClick={onClose}
        position="absolute"
        inset="0"
        width="100%"
        height="100%"
        borderRadius="0"
        bg="ink.background-overlay"
        _before={{ display: 'none' }}
      />
      <Box
        role="dialog"
        aria-label="Transfer"
        position="relative"
        width="100%"
        maxWidth={isPopup ? undefined : 'pageWidth'}
        bg="ink.background-primary"
        borderTopRadius="lg"
        borderBottomRadius={isPopup ? undefined : 'lg'}
      >
        <Flex direction="column" gap="space.05" mt="space.06" mb="space.08" px={gutter}>
          <ActionDrawerButton
            title="Send"
            caption="Send tokens to another wallet"
            icon={<PaperPlaneIcon />}
            onClick={onSend}
          />
          <ActionDrawerButton
            title="Receive"
            caption="Receive tokens or NFTs from others"
            icon={<InboxIcon />}
            onClick={stayOnPage}
          />
        </Flex>
      </Box>
    </Flex>
  );
}

// ── Choose asset ────────────────────────────────────────────────────────────

interface ChooseAssetScreenProps {
  frame: FrameId;
  list: TokenFixture[];
  onBack(): void;
  onChoose(asset: SendableAsset): void;
}

// pages/send/choose-crypto-asset/choose-crypto-asset.tsx L12-38: a page header
// with Back only (Settings is hidden in the popup, L14), "choose asset to send"
// in heading.03 and the interactive token list.
export function ChooseAssetScreen({ frame, list, onBack, onChoose }: ChooseAssetScreenProps) {
  return (
    <FramePage frame={frame} onBack={onBack}>
      <styled.h1 textStyle="heading.03" color="ink.text-primary" pt="space.04">
        choose asset <br /> to send
      </styled.h1>
      <TokenRows list={list} onSelect={onChoose} />
    </FramePage>
  );
}

// ── Send form ───────────────────────────────────────────────────────────────

interface FormFixture {
  scenario: SendScenario;
  assetName: string;
  asset: SendableAsset;
  available: string;
}

const forms: Record<SendChain, FormFixture> = {
  stacks: {
    scenario: scenarios.stx,
    assetName: 'Stacks',
    asset: 'stx',
    available: `${tokenFor('stx')?.balance ?? ''} STX`,
  },
  bitcoin: {
    scenario: scenarios.btc,
    assetName: 'Bitcoin',
    asset: 'btc',
    available: `${tokenFor('btc')?.balance ?? ''} BTC`,
  },
};

// components/layout/card/components/available-balance.tsx L20-39.
function AvailableBalance({ balance }: { balance: string }) {
  return (
    <Flex alignItems="center" justifyContent="space-between" width="100%">
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        Available balance
        <BasicTooltip
          label="Amount that is immediately available for use after taking into account any pending transactions or holds placed on your account by the protocol."
          side="top"
          asChild
        >
          <InlineIcon icon={InfoCircleIcon} tone="subdued" placement="end" tabIndex={0} />
        </BasicTooltip>
      </styled.span>
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        {balance}
      </styled.span>
    </Flex>
  );
}

// pages/send/send-crypto-asset-form/components/selected-asset-field.tsx L16-32.
function SelectedAssetField({ icon, name }: { icon: ReactNode; name: string }) {
  return (
    <Flex
      alignItems="center"
      border="default"
      borderRadius="sm"
      minHeight="64px"
      mb="space.04"
      mt="space.06"
      px="space.04"
      width="100%"
    >
      <Flag img={icon} spacing="space.03" width="100%">
        <styled.span textStyle="label.01">{name}</styled.span>
      </Flag>
    </Flex>
  );
}

// components/recipient-address-type-field.tsx L33-52 with
// recipient-type-dropdown.tsx L18-32 ("Address" and a chevron as the label) and
// recipient-accounts-dialog/select-account-button.tsx L14-35 ("Select account"
// at the right). The dropdown and the account picker are not drawn.
function RecipientField({ address }: { address: string }) {
  return (
    <Box width="100%" position="relative" mb="space.02">
      <Input.Root shrink>
        <Box pos="absolute" right="space.03" zIndex={15} top="9px">
          <Pressable
            width="auto"
            textStyle="label.03"
            color="ink.text-primary"
            bg="transparent"
            onClick={stayOnPage}
            _before={{ display: 'none' }}
            _hover={{ color: 'ink.action-primary-hover' }}
          >
            Select account
          </Pressable>
        </Box>
        <Input.Label>
          <styled.span color="ink.text-primary">
            Address
            <InlineIcon icon={ChevronDownIcon} placement="end" />
          </styled.span>
        </Input.Label>
        <Input.Field placeholder="Recipient" value={address} readOnly />
      </Input.Root>
    </Box>
  );
}

// components/fees-row/components/fees-row.layout.tsx L24-42 with
// fee-estimate-item.tsx L29-51 (the closed "Standard" select) and
// transaction-fee.tsx L15-23 (the amount, in subdued label.02).
function FeesRow({ fee }: { fee: string }) {
  return (
    <HStack alignItems="center" justifyContent="space-between" width="100%" mt="space.04">
      <HStack alignItems="center" gap="space.02">
        <styled.span textStyle="label.02" color="ink.text-subdued">
          Fee
          <BasicTooltip
            label="Higher fees increase the likelihood of your transaction getting confirmed before others. Click to learn more."
            side="bottom"
            asChild
          >
            <InlineIcon icon={InfoCircleIcon} tone="subdued" placement="end" tabIndex={0} />
          </BasicTooltip>
        </styled.span>
        <Link variant="text" _before={{ bg: 'transparent' }} onClick={stayOnPage}>
          <styled.span textStyle="label.02" color="ink.text-primary">
            Standard
            <InlineIcon icon={ChevronDownIcon} placement="end" />
          </styled.span>
        </Link>
      </HStack>
      <styled.span textStyle="label.02" color="ink.text-subdued">
        {fee}
      </styled.span>
    </HStack>
  );
}

// What a vault (policy) account's form sends: the proposal fixtures, from the
// vault's own balance.
const vaultForms: Record<SendChain, FormFixture> = {
  stacks: {
    scenario: scenarios.proposal,
    assetName: 'Stacks',
    asset: 'stx',
    available: `${accounts.treasury.tokens[0]?.balance ?? ''} STX`,
  },
  bitcoin: {
    scenario: scenarios['proposal-btc'],
    assetName: 'Bitcoin',
    asset: 'btc',
    available: `${accounts['treasury-btc'].tokens[0]?.balance ?? ''} BTC`,
  },
};

interface SendFormScreenProps {
  frame: FrameId;
  chain: SendChain;
  // A vault account: the STX form has no Edit nonce
  // (form/stacks/stacks-common-send-form.tsx L56, L102).
  vault?: boolean;
  onBack(): void;
  onContinue(): void;
}

// STX: pages/send/send-crypto-asset-form/form/stx/stx-send-form.tsx L28-57 in
// form/stacks/stacks-common-send-form.tsx L71-112: amount with its fiat value
// and Send max, the selected asset, recipient, memo, the fee row and Edit nonce;
// Continue and the available balance in the footer.
// BTC: form/btc/btc-send-form.tsx L65-110: amount, the selected asset and
// recipient only. The fee is chosen on the next screen.
export function SendFormScreen({
  frame,
  chain,
  vault = false,
  onBack,
  onContinue,
}: SendFormScreenProps) {
  const form = vault ? vaultForms[chain] : forms[chain];
  const { scenario } = form;
  const isStacks = chain === 'stacks';
  return (
    <FramePage
      frame={frame}
      title="Send"
      onBack={onBack}
      trailing={<IconButton icon={<SettingsGearIcon />} aria-label="Settings" />}
      customFooter={
        <Flex direction="column" gap="space.04" width="100%">
          <Button fullWidth onClick={onContinue} data-proto-target="continue">
            Continue
          </Button>
          <AvailableBalance balance={form.available} />
        </Flex>
      }
    >
      <Flex direction="column" width="100%">
        {/* components/amount-field.tsx L141-229: the amount, its fiat value and
            Send max, centred. Drawn with the AmountDisplay recipe's `entry` size. */}
        <Stack alignItems="center" gap="space.01" width="100%">
          <AmountDisplay
            amount={scenario.amount}
            symbol={scenario.symbol}
            fiat={scenario.fiat ? `~ ${scenario.fiat}` : undefined}
            size="entry"
            inset="tight"
          />
          <Link onClick={stayOnPage}>Send max</Link>
        </Stack>
        <SelectedAssetField icon={<AssetIcon asset={form.asset} />} name={form.assetName} />
        <RecipientField address={scenario.recipient} />
        {isStacks ? (
          <>
            {/* components/memo-field.tsx L18-26. */}
            <Box width="100%" mt="space.04">
              <Input.Root shrink>
                <Input.Label>Memo</Input.Label>
                <Input.Field value={scenario.memo ?? ''} readOnly />
              </Input.Root>
            </Box>
            <FeesRow fee={scenario.fee} />
            {/* stacks-common-send-form.tsx L102-110. The nonce dialog is not drawn. */}
            {vault ? null : (
              <Link alignSelf="flex-end" mt="space.04" onClick={stayOnPage}>
                Edit nonce
              </Link>
            )}
          </>
        ) : null}
      </Flex>
    </FramePage>
  );
}

// ── BTC fee choice ──────────────────────────────────────────────────────────

interface BtcFeeScreenProps {
  frame: FrameId;
  // A Bitcoin vault: choosing a tier builds the unsigned multisig PSBT and
  // opens the propose Review; nothing is signed here
  // (form/btc/use-btc-choose-fee.tsx L49-82).
  vault?: boolean;
  onBack(): void;
  // Choosing a tier signs the transaction and opens Review.
  onChoose(): void;
}

// pages/send/send-crypto-asset-form/form/btc/btc-choose-fee.tsx L41-71 in
// features/bitcoin-choose-fee/bitcoin-choose-fee.tsx L65-104: the amount
// (choose-fee-amount.tsx L13-16), the subtitle (choose-fee-subtitle.tsx L4-15),
// the Recommended and Custom tabs (choose-fee-tabs.tsx L25-53) and the three
// tiers (components/bitcoin-fees-list/components/fees-list-item.tsx L22-50),
// with the available balance in the footer. No button: pressing a tier signs
// (use-btc-choose-fee.tsx L43, L109-121) and moves on to Review. Only High
// proceeds here: it is the tier the Review fixture was signed with.
export function BtcFeeScreen({ frame, vault = false, onBack, onChoose }: BtcFeeScreenProps) {
  const { scenario, available } = vault ? vaultForms.bitcoin : forms.bitcoin;
  const tiers = vault ? vaultBtcFeeTiers : btcFeeTiers;
  return (
    <FramePage
      frame={frame}
      title="Send"
      onBack={onBack}
      trailing={<IconButton icon={<SettingsGearIcon />} aria-label="Settings" />}
      customFooter={<AvailableBalance balance={available} />}
    >
      <Stack alignItems="center" width="100%">
        <styled.h3 textStyle="heading.03" color="ink.text-primary">
          {scenario.amount} {scenario.symbol}
        </styled.h3>
        <styled.span color="ink.text-subdued" textAlign="center" textStyle="caption.01">
          Fees are deducted from your balance <br /> and will not affect your sending amount
        </styled.span>
        <Stack flexGrow={1} gap="space.04" mt="space.02" width="100%">
          <Tabs.Root value="recommended">
            <Tabs.List>
              <Tabs.Trigger value="recommended">Recommended</Tabs.Trigger>
              <Tabs.Trigger value="custom">Custom</Tabs.Trigger>
            </Tabs.List>
          </Tabs.Root>
          <Stack gap="space.04" mt="space.02" width="100%">
            {tiers.map((tier, index) => (
              <Pressable
                key={tier.label}
                onClick={index === 0 ? onChoose : stayOnPage}
                data-proto-target={index === 0 ? 'fee-tier' : undefined}
                border="default"
                borderRadius="xs"
                px="space.04"
                py="space.06"
                width="100%"
                textAlign="center"
                _before={{ display: 'none' }}
                _hover={{ bg: 'ink.component-background-hover' }}
              >
                <Box width="100%">
                  <Flex justifyContent="center" mb="space.03">
                    <styled.span textStyle="label.01" mr="space.02">
                      {tier.label}
                    </styled.span>
                    <styled.span textStyle="label.01">{tier.time}</styled.span>
                  </Flex>
                  <Flex justifyContent="center">
                    <styled.span textStyle="caption.01">
                      {`${tier.fiat} | ${tier.rate} sats/vB | ${tier.amount}`}
                    </styled.span>
                  </Flex>
                </Box>
              </Pressable>
            ))}
          </Stack>
        </Stack>
      </Stack>
    </FramePage>
  );
}

// ── Token details ───────────────────────────────────────────────────────────

const tokenTitles: Record<SendableAsset, string> = { stx: 'Stacks', btc: 'Bitcoin' };
const tokenTabs = [
  { value: 'activity', label: 'Activity' },
  { value: 'balances', label: 'Balances' },
  { value: 'info', label: 'Info' },
];

// features/token/components/token-details-actions.tsx L25-48: a 36px outline
// pill in label.02.
function PillButton({ label, onClick }: { label: string; onClick(): void }) {
  return (
    <Pressable
      onClick={onClick}
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      px="space.03"
      py="space.02"
      height="36px"
      flex="1"
      width="auto"
      bg="ink.background-primary"
      border="default"
      borderRadius="round"
      textStyle="label.02"
      color="ink.text-primary"
      _before={{ display: 'none' }}
      _hover={{ bg: 'ink.component-background-hover' }}
    >
      {label}
    </Pressable>
  );
}

interface TokenDetailsScreenProps {
  frame: FrameId;
  asset: SendableAsset;
  activity: ActivityItem[];
  onBack(): void;
  onSend(): void;
  onOpenItem(item: ActivityItem): void;
}

// features/token/token-details.layout.tsx L95-136 as stacks-token-details.layout.tsx
// L33-52 and bitcoin-token-details.layout.tsx L41-65 fill it: the header with
// Back and the token's name (components/token-details-header.tsx L19-37), the
// overview (components/token-overview.tsx L18-42: icon, balance with a subdued
// symbol, fiat), the action pills Receive, Send, Buy, Swap
// (components/token-details-actions.tsx L87-130) and the tabs Activity,
// Balances, Info (components/token-details-tabs.tsx L20-24) with Activity
// selected, the default (store/settings/settings.slice.ts L7). Its rows are the
// Activity tab's own ActivityRow, with no date groups (token-details-tabs.tsx L73).
export function TokenDetailsScreen({
  frame,
  asset,
  activity,
  onBack,
  onSend,
  onOpenItem,
}: TokenDetailsScreenProps) {
  const isPopup = frame === 'popup';
  const token = tokenFor(asset);
  return (
    <Flex direction="column" flex="1" minWidth={0} bg="ink.background-primary">
      <PageHeader title={tokenTitles[asset]} onBack={onBack} />
      <Flex direction="column" flex="1" minWidth={0} px={isPopup ? 0 : gutter}>
        <Stack alignItems="center" justifyContent="center" p={gutter} gap="space.03" data-gutter="">
          <AssetIcon asset={asset} />
          <Stack gap="space.00" alignItems="center">
            <styled.div textStyle="heading.03" color="ink.text-primary">
              {token?.balance}
              <styled.span color="ink.text-subdued"> {token?.symbol}</styled.span>
            </styled.div>
            <styled.div textStyle="label.01" color="ink.text-primary">
              {token?.fiat}
            </styled.div>
          </Stack>
          <Flex
            gap="space.02"
            alignItems="center"
            justifyContent="center"
            py="space.01"
            width="100%"
          >
            <PillButton label="Receive" onClick={stayOnPage} />
            <PillButton label="Send" onClick={onSend} />
            <PillButton label="Buy" onClick={stayOnPage} />
            <PillButton label="Swap" onClick={stayOnPage} />
          </Flex>
        </Stack>
        <Tabs.Root value="activity">
          <Tabs.List>
            {tokenTabs.map(item => (
              <Tabs.Trigger key={item.value} value={item.value}>
                {item.label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </Tabs.Root>
        <Box px={gutter} py="space.02" data-gutter="">
          <ActivityList>
            <ActivityRows
              items={activity}
              showRowActions={false}
              showGroups={false}
              onOpenItem={onOpenItem}
            />
          </ActivityList>
        </Box>
      </Flex>
    </Flex>
  );
}

// ── Select account ──────────────────────────────────────────────────────────

// The line that ties a vault to its signer account: an elbow from the signer's
// avatar to the vault's row, and a stem on to the next vault. Positions are
// features/dialogs/switch-account-sheet/switch-account-sheet.tsx L47-73 at
// origin/dev 255b7b324 (#3096).
function VaultBranch({ continues }: { continues: boolean }) {
  return (
    <>
      <Box
        position="absolute"
        pointerEvents="none"
        zIndex={1}
        left="24px"
        top="0"
        width="12px"
        height="calc(50% + 1px)"
        borderLeftWidth="1px"
        borderBottomWidth="1px"
        borderStyle="solid"
        borderColor="ink.border-default"
        borderBottomLeftRadius="8px"
      />
      {continues ? <VaultStem top="calc(50% - 8px)" /> : null}
    </>
  );
}

function VaultStem({ top }: { top: string }) {
  return (
    <Box
      position="absolute"
      pointerEvents="none"
      zIndex={1}
      left="24px"
      bottom="0"
      borderLeftWidth="1px"
      borderLeftStyle="solid"
      borderColor="ink.border-default"
      style={{ top }}
    />
  );
}

interface SelectAccountSheetProps {
  frame: FrameId;
  current: AccountKey;
  onSelect(account: AccountKey): void;
  onClose(): void;
}

// features/dialogs/switch-account-sheet/switch-account-sheet.tsx L207-386 at
// origin/dev 255b7b324, with #3096's vault rows
// (components/policy-list-item.tsx L52-93): "Select account", the wallet's
// name, each account (components/account/account-list-item.layout.tsx L49-64)
// and, indented under it and joined by a line, the vaults it signs for: the
// square vault icon, the name with an info icon naming the signer, the vault's
// address and balance. Then Add account, and Add wallet and Manage in the
// footer. Drawn inline; the real sheet portals out of the device frame.
export function SelectAccountSheet({ frame, current, onSelect, onClose }: SelectAccountSheetProps) {
  return (
    <InlineSheet
      frame={frame}
      title="Select account"
      onClose={onClose}
      footer={
        <Flex gap="space.04" width="100%" minWidth={0}>
          <Button variant="outline" flex={1} onClick={stayOnPage}>
            Add wallet
          </Button>
          <Button variant="outline" flex={1} onClick={stayOnPage}>
            Manage
          </Button>
        </Flex>
      }
    >
      <Box px="space.05" data-gutter="">
        <Box py="space.03">
          <styled.span textStyle="label.01" color="ink.text-primary">
            {walletName}
          </styled.span>
        </Box>
        {switcherRows.map((row, index) => {
          const account = accounts[row.account];
          const next = switcherRows[index + 1];
          const hasVaultAfter = Boolean(next?.signer);
          const signer = row.signer ? accounts[row.signer] : undefined;
          return (
            <Box key={row.account} position="relative" py="space.03">
              {signer ? <VaultBranch continues={hasVaultAfter} /> : null}
              {!signer && hasVaultAfter ? <VaultStem top="calc(50% + 24px)" /> : null}
              <Pressable
                onClick={() => onSelect(row.account)}
                data-proto-target={`account-${row.account}`}
                aria-current={current === row.account || undefined}
              >
                <Box width="100%" pl={signer ? 'space.06' : undefined}>
                  <ItemLayout
                    isSelected={current === row.account}
                    img={
                      signer ? (
                        <VaultAccountAvatar />
                      ) : (
                        <Avatar size="xl" fallback={account.name.slice(-1)} />
                      )
                    }
                    titleLeft={
                      <styled.span textStyle="label.02">
                        {account.name}
                        {signer ? (
                          <BasicTooltip
                            label={`${signer.name} is a signer for this vault.`}
                            side="top"
                            asChild
                          >
                            <InlineIcon
                              icon={InfoCircleIcon}
                              tone="subdued"
                              placement="end"
                              tabIndex={0}
                            />
                          </BasicTooltip>
                        ) : null}
                      </styled.span>
                    }
                    captionLeft={account.addresses}
                    titleRight={<styled.span textStyle="label.02">{account.balance}</styled.span>}
                  />
                </Box>
              </Pressable>
            </Box>
          );
        })}
        {/* switch-account-sheet.tsx L261-281: the wallet's last row. */}
        <Box py="space.03">
          <Pressable onClick={stayOnPage}>
            <Flex alignItems="center" gap="space.03">
              <Avatar size="xl" bg="ink.background-secondary" icon={<PlusIcon />} />
              <styled.span color="ink.text-primary" textStyle="label.01">
                Add account
              </styled.span>
            </Flex>
          </Pressable>
        </Box>
      </Box>
    </InlineSheet>
  );
}
