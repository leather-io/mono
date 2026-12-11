import { type ReactNode, useState } from 'react';

import { Box, Flex, Grid, GridItem, Stack, styled } from 'leather-styles/jsx';

import { btcAsset, stxAsset } from '@leather.io/constants';
import {
  ArrowLeftIcon,
  BlockchainActivityAvatarIcon,
  BlockchainActivityIndicatorIcon,
  Button,
  CheckmarkIcon,
  CopyIcon,
  ExternalLinkIcon,
  IconButton,
  ListItemBox,
  Pressable,
  useClipboard,
} from '@leather.io/ui';
import { truncateMiddle } from '@leather.io/utils';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import type { FrameId } from '../../../../shared/exploration/frame';
import { InlineToast } from '../../shared/extension-parts';
import {
  type SendScenario,
  type SwapScenario,
  type SwapSide,
  cryptoAssets,
  signatureCount,
  stayOnPage,
} from '../../shared/fixtures';
import { HandOff, handOffNote } from '../../shared/hand-off';

// Variant c: land on the activity details screen from open PR leather-io/mono
// #2775 (head b8a6ad789). Every part below mirrors a file in that PR and cites
// it as `#2775 <path> Lx-y`, paths relative to apps/extension/src/app/. What the
// Playground's lint or frame forced away from the PR is in DEVIATIONS.md.

// #2775 features/activity-details/activity-details.layout.tsx L34-37.
const heroAvatarSize = 48;
const heroIndicatorSize = 16;
const transferAvatarSize = 32;
const transferIndicatorSize = 12;
// #2775 components/details/details-screen.tsx L19 and details-header.tsx L19.
const tabColumn = '780px';
// #2775 components/details/details-copy-value.tsx L8.
const copyIconSize = 12;

// Fixture values the shared scenarios do not carry. The PR formats the date with
// Intl `dateStyle: 'medium', timeStyle: 'short'` in the browser's locale
// (activity-details.layout.tsx L39-42); this is the en-US result for the
// scenarios' "Dec 3, 2026, 14:02". The block height is made up.
const detailsDate = 'Dec 3, 2026, 2:02 PM';
const confirmedBlock = '9,418,203';

// How the screen was reached: right after Confirm (this variant's proposal, with
// a toast) or from an Activity row (what the PR ships).
export type DetailsEntry = 'confirm' | 'activity';

// The Activity screen sets this as its pending row is pressed and clears it when
// it unmounts, so the details screen that mounts in between knows it was opened
// from a row. Read once on mount.
const handOver = { fromActivity: false };

export function setOpenedFromActivity(opened: boolean) {
  handOver.fromActivity = opened;
}

function useEntry(initial: DetailsEntry, followsActivity: boolean) {
  const [entry] = useState<DetailsEntry>(() =>
    followsActivity && handOver.fromActivity ? 'activity' : initial
  );
  return entry;
}

// ── #2775 components/details/* ──────────────────────────────────────────────

interface DetailsHeaderProps {
  frame: FrameId;
  title: string;
  onBack(): void;
}

// #2775 components/details/details-header.tsx L16-36 with the extension's
// Header (p space.04), HeaderGrid (2fr 4fr 2fr, left column ml space.02) and
// HeaderActionButton (a 40px IconButton). Back only: no close, no trailing.
function DetailsHeader({ frame, title, onBack }: DetailsHeaderProps) {
  const isPopup = frame === 'popup';
  return (
    <styled.header p="space.04" px={isPopup ? 'space.03' : 'space.00'} width="100%" flexShrink={0}>
      <Box width="100%" maxWidth={isPopup ? '100%' : tabColumn} margin="0 auto">
        <Grid alignItems="center" gridTemplateColumns="2fr 4fr 2fr" gap="0" width="100%">
          <GridItem justifySelf="stretch" minWidth={0} overflow="hidden">
            <Flex py={isPopup ? 'space.00' : 'space.01'} ml="space.02" minWidth={0}>
              <IconButton icon={<ArrowLeftIcon />} aria-label="Back" onClick={onBack} />
            </Flex>
          </GridItem>
          <GridItem margin="auto">
            <styled.span textStyle="heading.05" color="ink.text-primary">
              {title}
            </styled.span>
          </GridItem>
        </Grid>
      </Box>
    </styled.header>
  );
}

