import { type ReactNode, useEffect, useRef, useState } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Grid, HStack, Stack, styled } from 'leather-styles/jsx';

import {
  AssetAvatarIcon,
  BasicTooltip,
  BlockchainActivityAvatarIcon,
  BlockchainActivityIndicatorIcon,
  Button,
  Callout,
  CheckmarkCircleIcon,
  CheckmarkIcon,
  ChevronUpIcon,
  ChevronsRightIcon,
  CloseIcon,
  CopyIcon,
  ErrorCircleIcon,
  ExternalLinkIcon,
  IconButton,
  InlineIcon,
  Link,
  ListItemBox,
  Pressable,
  SettingsGearIcon,
  Spinner,
  useClipboard,
} from '@leather.io/ui';
import { isEven, truncateMiddle } from '@leather.io/utils';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { PrototypeTarget } from '../../../../shared/exploration/prototype-target';
import { HelperText, InfoLabel } from '../../../../shared/recipes/inline-info';
import { PageActions, type PageActionsProps } from '../../../../shared/recipes/page-actions';
import { ReviewRow } from '../../../../shared/recipes/review-sheet';
import { SectionHeader } from '../../../../shared/recipes/section-header';
import { FramePage } from '../../../../shared/recipes/tab-page';
import { FeeRow } from '../../shared/facts';
import {
  type ChainStatus,
  type SendScenario,
  type SwapScenario,
  type SwapSide,
  cryptoAssets,
  explorerTxUrl,
  failureLabel,
  fiatLine,
  openInNewTab,
  proposalUrl,
  signatureCount,
  sponsoredFeeLocked,
  stayOnPage,
} from '../../shared/fixtures';
import { handOffLabel } from '../../shared/hand-off';

// Variants d and e: the activity details screen from open PR leather-io/mono
// #2775 (route /activity/:chain/:txid, back arrow, opened from Activity rows and
// landed on after Confirm) with the designer's changes, and the Review that
// leads into it drawn as the same screen in an earlier state. One component,
// `SendScreen`, renders both stages, so pressing Confirm on Review plays the
// change in place (round 5). The two variants differ in one prop, `placement`:
// where Increase fee and Cancel transaction sit while the transaction is
// pending. The full delta to the PR and to the shipped Review is in NOTES.md.

// `footer`: the page shell's actions (variant d, the chosen one).
// `under-status`: a compact pair directly under the Status row (variant e).
export type ActionPlacement = 'footer' | 'under-status';

// `row`: Status as the first details row (variants d and e).
// `banner`: a status banner in its place (variant f).
export type StatusStyle = 'row' | 'banner';

// How the details screen was reached. `send`: the user confirmed on Review and
// is still here. `activity`: opened later from an Activity row. It decides the
// footer once the transaction is no longer pending.
export type DetailsEntry = 'send' | 'activity';

// What leaves a details screen the user reached by sending (variant f, round 9).
// `back`: the header's back arrow stays and the pending actions are footer
// buttons (variants d and e).
// `close`: on Confirm the back arrow gives way to a close X, as the shipped Sent
// summary has (apps/extension/src/app/features/container/headers/page.header.tsx
// L35-65: `isSummaryPage` drops the back arrow and puts a close on the right that
// goes Home), and the footer's solid button is always the next step.
export type ExitStyle = 'back' | 'close';

// `review`: before Confirm. `details`: after it, and what an Activity row opens.
export type SendStage = 'review' | 'details';

// Where full-length identifiers sit, compared on the `address-layout-*` screens
// (f/NOTES.md "Address layout options").
// `a`: addresses in the two-column table, the Transaction ID stacked.
// `b`: the counterparty's address stacked too, as the first row.
// `c`: both parties stacked as a group above the table.
// `d`: everything in the table, the Transaction ID truncated.
export type IdentifierLayout = 'a' | 'b' | 'c' | 'd';

// #2775 features/activity-details/activity-details.layout.tsx L34-35. The badge
// is the ui Avatar's own at this size (packages/ui/src/components/avatar/avatar.web.tsx
// L69-87: a 20px disc, 2px outside the corner).
const heroAvatarSize = 48;
const heroIndicatorSize = 16;
// #2775 features/activity-details/activity-details.layout.tsx L36-37.
const rowAvatarSize = 32;
const rowIndicatorSize = 12;
// Made up, as in variant c.
const confirmedBlock = '9,418,203';

// ── Motion ──────────────────────────────────────────────────────────────────

// Review → details, NOTES.md "Review → details transition". CSS transitions
// driven by data attributes, named properties only. @leather.io/tokens has no
// separate easing or duration tokens; its one `transition` token is
// "all 0.2s cubic-bezier(0.23, 1, 0.32, 1)" (packages/tokens/src/tokens.ts L68).
// The curve here is that token's; the durations are this screen's (240ms for
// the reveal, 150ms for crossfades). `--sent-motion-scale` slows everything for
// inspection (`?slow=1`); it is 1 otherwise.
const slowMotionScale = 5;
const revealMs = 240;
const titleFadeMs = 75;
// The back arrow and the close X crossfade over the title's whole change.
const exitFadeMs = titleFadeMs * 2;
const settleMs = 360;
// `?live=1`: how long the screen stays pending before it confirms in place.
const livePendingMs = 2400;

// The one height animation: an accordion-style reveal. The wrapper's single
// grid row goes 0fr → 1fr while it fades in, pushing what is below it down.
// With reduced motion the height snaps and only the opacity moves.
const revealClass = css({
  display: 'grid',
  gridTemplateRows: '0fr',
  opacity: 0,
  transitionProperty: 'grid-template-rows, opacity',
  transitionDuration: 'calc(240ms * var(--sent-motion-scale, 1))',
  transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
  '&[data-open=true]': { gridTemplateRows: '1fr', opacity: 1 },
  '&[data-late=true]': { transitionDelay: 'calc(40ms * var(--sent-motion-scale, 1))' },
  '@media (prefers-reduced-motion: reduce)': { transitionProperty: 'opacity' },
});

// The inner element of a reveal. `min-height: 0` lets the row collapse. Its clip
// box is widened by the copy value's hover bleed on both sides (negative margin,
// equal padding), so the hover is never cut off; a collapsed reveal is fully
// transparent, so the wider box never shows content.
const revealInnerClass = css({
  minHeight: '0',
  overflow: 'clip',
  marginInline: 'calc(token(spacing.space.02) * -1)',
  paddingInline: 'token(spacing.space.02)',
});

// Opacity only: the footer layers and the header's Settings button. Visibility
// follows so a faded-out layer cannot be focused or pressed.
const fadeClass = css({
  opacity: 0,
  visibility: 'hidden',
  transitionProperty: 'opacity, visibility',
  transitionDuration: 'calc(150ms * var(--sent-motion-scale, 1))',
  transitionTimingFunction: 'ease',
  '&[data-shown=true]': { opacity: 1, visibility: 'visible' },
});

// The status indicator on the hero icon: fades in while scaling from 0.9, never
// from 0. With reduced motion it only fades.
const indicatorClass = css({
  opacity: 0,
  transform: 'scale(0.9)',
  transitionProperty: 'opacity, transform',
  transitionDuration: 'calc(240ms * var(--sent-motion-scale, 1))',
  transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
  '&[data-shown=true]': { opacity: 1, transform: 'scale(1)' },
  '@media (prefers-reduced-motion: reduce)': {
    transitionProperty: 'opacity',
    transform: 'none',
  },
});