interface DetailsScreenProps {
  frame: FrameId;
  header: ReactNode;
  // Not in the PR: where this variant draws the arrival toast.
  arrival?: ReactNode;
  overview: ReactNode;
  children: ReactNode;
}

// #2775 components/details/details-screen.tsx L14-33: the header, then one
// ink.background-secondary stack whose 4px gaps show between the overview and
// each section. No footer. The whole page scrolls, header included.
function DetailsScreen({ frame, header, arrival, overview, children }: DetailsScreenProps) {
  const isPopup = frame === 'popup';
  return (
    <Stack width="100%" flex="1" minWidth={0} gap="space.00" bg="ink.background-primary">
      {header}
      {arrival ? <Box pb="space.03">{arrival}</Box> : null}
      <Box width="100%" maxWidth={isPopup ? '100%' : tabColumn} margin="0 auto">
        <Stack
          bg="ink.background-secondary"
          borderRadius={isPopup ? '0' : 'md'}
          overflow="hidden"
          gap="space.01"
        >
          {overview}
          <Stack gap="space.01">{children}</Stack>
        </Stack>
      </Box>
    </Stack>
  );
}

// #2775 components/details/details-section.tsx L11-26.
function DetailsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack bg="ink.background-primary" py="space.03" width="100%">
      <Flex px="space.05" py="space.02" height="40px" alignItems="center">
        <styled.span textStyle="label.02" color="ink.text-primary">
          {title}
        </styled.span>
      </Flex>
      {children}
    </Stack>
  );
}

// #2775 components/details/details-row.tsx L11-30.
function DetailsRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Flex
      px="space.05"
      py="space.01"
      minHeight="30px"
      gap="space.04"
      alignItems="center"
      justifyContent="space-between"
    >
      <styled.span textStyle="label.03" color="ink.text-subdued" flexShrink={0}>
        {label}
      </styled.span>
      <Box textStyle="caption.01" color="ink.text-primary" textAlign="right" minWidth={0}>
        {value}
      </Box>
    </Flex>
  );
}

// #2775 components/details/details-copy-value.tsx L14-45: the value shortened
// with truncateMiddle's default offset and a 12px copy glyph, one press target.
// Copy takes the whole value.
function DetailsCopyValue({ value }: { value: string }) {
  const { onCopy, hasCopied } = useClipboard(value);
  return (
    <Pressable
      onClick={() => void onCopy()}
      title="Copy"
      display="inline-flex"
      alignItems="center"
      width="auto"
      gap="space.01"
      px="space.01"
      mr="-space.01"
      borderRadius="sm"
      bg="transparent"
      textStyle="caption.01"
      color="ink.text-primary"
      _before={{ display: 'none' }}
      _hover={{ bg: 'ink.component-background-hover' }}
    >
      {truncateMiddle(value)}
      {hasCopied ? (
        <CheckmarkIcon
          variant="small"
          width={copyIconSize}
          height={copyIconSize}
          color="green.action-primary-default"
        />
      ) : (
        <CopyIcon
          variant="small"
          width={copyIconSize}
          height={copyIconSize}
          color="ink.text-subdued"
        />
      )}
    </Pressable>
  );
}

// #2775 components/details/details-link-value.tsx L10-29: an underlined link
// with the PR's rotated "↑" glyph as its external mark.
function DetailsLinkValue({ href, children }: { href: string; children: ReactNode }) {
  return (
    <styled.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      textStyle="caption.01"
      color="ink.text-primary"
      borderBottom="1px solid"
      borderColor="ink.border-default"
      _hover={{ borderColor: 'ink.action-primary-hover' }}
      _focus={{ borderColor: 'ink.action-primary-hover' }}
      outline={0}
    >
      {children}
      <styled.span display="inline-block" transform="rotate(45deg)" ml="space.01">
        ↑
      </styled.span>
    </styled.a>
  );
}