// The header title belongs to the page shell, which takes a string. It fades
// out, the string changes, and it fades back in: 75ms each way.
const titleClass = css({
  display: 'contents',
  '& [data-page-header] h1': {
    transitionProperty: 'opacity',
    transitionDuration: 'calc(75ms * var(--sent-motion-scale, 1))',
    transitionTimingFunction: 'ease',
  },
  '&[data-title-hidden=true] [data-page-header] h1': { opacity: 0 },
  // `exit="close"`: the back arrow fades out as the close X fades in.
  '& [data-page-header] [aria-label=Back]': {
    transitionProperty: 'opacity, visibility',
    transitionDuration: 'calc(150ms * var(--sent-motion-scale, 1))',
    transitionTimingFunction: 'ease',
  },
  '&[data-back-hidden=true] [data-page-header] [aria-label=Back]': {
    opacity: 0,
    visibility: 'hidden',
  },
});

// A reveal whose content runs edge to edge (the status banner): the wrapper
// cancels the page gutter, as the page notice does, and the inner clips at the
// frame's edge.
const revealBleedClass = css({ mx: 'calc(0px - {spacing.space.05})' });
const revealBleedInnerClass = css({ minHeight: '0', overflow: 'hidden' });

interface RevealProps {
  open: boolean;
  // Starts 40ms after the Status row.
  late?: boolean;
  bleed?: boolean;
  children: ReactNode;
}

function Reveal({ open, late = false, bleed = false, children }: RevealProps) {
  return (
    <div
      className={bleed ? `${revealClass} ${revealBleedClass}` : revealClass}
      data-open={open}
      data-late={late}
      aria-hidden={!open}
    >
      <div className={bleed ? revealBleedInnerClass : revealInnerClass}>{children}</div>
    </div>
  );
}

function isLiveDemo() {
  return new URLSearchParams(window.location.search).get('live') === '1';
}

function motionScale() {
  return new URLSearchParams(window.location.search).get('slow') === '1' ? slowMotionScale : 1;
}

// ── Copy ────────────────────────────────────────────────────────────────────

// The header title carries the state: Send STX → Sending STX → Sent STX. #2775's
// hero title is one template for every status ("Send {asset}",
// packages/features/src/activity/blockchain-activity-copy.ts L161-164). Its row
// subtitles are already status-aware: "Sending" / "Sent" / "Sending failed"
// (L113-118). "Failed to send {asset}" is proposed in place of "Sending {asset}
// failed". The copy module needs these hero templates.
function titleFor(scenario: SendScenario, stage: SendStage) {
  const { symbol } = scenario;
  if (scenario.proposal)
    return stage === 'review' ? `Propose ${symbol} send` : `Proposed ${symbol} send`;
  if (stage === 'review') return `Send ${symbol}`;
  if (scenario.status === 'failed') return `Failed to send ${symbol}`;
  if (scenario.status === 'pending') return `Sending ${symbol}`;
  return scenario.sender ? `Received ${symbol}` : `Sent ${symbol}`;
}

// The Status row's second line: meta information only. The BTC arrival
// estimate, the raw reason of a failure, a proposal's signature count.
function statusMeta(scenario: SendScenario) {
  if (scenario.proposal) return `${signatureCount(scenario.proposal)} when submitted`;
  if (scenario.status === 'failed')
    return scenario.failureStatus ? failureLabel(scenario.failureStatus) : undefined;
  if (scenario.status !== 'pending') return undefined;
  return scenario.arrivesIn ? `Arrives in ${scenario.arrivesIn}` : undefined;
}

function indicatorFor(scenario: SendScenario) {
  if (scenario.status === 'failed') return 'failed';
  if (scenario.status === 'pending' || scenario.proposal) return 'pending';
  return scenario.sender ? 'received' : 'sent';
}

// Shipped copy, form/send-form-confirmation.layout.tsx L78-80.
const exchangeTitle = 'Sending to an exchange?';

function exchangeBody(symbol: string) {
  return `Make sure you include the memo so the exchange can credit the ${symbol} to your account`;
}

// The shipped exchange callout: on a Stacks Review whenever the recipient is a
// standard principal (form/send-form-confirmation.layout.tsx L77-81), which is
// every send to an ordinary address. Not on BTC: its Review has no such callout
// (form/btc/btc-send-form-confirmation.tsx L171-199).
function hasExchangeCallout(scenario: SendScenario) {
  return scenario.chain === 'stacks';
}

// ── Hero ────────────────────────────────────────────────────────────────────

// The amount → fiat gap. The AmountDisplay recipe uses space.02 (8px) under a
// heading.03 line; here it is space.00, so the fiat value sits directly under
// the amount's line box (designer's review, round 3).
const heroAmountFiatGap = 'space.00';
const captionIconClass = css({
  '& svg': { width: 'token(spacing.space.03)', height: 'token(spacing.space.03)' },
});

const nonBreakingSpace = ' ';

interface HeroProps {
  avatar: ReactNode;
  amount: string;
  symbol: string;
  fiat?: string;
}

// Token icon, then the amount with its fiat value. The stateful title is the
// page header's. The amount is composed here, not with the AmountDisplay
// recipe, to tighten the amount → fiat gap; the text styles are the recipe's
// (heading.03 amount, label.02 subdued fiat). No divider under it (round 5):
// the page body's own gap separates it from the rows.
function Hero({ avatar, amount, symbol, fiat }: HeroProps) {
  return (
    <Stack gap="space.03" alignItems="center" pt="space.02">
      {avatar}
      <Stack gap={heroAmountFiatGap} alignItems="center" textAlign="center">
        <styled.span textStyle="heading.03" color="ink.text-primary">
          {[amount, symbol].join(nonBreakingSpace)}
        </styled.span>
        {fiat ? (
          <styled.span textStyle="label.02" color="ink.text-subdued">
            {fiat}
          </styled.span>
        ) : null}
      </Stack>
    </Stack>
  );
}

// The ui Avatar's indicator badge, drawn here so it can fade in on Confirm: the
// Avatar only mounts its badge when it has an indicator. Same disc, size and
// offset as avatar.web.tsx L69-87 for the `xl` preset.
function IndicatorBadge({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <Flex
      className={indicatorClass}
      data-shown={shown}
      position="absolute"
      bottom="-2px"
      right="-2px"
      width="20px"
      height="20px"
      alignItems="center"
      justifyContent="center"
      overflow="hidden"
      borderRadius="round"
      bg="ink.background-primary"
    >
      {children}
    </Flex>
  );
}

function SendAvatar({ scenario, stage }: { scenario: SendScenario; stage: SendStage }) {
  return (
    <Box position="relative" width="48px" height="48px">
      <BlockchainActivityAvatarIcon
        avatar={{ kind: 'single', asset: cryptoAssets[scenario.asset] }}
        size={heroAvatarSize}
      />
      <IndicatorBadge shown={stage === 'details'}>
        <BlockchainActivityIndicatorIcon
          indicator={indicatorFor(scenario)}
          size={heroIndicatorSize}
        />
      </IndicatorBadge>
    </Box>
  );
}

// ── Values with a woven-in icon ─────────────────────────────────────────────

function groupByFour(value: string) {
  return value.match(/.{1,4}/g) ?? [];
}

// Splits items over as few lines as fit, then evens the lines out, so a wrapped
// address or ID reads as a block instead of a full line and a stub. The woven-in
// icon takes room on the last line, counted as `iconSlots` items.
function balancedLines<T>(items: T[], maxPerLine: number, iconSlots: number) {
  const lineCount = Math.max(1, Math.ceil((items.length + iconSlots) / maxPerLine));
  const base = Math.floor(items.length / lineCount);
  const extra = items.length % lineCount;
  const lines: T[][] = [];
  let start = 0;
  for (let line = 0; line < lineCount; line++) {
    const size = base + (line < extra ? 1 : 0);
    lines.push(items.slice(start, start + size));
    start += size;
  }
  return lines.filter(line => line.length > 0);
}