// #2775 components/details/details-pill-button.tsx L10-34. The sheets these
// open are not drawn in this area, so a press does nothing here.
function DetailsPillButton({ label }: { label: string }) {
  return (
    <Pressable
      onClick={stayOnPage}
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      width="auto"
      px="space.03"
      py="space.02"
      height="36px"
      flex="1"
      bg="ink.background-primary"
      border="default"
      borderRadius="999px"
      textStyle="label.02"
      color="ink.text-primary"
      _before={{ display: 'none' }}
      _hover={{ bg: 'ink.component-background-hover' }}
    >
      {label}
    </Pressable>
  );
}

// ── What #2775 would show for each scenario ─────────────────────────────────

interface ContractCall {
  contractId: string;
  functionName: string;
}

// A pending SIP-10 send is a contract call with no balance changes yet
// (#2775 packages/services/src/activity/stacks-activity.utils.ts L225-238), so
// it is not reclassified as a send (L122-137) and renders as the function it
// calls. USDCx calls `transfer`; a sponsored sBTC send calls `transfer-many`
// (use-build-sbtc-sponsored-transfer.ts L70).
function pendingContractCall(scenario: SendScenario): ContractCall | undefined {
  if (scenario.status !== 'pending' || scenario.proposal) return undefined;
  if (scenario.asset === 'usdcx')
    return {
      contractId: 'SP120SBRBQJ00MCWS7TM5R8WJNTTKD5K0HFRC2CNE.usdcx',
      functionName: 'transfer',
    };
  if (scenario.asset === 'sbtc')
    return {
      contractId: 'SM3VDXK3WZZSA84XXFKAFAF15NNZX32CTSG82JFQ4.sbtc-token',
      functionName: 'transfer-many',
    };
  return undefined;
}

// #2775 features/activity-details/activity-details.layout.tsx L59-62.
function formatContractId(contractId: string) {
  const [address, name] = contractId.split('.');
  return address && name ? `${truncateMiddle(address)}.${name}` : truncateMiddle(contractId);
}

function contractName(contractId: string) {
  return contractId.split('.')[1] ?? '';
}

function explorerAddressLink(address: string) {
  return `https://explorer.hiro.so/address/${address}?chain=mainnet`;
}

// #2775 packages/features/src/activity/blockchain-activity-view.ts L344-351.
function indicatorFor(scenario: SendScenario) {
  if (scenario.status === 'failed') return 'failed';
  if (scenario.status === 'pending' || scenario.proposal) return 'pending';
  return 'sent';
}

// #2775 features/activity-details/activity-details.layout.tsx L64-66: the fee
// with its fiat quote in brackets on one line.
function feeLine(scenario: SendScenario) {
  return scenario.feeFiat ? `${scenario.fee} (${scenario.feeFiat})` : scenario.fee;
}

// The row's `Balance` hides the symbol and keeps the asset's minor units, as the
// Activity row does ("− 250.00").
function balanceAmount(scenario: SendScenario) {
  return scenario.amount.includes('.') ? scenario.amount : `${scenario.amount}.00`;
}

function nativeAsset(scenario: SendScenario) {
  return scenario.chain === 'bitcoin' ? btcAsset : stxAsset;
}

interface HeroProps {
  scenario: SendScenario;
  call?: ContractCall;
  children: ReactNode;
}

// #2775 features/activity-details/activity-details.layout.tsx L122-170. The
// title comes from buildBlockchainActivityHeroLines
// (packages/features/src/activity/blockchain-activity-copy.ts L171-187):
// "Send {asset}" for a transfer; for an unmapped contract call the function name
// over the contract name. heading.03 is uppercase. There is no amount and no
// status word here: status is the avatar's indicator only.
function Hero({ scenario, call, children }: HeroProps) {
  const indicator = (
    <BlockchainActivityIndicatorIcon indicator={indicatorFor(scenario)} size={heroIndicatorSize} />
  );
  return (
    <Stack
      bg="ink.background-primary"
      alignItems="center"
      justifyContent="center"
      px="space.05"
      pt="space.04"
      pb="space.05"
      gap="space.03"
    >
      <BlockchainActivityAvatarIcon
        avatar={
          call
            ? { kind: 'icon', icon: 'contract-call' }
            : { kind: 'single', asset: nativeAsset(scenario) }
        }
        size={heroAvatarSize}
        indicator={indicator}
      />
      <Stack gap="space.00" alignItems="center">
        <styled.span textStyle="heading.03" color="ink.text-primary" textAlign="center">
          {call ? call.functionName : `Send ${scenario.symbol}`}
        </styled.span>
        {call ? (
          <styled.span textStyle="label.01" color="ink.text-subdued" textAlign="center">
            {contractName(call.contractId)}
          </styled.span>
        ) : null}
      </Stack>
      {children}
    </Stack>
  );
}

// #2775 features/activity-details/activity-details-actions.tsx L62-88: pills in
// the hero, above View in explorer, while the transaction is pending and the
// user started it. Stacks gets "Increase fee" and "Cancel" (L21-35), sponsored
// or not; Bitcoin gets "Increase fee" (L41-55).
function PendingActions({ scenario }: { scenario: SendScenario }) {
  return (
    <Flex
      gap="space.02"
      alignItems="center"
      justifyContent="center"
      flexWrap="nowrap"
      px="space.05"
      py="space.01"
      width="100%"
      maxWidth="390px"
      margin="0 auto"
    >
      <DetailsPillButton label="Increase fee" />
      {scenario.chain === 'stacks' ? <DetailsPillButton label="Cancel" /> : null}
    </Flex>
  );
}

// #2775 features/activity-details/activity-details.layout.tsx L72-115.
function BalanceChangeRow({ scenario, caption }: { scenario: SendScenario; caption: string }) {
  return (
    <Flex px="space.05" py="space.01">
      <ListItemBox
        variant="plain"
        leading={
          <BlockchainActivityAvatarIcon
            avatar={{ kind: 'single', asset: nativeAsset(scenario) }}
            size={transferAvatarSize}
            indicator={
              <BlockchainActivityIndicatorIcon indicator="sent" size={transferIndicatorSize} />
            }
          />
        }
        title={<styled.span textStyle="label.02">{scenario.symbol}</styled.span>}
        caption={caption}
        trailing={
          <styled.span textStyle="label.02" color="ink.text-primary" whiteSpace="nowrap">
            − {balanceAmount(scenario)}
          </styled.span>
        }
        trailingCaption={
          scenario.fiat ? (
            <styled.span textStyle="caption.01" color="ink.text-subdued" whiteSpace="nowrap">
              {scenario.fiat}
            </styled.span>
          ) : undefined
        }
      />
    </Flex>
  );
}

interface ActivityDetailsProps extends ScreenProps {
  scenario: SendScenario;
  entry: DetailsEntry;
  // The pending STX send is the row drawn on Activity.
  followsActivity?: boolean;
}