// What fits on one line of each column at the address size: seven four-character
// groups in a row's value column, 40 characters across the page for a stacked ID.
const groupsPerLine = 7;
const idCharactersPerLine = 40;
const idIconCharacters = 3;

interface CopyValueProps {
  value: string;
  // `grouped`: a full address in four-character groups, as AddressDisplayer
  // draws it. `full`: a whole ID, wrapping. `short`: middle-truncated, for a
  // caption.
  // `middle`: middle-truncated at the row's value size, for an ID kept in the
  // two-column table.
  display: 'grouped' | 'full' | 'short' | 'middle';
  label: string;
  // `start` for a value on its own line under its label; the hover then bleeds
  // to the left of the gutter instead of the right.
  align?: 'start' | 'end';
}

// A copyable value with the copy icon woven into its text: the icon is the last
// thing on the last line, the whole value is one press target with one hover,
// and the icon turns into a check once copied. Recreated from the multisig web
// app's CopyAddress (apps/web/app/components/copy-address.tsx L144-265: the
// `grouped` variant keeps the last group and the icon in one nowrap span,
// L208-226; `full` wraps with word-break, L70-81), with the system's InlineIcon
// for the glyph. The web component is app-local, not in @leather.io/ui.
function CopyValue({ value, display, label, align = 'end' }: CopyValueProps) {
  const { onCopy, hasCopied } = useClipboard(value);
  const small = display === 'short';
  // A non-breaking space, not a margin, sets the icon off the text: it is part
  // of the line, so the value's width accounts for it.
  const icon = (
    <>
      {nonBreakingSpace}
      {hasCopied ? (
        <styled.span color="green.action-primary-default">
          <InlineIcon icon={CheckmarkIcon} className={small ? captionIconClass : undefined} />
        </styled.span>
      ) : (
        <InlineIcon
          icon={CopyIcon}
          tone="subdued"
          className={small ? captionIconClass : undefined}
        />
      )}
    </>
  );
  const isShort = display === 'short';
  const groupLines =
    display === 'grouped'
      ? balancedLines(
          groupByFour(value).map((text, index) => ({ text, index })),
          groupsPerLine,
          1
        )
      : [];
  const idLines =
    display === 'full'
      ? balancedLines(value.split(''), idCharactersPerLine, idIconCharacters).map(line =>
          line.join('')
        )
      : [];
  // The hover hugs the text: the press target is as wide as its longest line,
  // with the same narrow space on every side. Horizontal padding matches the
  // room the line height leaves above and below the glyphs; the negative margin
  // keeps the text itself on the rail.
  const bleed = isShort ? 'space.01' : 'space.02';
  const negativeBleed = isShort ? '-space.01' : '-space.02';
  return (
    <Pressable
      onClick={() => void onCopy()}
      title={hasCopied ? 'Copied' : label}
      aria-label={label}
      data-copy-value={display}
      display="inline-block"
      width="auto"
      maxWidth={isShort ? undefined : 'calc(100% + token(spacing.space.04))'}
      textAlign={align === 'start' ? 'left' : 'right'}
      px={bleed}
      mx={negativeBleed}
      borderRadius="sm"
      bg="transparent"
      textStyle={isShort ? 'caption.01' : 'address'}
      color={isShort ? 'ink.text-subdued' : 'ink.text-primary'}
      _before={{ display: 'none' }}
      _hover={{ bg: 'ink.component-background-hover' }}
    >
      {isShort ? (
        <styled.span whiteSpace="nowrap">
          {truncateMiddle(value, 5)}
          {icon}
        </styled.span>
      ) : null}
      {display === 'middle' ? (
        <styled.span textStyle="label.02" whiteSpace="nowrap">
          {truncateMiddle(value, 8)}
          {icon}
        </styled.span>
      ) : null}
      {idLines.map((line, lineIndex) => (
        <styled.span key={lineIndex} display="block" whiteSpace="nowrap">
          {line}
          {lineIndex === idLines.length - 1 ? icon : null}
        </styled.span>
      ))}
      {groupLines.map((line, lineIndex) => (
        <styled.span key={lineIndex} display="block" whiteSpace="nowrap">
          {line.map((group, position) => (
            <styled.span
              key={group.index}
              color={isEven(group.index) ? 'ink.text-primary' : 'ink.text-subdued'}
            >
              {group.text}
              {position < line.length - 1 ? ' ' : ''}
            </styled.span>
          ))}
          {lineIndex === groupLines.length - 1 ? icon : null}
        </styled.span>
      ))}
    </Pressable>
  );
}

// "View in explorer" as a subtle link with the external mark woven in the same
// way. It lives in the Status row's second line (round 5).
function ExplorerLink({ txid }: { txid: string }) {
  return (
    <Link
      href={explorerTxUrl(txid)}
      target="_blank"
      rel="noopener noreferrer"
      textStyle="caption.01"
      color="ink.text-secondary"
      whiteSpace="nowrap"
      pt="space.00"
      mb="space.00"
    >
      View in explorer
      <InlineIcon icon={ExternalLinkIcon} placement="end" className={captionIconClass} />
    </Link>
  );
}

// ── Rows ────────────────────────────────────────────────────────────────────

// Rows sit in a zero-gap stack and carry their own bottom space, so a row that
// reveals or collapses takes its spacing with it and nothing jumps.
function Row({ children }: { children: ReactNode }) {
  return (
    <Box pb="space.03" data-row="">
      {children}
    </Box>
  );
}

// A row whose value is a node on the right: the review-sheet recipe's label
// (body.02 secondary) and value column.
function ValueRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Flex justifyContent="space-between" alignItems="flex-start" gap="space.04" minWidth={0}>
      <Box flexShrink={0} whiteSpace="nowrap">
        <InfoLabel label={label} />
      </Box>
      <Stack gap="0" alignItems="flex-end" textAlign="right" minWidth={0}>
        {children}
      </Stack>
    </Flex>
  );
}

// The mark in front of the status word. Exported ui icons through InlineIcon,
// sized to the line: the Spinner in secondary ink while pending (i-need-to.md
// "Fees and transaction status"), a green check circle once confirmed, a red
// error circle on failure. Only the icon takes the status colour; the word
// stays primary ink.
function StatusMark({ status }: { status: ChainStatus | 'snapshot' }) {
  if (status === 'snapshot') return null;
  if (status === 'pending')
    return (
      <styled.span
        display="inline-flex"
        alignItems="center"
        verticalAlign="top"
        height="1lh"
        mr="space.01"
      >
        <Spinner size="14px" color="ink.text-secondary" />
      </styled.span>
    );
  return (
    <styled.span
      color={status === 'failed' ? 'red.action-primary-default' : 'green.action-primary-default'}
    >
      <InlineIcon
        icon={status === 'failed' ? ErrorCircleIcon : CheckmarkCircleIcon}
        placement="start"
      />
    </styled.span>
  );
}

interface StatusRowProps {
  status: ChainStatus | 'snapshot';
  word: string;
  meta?: string;
  // The explorer link, in the second line after the meta text.
  txid?: string;
}

// Status is the first details row: the status word as plain text in the row's
// value style (label.02) with its indicator in front, no chip. The second line
// is meta information and the explorer link, in caption.01 secondary.
function StatusRow({ status, word, meta, txid }: StatusRowProps) {
  return (
    <ValueRow label="Status">
      <styled.span textStyle="label.02" color="ink.text-primary">
        <StatusMark status={status} />
        {word}
      </styled.span>
      {meta || txid ? (
        <styled.span textStyle="caption.01" color="ink.text-secondary">
          {meta}
          {meta && txid ? ' · ' : null}
          {txid ? <ExplorerLink txid={txid} /> : null}
        </styled.span>
      ) : null}
    </ValueRow>
  );
}

// The shipped words (features/tx-status-badge/tx-status-badge.tsx L21-36), with
// "Failed" in place of the raw API status, which is the second line.
function statusWord(scenario: SendScenario) {
  if (scenario.proposal)
    return scenario.proposal.status === 'queued' ? 'Queued' : 'Awaiting co-signers';
  if (scenario.status === 'pending') return 'In mempool';
  return scenario.status === 'failed' ? 'Failed' : 'Confirmed';
}

// An ID on its own lines: the label, then the whole ID under it, left-aligned on
// the gutter and as wide as the page, wrapping in the address style, with the
// copy icon woven in at its end (round 7). Label and value sit as close as a
// row's two lines do (the From row's account name over its address: no gap
// between the line boxes).
interface IdRowProps {
  label: string;
  id: string;
  copyLabel: string;
  // `grouped` for an address, in fours; `full` for an ID.
  display?: 'full' | 'grouped';
  // The account's name, on its own line above its address.
  name?: string;
}

function IdRow({ label, id, copyLabel, display = 'full', name }: IdRowProps) {
  return (
    <Stack gap="space.00" alignItems="flex-start" minWidth={0}>
      <InfoLabel label={label} />
      {name ? (
        <styled.span textStyle="label.02" color="ink.text-primary">
          {name}
        </styled.span>
      ) : null}
      <CopyValue value={id} display={display} label={copyLabel} align="start" />
    </Stack>
  );
}

function pendingActions(scenario: SendScenario): PageActionsProps | undefined {
  if (scenario.proposal || scenario.status !== 'pending' || scenario.sponsored) return undefined;
  // The Increase fee and Cancel sheets are not drawn in this area.
  const increase = { label: 'Increase fee', onClick: stayOnPage };
  if (scenario.chain === 'bitcoin') return { mode: 'management', primary: increase };
  return {
    mode: 'management',
    secondary: { label: 'Cancel transaction', onClick: stayOnPage },
    primary: increase,
  };
}

// Variant e: the same two actions as a compact pair directly under the Status
// row, on the value side, in the order the footer uses.
function InlinePendingActions({ scenario }: { scenario: SendScenario }) {
  return (
    <HStack gap="space.02" justifyContent="flex-end" flexWrap="wrap" pt="space.02">
      {scenario.chain === 'stacks' ? (
        <Button variant="outline" size="sm" onClick={stayOnPage}>
          Cancel transaction
        </Button>
      ) : null}
      <Button variant="outline" size="sm" onClick={stayOnPage}>
        Increase fee
      </Button>
    </HStack>
  );
}

// ── Status banner (variant f) ───────────────────────────────────────────────

// From the designer's sketch of 4 Dec 2026: a tinted band with a thick strip
// along its top edge and one line of text whose first word is coloured. Callout
// cannot carry it (no strip slot, a fixed caption.01 body, an icon column), so
// it is composed here; NOTES.md proposes it as a ui component, StatusBanner.
//
// `pending` and `stuck` have a striped strip that travels; `waiting` (a
// proposal the extension cannot watch) has the pending colours and the same
// stripes travelling three times slower, so it reads as waiting rather than
// processing; `confirmed` and `failed` are solid.
type BannerTone = 'pending' | 'stuck' | 'waiting' | 'confirmed' | 'failed';

const stripePeriod = '32px';

// The stripes: vertical bars skewed into a slant, in a layer one period wider
// than the strip. The layer slides right to left by exactly one period, so the
// loop has no seam. `transform` only, linear, endless: a constant signal that something is
// still in progress. Still with reduced motion.
const stripesKeyframes = `@keyframes sent-summary-stripes { to { transform: translateX(-${stripePeriod}); } }`;

const stripeMoverClass = css({
  position: 'absolute',
  top: '0',
  bottom: '0',
  left: '-48px',
  right: '-80px',
  animationName: 'sent-summary-stripes',
  animationDuration: '1.6s',
  animationTimingFunction: 'linear',
  animationIterationCount: 'infinite',
  '&[data-pace=slow]': { animationDuration: '4.8s' },
  '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
});

const stripeLayerClass = css({
  width: '100%',
  height: '100%',
  transform: 'skewX(-35deg)',
  '&[data-tone=pending], &[data-tone=waiting]': {
    backgroundImage:
      'repeating-linear-gradient(90deg, token(colors.orange.action-primary-default) 0 16px, color-mix(in srgb, token(colors.orange.action-primary-default) 55%, token(colors.orange.background-primary)) 16px 32px)',
  },
  '&[data-tone=stuck]': {
    backgroundImage:
      'repeating-linear-gradient(90deg, token(colors.red.action-primary-default) 0 16px, color-mix(in srgb, token(colors.orange.action-primary-default) 55%, token(colors.orange.background-primary)) 16px 32px)',
  },
});

// The band and strip colours change with the state; they cross-fade so a
// pending banner turning confirmed does not snap.
const bannerColourClass = css({
  transitionProperty: 'background-color',
  transitionDuration: '200ms',
  transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
});

const bandColour = {
  pending: 'yellow.background-primary',
  stuck: 'yellow.background-primary',
  waiting: 'yellow.background-primary',
  confirmed: 'green.background-primary',
  failed: 'red.background-primary',
} as const;

const stripColour = {
  pending: 'orange.action-primary-default',
  stuck: 'red.action-primary-default',
  waiting: 'orange.action-primary-default',
  confirmed: 'green.action-primary-default',
  failed: 'red.action-primary-default',
} as const;

// The coloured first word. Each is the most saturated token of its hue that
// reaches 4.5:1 on the band in that theme (measured; f/NOTES.md has the table).
// Red has no mid-strength text token, so it takes red.text-primary in both.
const wordClass = css({
  '&[data-tone=pending], &[data-tone=waiting]': {
    color: { base: 'orange.text-primary', _dark: 'orange.action-primary-default' },
  },
  '&[data-tone=confirmed]': {
    color: { base: 'green.text-secondary', _dark: 'green.action-primary-default' },
  },
  '&[data-tone=stuck], &[data-tone=failed]': { color: 'red.text-primary' },
});

interface StatusBannerProps {
  tone: BannerTone;
  // The coloured first word and the rest of the line.
  word: string;
  rest: string;
  // A second, quieter line.
  detail?: string;
  txid?: string;
  // A sentence of guidance inside the band, under the status lines, as wide as
  // the band.
  note?: string;
  children?: ReactNode;
}