// #2775 features/activity-details/activity-details.layout.tsx L179-240: the
// screen as the PR renders it for this transaction. Rows appear only when the
// activity item carries the fact:
// - Fee only when this account paid it, so not on a sponsored send
//   (stacks-activity.utils.ts L190-199).
// - Nonce on Stacks only (L222-224). Block once mined (L225-227).
// - "Balance changes" only when there are any: none for a pending contract call
//   (L225-238) and none for a failed STX transfer (L353-358).
// The PR has no Memo row, no status word and no failure reason.
export function ActivityDetails({
  frame,
  onNavigate,
  scenario,
  entry: initialEntry,
  followsActivity = false,
}: ActivityDetailsProps) {
  const entry = useEntry(initialEntry, followsActivity);
  const [toastOpen, setToastOpen] = useState(entry === 'confirm');
  const call = pendingContractCall(scenario);
  const isPending = scenario.status === 'pending';
  const isStacks = scenario.chain === 'stacks';
  const hasBalanceChange = !call && scenario.status !== 'failed';
  function toActivity() {
    onNavigate?.('activity');
  }
  return (
    <DetailsScreen
      frame={frame}
      header={<DetailsHeader frame={frame} title="Transaction" onBack={toActivity} />}
      arrival={
        toastOpen ? (
          <InlineToast message="Transaction sent" onDismiss={() => setToastOpen(false)} />
        ) : undefined
      }
      overview={
        <Hero scenario={scenario} call={call}>
          {isPending ? <PendingActions scenario={scenario} /> : null}
          {/* The Playground does not leave the page for the explorer. */}
          <Button px="space.07" variant="outline" iconEnd={ExternalLinkIcon} onClick={stayOnPage}>
            View in explorer
          </Button>
        </Hero>
      }
    >
      <DetailsSection title="Transaction details">
        <DetailsRow label="Date" value={detailsDate} />
        {call ? null : (
          <DetailsRow label="To" value={<DetailsCopyValue value={scenario.recipient} />} />
        )}
        {call ? (
          <DetailsRow
            label="Contract"
            value={
              <DetailsLinkValue href={explorerAddressLink(call.contractId)}>
                {formatContractId(call.contractId)}
              </DetailsLinkValue>
            }
          />
        ) : null}
        {call ? <DetailsRow label="Function" value={call.functionName} /> : null}
        {scenario.sponsored ? null : <DetailsRow label="Fee" value={feeLine(scenario)} />}
        {isStacks && scenario.nonce ? <DetailsRow label="Nonce" value={scenario.nonce} /> : null}
        {isPending ? null : <DetailsRow label="Block" value={confirmedBlock} />}
        {scenario.txid ? (
          <DetailsRow label="Transaction ID" value={<DetailsCopyValue value={scenario.txid} />} />
        ) : null}
      </DetailsSection>
      {hasBalanceChange ? (
        <DetailsSection title="Balance changes">
          <BalanceChangeRow scenario={scenario} caption="Sent" />
        </DetailsSection>
      ) : null}
    </DetailsScreen>
  );
}

// NOT IN #2775. The PR's screen reads an on-chain activity item by chain and
// txid (features/activity-details/activity-details.tsx L42-55,
// query/activity/blockchain-activity.query.ts L79-101). A just-submitted vault
// proposal has no txid and is not in the activity feed, so the PR cannot show
// it. This is the smallest extension: the same details components fed by the
// propose response, read once. Nothing here updates, so status and signatures
// sit under "When submitted", there are no pending actions, and the hand-off to
// Leather Multisig takes the place of View in explorer.
export function ProposalDetails({
  frame,
  onNavigate,
  scenario,
}: ScreenProps & { scenario: SendScenario }) {
  const [toastOpen, setToastOpen] = useState(true);
  function toHome() {
    onNavigate?.('activity');
  }
  const { proposal } = scenario;
  if (!proposal) return null;
  const queued = proposal.status === 'queued';
  return (
    <DetailsScreen
      frame={frame}
      header={<DetailsHeader frame={frame} title="Proposal" onBack={toHome} />}
      arrival={
        toastOpen ? (
          <InlineToast message="Proposal submitted" onDismiss={() => setToastOpen(false)} />
        ) : undefined
      }
      overview={
        <Hero scenario={scenario}>
          <HandOff scenario={scenario} variant="outline" />
          <styled.span textStyle="caption.01" color="ink.text-secondary" textAlign="center">
            {handOffNote}
          </styled.span>
        </Hero>
      }
    >
      <DetailsSection title="When submitted">
        <DetailsRow label="Date" value={detailsDate} />
        <DetailsRow label="Status" value={queued ? 'Queued' : 'Awaiting co-signers'} />
        <DetailsRow label="Signatures" value={signatureCount(proposal)} />
      </DetailsSection>
      <DetailsSection title="Proposal details">
        <DetailsRow label="To" value={<DetailsCopyValue value={scenario.recipient} />} />
        <DetailsRow label="Fee" value={feeLine(scenario)} />
        <DetailsRow label="Proposal ID" value={<DetailsCopyValue value={proposal.id} />} />
      </DetailsSection>
      <DetailsSection title="Proposed transfer">
        <BalanceChangeRow scenario={scenario} caption="Sending" />
      </DetailsSection>
    </DetailsScreen>
  );
}

// ── Swap (#2775 as built) ───────────────────────────────────────────────────