function StatusBanner({ tone, word, rest, detail, txid, note, children }: StatusBannerProps) {
  const striped = tone === 'pending' || tone === 'stuck' || tone === 'waiting';
  return (
    <Box
      className={bannerColourClass}
      bg={bandColour[tone]}
      role="status"
      data-status-banner={tone}
    >
      <style>{stripesKeyframes}</style>
      {/* The strip: 4px, from the spacing token (space.01 of padding, no content). */}
      <Box
        className={bannerColourClass}
        position="relative"
        pt="space.01"
        overflow="hidden"
        bg={stripColour[tone]}
      >
        {striped ? (
          <div
            className={stripeMoverClass}
            data-stripes=""
            data-pace={tone === 'waiting' ? 'slow' : 'normal'}
          >
            <div className={stripeLayerClass} data-tone={tone} />
          </div>
        ) : null}
      </Box>
      {/* Lines sit as a row's two lines do: no gap between the line boxes. */}
      <Flex
        justifyContent="space-between"
        alignItems="flex-start"
        gap="space.03"
        px="space.05"
        pt="space.04"
        pb={note ? 'space.01' : 'space.04'}
        minWidth={0}
        data-gutter=""
      >
        <Stack gap="space.00" width="fit-content" minWidth={0}>
          <styled.span textStyle="label.02" color="ink.text-primary" whiteSpace="nowrap">
            <span className={wordClass} data-tone={tone}>
              {word}
            </span>{' '}
            {rest}
          </styled.span>
          {detail ? (
            <styled.span textStyle="caption.01" color="ink.text-primary" width="0" minWidth="100%">
              {detail}
            </styled.span>
          ) : null}
          {children}
        </Stack>
        {txid ? (
          <Link
            href={explorerTxUrl(txid)}
            target="_blank"
            rel="noopener noreferrer"
            textStyle="caption.01"
            color="ink.text-secondary"
            whiteSpace="nowrap"
            flexShrink={0}
            pt="space.00"
            mb="space.00"
          >
            Explorer
            <InlineIcon icon={ExternalLinkIcon} placement="end" className={captionIconClass} />
          </Link>
        ) : null}
      </Flex>
      {note ? (
        <Box px="space.05" pb="space.04">
          <styled.p textStyle="caption.01" color="ink.text-primary">
            {note}
          </styled.p>
        </Box>
      ) : null}
    </Box>
  );
}

function bannerFor(scenario: SendScenario): Omit<StatusBannerProps, 'children'> {
  const { proposal } = scenario;
  if (proposal)
    return {
      tone: 'waiting',
      word: proposal.status === 'queued' ? 'Queued' : 'Awaiting co-signers',
      rest: `since ${proposal.submitted}`,
      detail: `${signatureCount(proposal)} when submitted`,
      note: `${proposal.status === 'queued' ? 'Queued behind an active transaction. ' : ''}Co-signers sign in Leather Multisig. It stays in Activity until broadcast.`,
    };
  const txid = scenario.txid;
  if (scenario.status === 'failed')
    return {
      tone: 'failed',
      word: 'Failed',
      rest: `on ${scenario.date}`,
      detail: scenario.failureStatus ? failureLabel(scenario.failureStatus) : undefined,
      txid,
    };
  if (scenario.status === 'success')
    return { tone: 'confirmed', word: 'Confirmed', rest: `on ${scenario.date}`, txid };
  const arrival = scenario.arrivesIn ? `Arrives in ${scenario.arrivesIn}` : undefined;
  const pendingDetail = scenario.sponsored ? `${sponsoredFeeLocked}.` : arrival;
  return {
    tone: scenario.takingLong ? 'stuck' : 'pending',
    word: 'Pending',
    rest: `since ${scenario.date}`,
    detail: pendingDetail,
    txid,
  };
}

// The guidance a banner has room for when a transaction has been pending for a
// long time. "Increase fee" does what the footer's button does.
function TakingLongNote() {
  return (
    <styled.p textStyle="caption.01" color="ink.text-primary" width="0" minWidth="100%">
      <styled.span display="block">Your transaction is taking a while.</styled.span>
      <styled.span display="block">
        <Pressable
          onClick={stayOnPage}
          display="inline"
          width="auto"
          textDecoration="underline"
          textUnderlineOffset="3px"
          bg="transparent"
          _before={{ display: 'none' }}
        >
          Increase fee
        </Pressable>{' '}
        for faster confirmation
      </styled.span>
    </styled.p>
  );
}

// ── Footer ──────────────────────────────────────────────────────────────────

const copyLinkLabel = 'Copy link';

// The two hand-off actions in the footer (#2998), labelled. Equal columns would
// wrap "View in Leather Multisig" at 390px, so the short Copy link takes its own
// width and the link takes the rest; neither label wraps or truncates. One
// solid: opening the proposal is the next step, copying its link is the outline
// beside it (i-need-to.md "Place the screen's actions").
// `preview` (variant f): the link does not leave the Playground; both buttons
// show the URL they would use as their tooltip.
// `icons` (variant f, round 9): the external-link icon on View in Leather
// Multisig, so it reads as "opens the web app" and not as a way to close the
// screen. A copy icon on Copy link as well does not fit at 390px: the two
// buttons then need 359px of the footer's 340px (124 + 16 + 220) and the
// external-link icon is squeezed out. With the one icon they take 96 + 16 +
// 228, each label on one line.
interface ProposalFooterProps {
  scenario: SendScenario;
  preview: boolean;
  icons: boolean;
}

function ProposalFooter({ scenario, preview, icons }: ProposalFooterProps) {
  const url = proposalUrl(scenario);
  const { onCopy, hasCopied } = useClipboard(url);
  const copyHint = preview ? url : 'Copy the proposal link';
  const open = (
    <Button
      fullWidth
      minWidth={0}
      whiteSpace="nowrap"
      iconEnd={icons ? ExternalLinkIcon : undefined}
      onClick={preview ? stayOnPage : () => openInNewTab(url)}
      data-hand-off="open"
    >
      {handOffLabel}
    </Button>
  );
  return (
    <Grid gridTemplateColumns="auto minmax(0, 1fr)" gap="space.04" width="100%" minWidth={0}>
      <BasicTooltip label={hasCopied ? 'Copied!' : copyHint} side="top" asChild>
        <Button
          variant="outline"
          whiteSpace="nowrap"
          onClick={() => void onCopy()}
          data-hand-off="copy"
        >
          {copyLinkLabel}
        </Button>
      </BasicTooltip>
      {preview ? (
        <BasicTooltip label={`Opens ${url}`} side="top" asChild>
          {open}
        </BasicTooltip>
      ) : (
        open
      )}
    </Grid>
  );
}

// The shipped Options menu of a pending Stacks Activity row, drawn inline:
// "Increase fee" with ChevronsRightIcon, then "Cancel transaction" with
// CloseIcon, each label.02 (apps/extension/src/app/components/stacks-transaction-item/
// stacks-transaction-action-menu.tsx L43-68, used by features/activity-list/
// components/activity-row-actions.tsx L31-39). The ui DropdownMenu portals out
// of the device frame, so the open menu is a box inside the frame with the
// menu's own measures: 240px wide (`settingsMenuWidth`), 8px from its trigger,
// `sm` radius and `elevationLight`, a `space.02` group and `space.03` around
// each item (packages/ui/src/components/dropdown-menu/dropdown-menu.web.tsx
// L58-66, L114, L139-141). It opens above the button, since the button is in
// the footer, and has a hairline border the shipped menu has not: on the dark
// theme the shadow alone does not separate it from the rows it covers. The fee and cancel sheets are not drawn: an item closes the menu.
const menuItems = [
  { label: 'Increase fee', icon: <ChevronsRightIcon /> },
  { label: 'Cancel transaction', icon: <CloseIcon /> },
];

function OptionsMenu() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <Box
      ref={rootRef}
      position="relative"
      minWidth={0}
      data-options-menu={open ? 'open' : 'closed'}
    >
      <Button
        variant="outline"
        fullWidth
        minWidth={0}
        minHeight="48px"
        iconEnd={ChevronUpIcon}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Options
      </Button>
      {open ? (
        <Box
          role="menu"
          aria-label="Options"
          position="absolute"
          left="0"
          bottom="calc(100% + 8px)"
          width="settingsMenuWidth"
          zIndex={2}
          bg="ink.background-primary"
          borderWidth={1}
          borderStyle="solid"
          borderColor="ink.border-default"
          borderRadius="sm"
          boxShadow="elevationLight"
        >
          <Box p="space.02">
            {menuItems.map(item => (
              <Box key={item.label} p="space.03">
                <Pressable role="menuitem" onClick={() => setOpen(false)}>
                  <HStack>
                    {item.icon}
                    <styled.span textStyle="label.02">{item.label}</styled.span>
                  </HStack>
                </Pressable>
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}

interface DetailsFooterOptions {
  scenario: SendScenario;
  placement: ActionPlacement;
  entry: DetailsEntry;
  exit: ExitStyle;
  onDone(): void;
  preview: boolean;
}

function DoneActions({ onDone }: { onDone(): void }) {
  return (
    <PrototypeTarget id="done">
      <PageActions primary={{ label: 'Done', onClick: onDone }} />
    </PrototypeTarget>
  );
}

// `exit="close"` (variant f, round 9). The solid button is always the next
// step, so after a send it is Done; what else can be done to a pending
// transaction is secondary.
// - Just sent, pending STX or SIP-10: Options (the menu above) beside Done.
// - Just sent, pending BTC: the one action it has, Increase fee, beside Done.
// - Just sent, sponsored or settled: Done alone.
// - Opened later from Activity or token details: the secondary alone while
//   pending, no footer once settled. No Done: Back is the exit.
function closeExitFooter({ scenario, entry, onDone }: DetailsFooterOptions) {
  const justSent = entry === 'send';
  const canAct = scenario.status === 'pending' && !scenario.sponsored;
  if (!canAct) return justSent ? <DoneActions onDone={onDone} /> : undefined;
  // The Increase fee and Cancel sheets are not drawn in this area.
  const increase = { label: 'Increase fee', onClick: stayOnPage };
  if (scenario.chain === 'bitcoin')
    return justSent ? (
      <PageActions secondary={increase} primary={{ label: 'Done', onClick: onDone }} />
    ) : (
      <PageActions mode="management" primary={increase} />
    );
  if (!justSent) return <OptionsMenu />;
  return (
    <Grid gridTemplateColumns="repeat(2, minmax(0, 1fr))" gap="space.04" width="100%" minWidth={0}>
      <OptionsMenu />
      <Button fullWidth minWidth={0} minHeight="48px" onClick={onDone}>
        Done
      </Button>
    </Grid>
  );
}

// The details footer depends on how the screen was reached (round 7).
// - Pending: the actions, either way (variant e keeps them under the status).
// - Confirmed or failed, still here after sending: one solid Done that leaves
//   for Home, as #3052 asks.
// - Confirmed or failed, opened from Activity: no footer; Back is the way out.
// - A proposal: its two hand-off actions. It is only ever reached from the send
//   flow, and the header's exit (Back, or the close X of `exit="close"`) leaves it.
function detailsFooter(options: DetailsFooterOptions) {
  const { scenario, placement, entry, exit, onDone, preview } = options;
  if (scenario.proposal)
    return <ProposalFooter scenario={scenario} preview={preview} icons={exit === 'close'} />;
  if (exit === 'close') return closeExitFooter(options);
  if (scenario.status !== 'pending')
    return entry === 'send' ? <DoneActions onDone={onDone} /> : undefined;
  const actions = placement === 'footer' ? pendingActions(scenario) : undefined;
  return actions ? <PageActions {...actions} /> : undefined;
}

interface FooterLayer {
  key: string;
  shown: boolean;
  content: ReactNode;
}

// The footer's states share one grid cell and crossfade, so the footer keeps
// its height through Confirm and again when the transaction confirms.
function FooterLayers({ layers }: { layers: FooterLayer[] }) {
  return (
    <Grid width="100%" minWidth={0}>
      {layers.map(layer => (
        <Box
          key={layer.key}
          className={fadeClass}
          data-shown={layer.shown}
          gridArea="1 / 1"
          minWidth={0}
        >
          {layer.content}
        </Box>
      ))}
    </Grid>
  );
}

// ── Review and details ──────────────────────────────────────────────────────

interface SendScreenProps extends ScreenProps {
  scenario: SendScenario;
  placement: ActionPlacement;
  status: StatusStyle;
  // The stage the screen opens in.
  stage: SendStage;
  // How a details screen was reached. A Review always continues as `send`.
  entry?: DetailsEntry;
  // A Review names the details screen its Confirm leads to.
  leadsTo?: string;
  // Whether the pending transaction of a Review confirms while the screen is
  // open. Defaults to the `?live=1` query; variant f's walkable flow turns it on.
  live?: boolean;
  // Where a Review's Back goes. The stills stay on the page.
  onReviewBack?(): void;
  // Runs when Confirm is pressed, as the change to details starts.
  onConfirm?(): void;
  // Counts scripted presses of Confirm: the Prototype view's flow runner raises
  // it to play the same change a click does.
  confirmRequest?: number;
  onRequestSignature?(): void;
  // How addresses and IDs are laid out; `a` is the look every screen has.
  identifiers?: IdentifierLayout;
  // The header exit and footer of a details screen reached by sending.
  exit?: ExitStyle;
}

// One screen in two stages. Review: the header's task title, the shipped
// exchange callout, the hero with no indicator, the rows To, From, Total spend,
// Fee, Memo, Nonce, one solid action. Details: the same hero and rows with what
// sending added. Status first, then Date, Block and the Transaction ID after
// the Review's rows. On Confirm the stage flips in place and the changes
// animate; then the click-through moves on to the details screen, which is this
// component opened in its second stage. With `?live=1` the screen stays, and
// after a moment the transaction confirms in place. Nothing on the shipped
// Review is editable (fee and nonce are set on the form before it), so no row
// has an edit action.
export function SendScreen({
  frame,
  onNavigate,
  scenario: givenScenario,
  placement,
  status,
  stage: openingStage,
  entry: givenEntry = 'activity',
  leadsTo,
  live: givenLive,
  onReviewBack = stayOnPage,
  onConfirm,
  confirmRequest = 0,
  onRequestSignature,
  identifiers = 'a',
  exit = 'back',
}: SendScreenProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const startsOnReview = openingStage === 'review';
  const entry: DetailsEntry = startsOnReview ? 'send' : givenEntry;
  const [stage, setStage] = useState<SendStage>(openingStage);
  // `?live=1`: the pending transaction of a Review confirms while it is open.
  const [liveConfirmed, setLiveConfirmed] = useState(false);
  const scenario: SendScenario = liveConfirmed
    ? { ...givenScenario, status: 'success' }
    : givenScenario;
  const [title, setTitle] = useState(titleFor(givenScenario, openingStage));
  const [titleHidden, setTitleHidden] = useState(false);
  const [confirmedAt, setConfirmedAt] = useState<number>();
  const isDetails = stage === 'details';
  // The back arrow of a Review stays in the header until it has faded out.
  const [backGone, setBackGone] = useState(false);
  const closes = exit === 'close' && entry === 'send';
  const showsClose = closes && isDetails;
  const { proposal } = scenario;
  const isPending = scenario.status === 'pending';
  const canAct = !proposal && isPending && !scenario.sponsored;
  const isBanner = status === 'banner';
  // The counterparty is the recipient of a send and the sender of a receive;
  // it comes first either way, then the user's own account.
  const received = Boolean(scenario.sender);
  const counterparty = scenario.sender ?? scenario.recipient;
  const counterpartyLabel = received ? 'From' : 'To';
  const ownLabel = received ? 'To' : 'From';
  const stacksCounterparty = identifiers === 'b' || identifiers === 'c';
  const showsCallout = startsOnReview && hasExchangeCallout(scenario);

  // Confirm: the stage flips at once; the title swaps once it has faded out.
  // Then either the click-through moves to the details screen, or (`?live=1`)
  // the transaction confirms in place and the click-through moves on to the
  // screen that state is drawn on.
  useEffect(() => {
    if (confirmedAt === undefined) return;
    const scale = motionScale();
    const settled = (revealMs + settleMs) * scale;
    const live = (givenLive ?? isLiveDemo()) && !givenScenario.proposal;
    const confirmedScreen =
      givenScenario.chain === 'bitcoin' ? 'btc-confirmed-after-send' : 'confirmed-after-send';
    const timers = [
      window.setTimeout(() => {
        setTitle(titleFor(givenScenario, 'details'));
        setTitleHidden(false);
      }, titleFadeMs * scale),
      window.setTimeout(() => setBackGone(true), exitFadeMs * scale),
    ];
    if (live) {
      const confirmsAt = settled + livePendingMs;
      timers.push(
        window.setTimeout(() => {
          setLiveConfirmed(true);
          setTitleHidden(true);
        }, confirmsAt),
        window.setTimeout(
          () => {
            setTitle(titleFor({ ...givenScenario, status: 'success' }, 'details'));
            setTitleHidden(false);
          },
          confirmsAt + titleFadeMs * scale
        ),
        window.setTimeout(() => onNavigate?.(confirmedScreen), confirmsAt + settled)
      );
    } else {
      timers.push(
        window.setTimeout(() => {
          if (leadsTo) onNavigate?.(leadsTo);
        }, settled)
      );
    }
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [confirmedAt, givenLive, givenScenario, leadsTo, onNavigate]);

  function confirm() {
    // The contact sheet has no click-through: its frames stay as end states.
    if (!onNavigate || isDetails) return;
    rootRef.current?.style.setProperty('--sent-motion-scale', String(motionScale()));
    setStage('details');
    setTitleHidden(true);
    setConfirmedAt(Date.now());
    onConfirm?.();
  }

  function pressConfirm() {
    if (!onRequestSignature) return confirm();
    if (onNavigate && !isDetails) onRequestSignature();
  }

  const handledRequest = useRef(confirmRequest);
  const confirmRef = useRef(confirm);
  useEffect(() => {
    confirmRef.current = confirm;
  });
  useEffect(() => {
    if (confirmRequest === handledRequest.current) return;
    handledRequest.current = confirmRequest;
    confirmRef.current();
  }, [confirmRequest]);

  function toActivity() {
    onNavigate?.(closes && !proposal ? 'home' : 'activity');
  }

  const footerOptions = { placement, entry, exit, onDone: toActivity, preview: isBanner };
  const detailsActions = detailsFooter({ ...footerOptions, scenario });
  const close = (
    <PrototypeTarget id="close">
      <IconButton icon={<CloseIcon />} aria-label="Close" onClick={toActivity} />
    </PrototypeTarget>
  );
  // Review has Settings on the right, as shipped (features/container/headers/
  // page.header.tsx L67-69). On Confirm it fades out, and with `exit="close"`
  // the close X fades in over it, where the shipped summary has its close.
  const reviewTrailing = (
    <Grid>
      <Box className={fadeClass} data-shown={!isDetails} gridArea="1 / 1">
        <IconButton icon={<SettingsGearIcon />} aria-label="Settings" />
      </Box>
      {closes ? (
        <Box className={fadeClass} data-shown={isDetails} gridArea="1 / 1">
          {close}
        </Box>
      ) : null}
    </Grid>
  );
  function headerBack() {
    if (!showsClose) return isDetails ? toActivity : onReviewBack;
    return startsOnReview && !backGone ? onReviewBack : undefined;
  }
  const footer = startsOnReview ? (
    <FooterLayers
      layers={[
        {
          key: 'review',
          shown: !isDetails,
          content: (
            <PrototypeTarget id="confirm">
              <PageActions
                primary={{
                  label: proposal ? 'Propose transaction' : 'Confirm and send transaction',
                  onClick: pressConfirm,
                }}
              />
            </PrototypeTarget>
          ),
        },
        {
          key: 'pending',
          shown: isDetails && !liveConfirmed,
          content: detailsFooter({ ...footerOptions, scenario: givenScenario }),
        },
        { key: 'done', shown: liveConfirmed, content: liveConfirmed ? detailsActions : null },
      ]}
    />
  ) : (
    detailsActions
  );

  return (
    <div
      ref={rootRef}
      className={titleClass}
      data-title-hidden={titleHidden}
      data-back-hidden={showsClose}
      data-proto-target="back"
      data-proto-select='[aria-label="Back"]'
    >
      <FramePage
        frame={frame}
        title={title}
        onBack={headerBack()}
        trailing={startsOnReview ? reviewTrailing : (showsClose && close) || undefined}
        customFooter={footer}
      >
        <Stack gap="0">
          {/* The shipped callout, edge to edge above the hero, in the neutral
              variant. It collapses on Confirm, and the hero rises with it. */}
          {showsCallout ? (
            <Reveal open={!isDetails} bleed>
              <Box pb="space.05">
                <Callout variant="default" title={exchangeTitle}>
                  {exchangeBody(scenario.symbol)}
                </Callout>
              </Box>
            </Reveal>
          ) : null}
          <Hero
            avatar={<SendAvatar scenario={scenario} stage={stage} />}
            amount={scenario.amount}
            symbol={scenario.symbol}
            fiat={scenario.fiat ? fiatLine(scenario.fiat) : undefined}
          />
        </Stack>
        <Stack gap="0">
          {isBanner ? (
            <Reveal open={isDetails} bleed>
              <Box pb="space.04">
                <StatusBanner {...bannerFor(scenario)}>
                  {scenario.takingLong ? <TakingLongNote /> : null}
                </StatusBanner>
              </Box>
            </Reveal>
          ) : null}
          <Reveal open={isDetails && !isBanner}>
            <Row>
              <StatusRow
                status={proposal ? 'snapshot' : scenario.status}
                word={statusWord(scenario)}
                meta={statusMeta(scenario)}
                txid={scenario.txid}
              />
              {canAct && placement === 'under-status' ? (
                <InlinePendingActions scenario={scenario} />
              ) : null}
              {/* The shipped reason, with a full stop added. Too long for the row's
                  second line, so it takes the full width under the row. */}
              {!proposal && isPending && scenario.sponsored ? (
                <Box pt="space.02">
                  <HelperText>{sponsoredFeeLocked}.</HelperText>
                </Box>
              ) : null}
              {proposal ? (
                <Box pt="space.02">
                  <HelperText>
                    {proposal.status === 'queued' ? 'Queued behind an active transaction. ' : ''}
                    Co-signers sign in Leather Multisig. It shows in Activity once broadcast.
                  </HelperText>
                </Box>
              ) : null}
            </Row>
          </Reveal>
          <Row>
            {stacksCounterparty ? (
              <IdRow
                label={counterpartyLabel}
                id={counterparty}
                copyLabel="Copy address"
                display="grouped"
              />
            ) : (
              <ValueRow label={counterpartyLabel}>
                <CopyValue value={counterparty} display="grouped" label="Copy address" />
              </ValueRow>
            )}
          </Row>
          <Row>
            {identifiers === 'c' ? (
              <IdRow
                label={ownLabel}
                name={scenario.account.name}
                id={scenario.account.address}
                copyLabel="Copy account address"
                display="grouped"
              />
            ) : (
              <ValueRow label={ownLabel}>
                <styled.span textStyle="label.02" color="ink.text-primary">
                  {scenario.account.name}
                </styled.span>
                <CopyValue
                  value={scenario.account.address}
                  display="short"
                  label="Copy account address"
                />
              </ValueRow>
            )}
          </Row>
          {identifiers === 'c' ? (
            <Box borderTop="default" mb="space.03" data-parties-rule="" />
          ) : null}
          {received ? null : (
            <Row>
              <ReviewRow label="Total spend" value={scenario.total} />
            </Row>
          )}
          <Row>
            <FeeRow scenario={scenario} />
          </Row>
          {scenario.chain === 'stacks' ? (
            <Row>
              <ReviewRow label="Memo" value={scenario.memo ?? 'No memo'} />
            </Row>
          ) : null}
          {scenario.nonce ? (
            <Row>
              <ReviewRow label="Nonce" value={scenario.nonce} />
            </Row>
          ) : null}
          {startsOnReview && scenario.arrivesIn ? (
            <Reveal open={!isDetails}>
              <Row>
                <ReviewRow label="Arrives in" value={scenario.arrivesIn} />
              </Row>
            </Reveal>
          ) : null}
          <Reveal open={isDetails} late>
            {/* The banner states the date, so its variant has no Date row. */}
            {isBanner ? null : (
              <Row>
                <ReviewRow
                  label={proposal ? 'Submitted' : 'Date'}
                  value={proposal ? proposal.submitted : scenario.date}
                />
              </Row>
            )}
            {proposal ? null : (
              <Reveal open={!isPending}>
                <Row>
                  <ReviewRow label="Block" value={confirmedBlock} />
                </Row>
              </Reveal>
            )}
            {scenario.txid ? (
              <Row>
                {identifiers === 'd' ? (
                  <ValueRow label="Transaction ID">
                    <CopyValue value={scenario.txid} display="middle" label="Copy transaction ID" />
                  </ValueRow>
                ) : (
                  <IdRow
                    label="Transaction ID"
                    id={scenario.txid}
                    copyLabel="Copy transaction ID"
                  />
                )}
              </Row>
            ) : null}
            {proposal ? (
              <Row>
                <IdRow label="Proposal ID" id={proposal.id} copyLabel="Copy proposal ID" />
              </Row>
            ) : null}
          </Reveal>
        </Stack>
      </FramePage>
    </div>
  );
}

// ── Swap ────────────────────────────────────────────────────────────────────

// #2775 features/activity-details/activity-details.layout.tsx L72-115: one row
// per asset that moved. Kept for activity with more than one asset; a one-asset
// send has its amount in the hero and no such block.
function BalanceChangeRow({ side, direction }: { side: SwapSide; direction: 'sent' | 'received' }) {
  const received = direction === 'received';
  return (
    <ListItemBox
      variant="plain"
      leading={
        <BlockchainActivityAvatarIcon
          avatar={{ kind: 'single', asset: cryptoAssets[side.asset] }}
          size={rowAvatarSize}
          indicator={
            <BlockchainActivityIndicatorIcon indicator={direction} size={rowIndicatorSize} />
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
  );
}

// #2775 shows "SM179…9HCCR.contract-name" as one link value (L59-62, L205-213).
// At 390px beside a body.02 label that wraps mid-word, so the contract name is
// the link and the deployer address is its caption.
function contractParts(contractId: string) {
  const [address, name] = contractId.split('.');
  return address && name
    ? { name, address: truncateMiddle(address, 5) }
    : { name: truncateMiddle(contractId), address: undefined };
}

// The swap hero's pair, composed here so the received token is the bigger one:
// 40px in front at the bottom right, over the 28px token that was swapped away
// at the top left, with the swap indicator on the corner. The ui package's pair
// (`BlockchainActivityAvatarIcon`, kind 'pair') draws both tokens at one size
// (packages/ui/src/components/avatar/blockchain-activity-avatar-icon.web.tsx
// L35-38, L67-121), so it would need a variant for this. The ring around the
// front token is that component's (2px, ink.background-primary).
function SwapPair({ scenario }: { scenario: SwapScenario }) {
  return (
    <Box position="relative" width="60px" height="48px">
      <Box position="absolute" top="0" left="0">
        <AssetAvatarIcon
          asset={cryptoAssets[scenario.sent.asset]}
          size="sm"
          width="28px"
          height="28px"
        />
      </Box>
      <Box
        position="absolute"
        bottom="-2px"
        right="-2px"
        borderRadius="round"
        border="2px solid"
        borderColor="ink.background-primary"
      >
        <AssetAvatarIcon
          asset={cryptoAssets[scenario.received.asset]}
          size="md"
          width="40px"
          height="40px"
        />
      </Box>
      <IndicatorBadge shown>
        <BlockchainActivityIndicatorIcon indicator="swap" size={heroIndicatorSize} />
      </IndicatorBadge>
    </Box>
  );
}

// The same details screen for an activity type with two assets. The hero amount
// is what the account received; both sides are in "Balance changes", after the
// rows as in the PR. Title wording follows the PR's "Swapped via {protocol}"
// subtitle (blockchain-activity-copy.ts L18-22).
export function SwapDetails({
  frame,
  onNavigate,
  scenario,
  status = 'row',
}: ScreenProps & { scenario: SwapScenario; status?: StatusStyle }) {
  const isBanner = status === 'banner';
  const contract = contractParts(scenario.contractId);
  function toActivity() {
    onNavigate?.('activity');
  }
  return (
    <FramePage
      frame={frame}
      title={`Swapped ${scenario.sent.symbol} to ${scenario.received.symbol}`}
      onBack={toActivity}
    >
      <Hero
        avatar={<SwapPair scenario={scenario} />}
        amount={`+ ${scenario.received.amount}`}
        symbol={scenario.received.symbol}
        fiat={fiatLine(scenario.received.fiat)}
      />
      <Stack gap="0">
        {isBanner ? (
          <Box mx="calc(0px - {spacing.space.05})" pb="space.04">
            <StatusBanner
              tone="confirmed"
              word="Confirmed"
              rest={`on ${scenario.date}`}
              txid={scenario.txid}
            />
          </Box>
        ) : (
          <Row>
            <StatusRow status="success" word="Confirmed" txid={scenario.txid} />
          </Row>
        )}
        <Row>
          <ReviewRow
            label="Contract"
            value={
              <Link
                href={`https://explorer.hiro.so/address/${scenario.contractId}?chain=mainnet`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {contract.name}
                <InlineIcon icon={ExternalLinkIcon} placement="end" />
              </Link>
            }
            caption={contract.address}
          />
        </Row>
        <Row>
          <ReviewRow label="Function" value={scenario.functionName} />
        </Row>
        <Row>
          <ReviewRow label="Protocol" value={scenario.protocol} />
        </Row>
        <Row>
          <ReviewRow label="Fee" value={scenario.fee} caption={scenario.feeFiat} />
        </Row>
        <Row>
          <ReviewRow label="Nonce" value={scenario.nonce} />
        </Row>
        {isBanner ? null : (
          <Row>
            <ReviewRow label="Date" value={scenario.date} />
          </Row>
        )}
        <Row>
          <ReviewRow label="Block" value={scenario.block} />
        </Row>
        <IdRow label="Transaction ID" id={scenario.txid} copyLabel="Copy transaction ID" />
      </Stack>
      <Stack gap="space.01">
        <SectionHeader title="Balance changes" />
        <Stack gap="space.04">
          <BalanceChangeRow side={scenario.received} direction="received" />
          <BalanceChangeRow side={scenario.sent} direction="sent" />
        </Stack>
      </Stack>
    </FramePage>
  );
}