// #2775 features/activity-details/activity-details.layout.tsx L72-115 for one
// side of a swap: the received amount is green with "+", the sent one primary
// with "−" (the PR's fourth screenshot, a confirmed swap via Bitflow).
function SwapBalanceRow({ side, direction }: { side: SwapSide; direction: 'sent' | 'received' }) {
  const received = direction === 'received';
  return (
    <Flex px="space.05" py="space.01">
      <ListItemBox
        variant="plain"
        leading={
          <BlockchainActivityAvatarIcon
            avatar={{ kind: 'single', asset: cryptoAssets[side.asset] }}
            size={transferAvatarSize}
            indicator={
              <BlockchainActivityIndicatorIcon indicator={direction} size={transferIndicatorSize} />
            }
          />
        }
        title={<styled.span textStyle="label.02">{side.symbol}</styled.span>}
        caption={received ? 'Received' : 'Sent'}
        trailing={
          <styled.span
            textStyle="label.02"
            whiteSpace="nowrap"
            color={received ? 'green.action-primary-default' : 'ink.text-primary'}
          >
            {received ? '+' : '−'} {side.amount}
          </styled.span>
        }
        trailingCaption={
          <styled.span textStyle="caption.01" color="ink.text-subdued" whiteSpace="nowrap">
            {side.fiat}
          </styled.span>
        }
      />
    </Flex>
  );
}

// What #2775 renders for a confirmed swap, mirrored from its fourth screenshot:
// the pair avatar with the swap indicator, "Swap" (heading.03, so "SWAP") over
// "via {protocol}" (packages/features/src/activity/blockchain-activity-copy.ts
// L171-183), View in explorer, then Date, Contract, Function, Protocol, Fee,
// Nonce, Block and Transaction ID, and both sides under "Balance changes".
// Opened from an Activity row only, so there is no arrival toast.
export function SwapDetails({
  frame,
  onNavigate,
  scenario,
}: ScreenProps & { scenario: SwapScenario }) {
  function toActivity() {
    onNavigate?.('activity');
  }
  return (
    <DetailsScreen
      frame={frame}
      header={<DetailsHeader frame={frame} title="Transaction" onBack={toActivity} />}
      overview={
        <Stack
          bg="ink.background-primary"
          alignItems="center"
          justifyContent="center"
          px="space.05"
          pt="space.04"
          pb="space.05"
          gap="space.03"
        >
          <BlockchainActivityAvatarIcon
            avatar={{
              kind: 'pair',
              back: { asset: cryptoAssets[scenario.sent.asset], dimmed: false },
              front: { asset: cryptoAssets[scenario.received.asset], dimmed: false },
            }}
            size={heroAvatarSize}
            indicator={
              <BlockchainActivityIndicatorIcon indicator="swap" size={heroIndicatorSize} />
            }
          />
          <Stack gap="space.00" alignItems="center">
            <styled.span textStyle="heading.03" color="ink.text-primary" textAlign="center">
              Swap
            </styled.span>
            <styled.span textStyle="label.01" color="ink.text-subdued" textAlign="center">
              via {scenario.protocol}
            </styled.span>
          </Stack>
          <Button px="space.07" variant="outline" iconEnd={ExternalLinkIcon} onClick={stayOnPage}>
            View in explorer
          </Button>
        </Stack>
      }
    >
      <DetailsSection title="Transaction details">
        <DetailsRow label="Date" value={scenario.date} />
        <DetailsRow
          label="Contract"
          value={
            <DetailsLinkValue href={explorerAddressLink(scenario.contractId)}>
              {formatContractId(scenario.contractId)}
            </DetailsLinkValue>
          }
        />
        <DetailsRow label="Function" value={scenario.functionName} />
        <DetailsRow label="Protocol" value={scenario.protocol} />
        <DetailsRow label="Fee" value={`${scenario.fee} (${scenario.feeFiat})`} />
        <DetailsRow label="Nonce" value={scenario.nonce} />
        <DetailsRow label="Block" value={scenario.block} />
        <DetailsRow label="Transaction ID" value={<DetailsCopyValue value={scenario.txid} />} />
      </DetailsSection>
      <DetailsSection title="Balance changes">
        <SwapBalanceRow side={scenario.received} direction="received" />
        <SwapBalanceRow side={scenario.sent} direction="sent" />
      </DetailsSection>
    </DetailsScreen>
  );
}
