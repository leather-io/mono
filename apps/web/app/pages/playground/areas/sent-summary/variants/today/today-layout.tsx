import { Box, Flex, styled } from 'leather-styles/jsx';

import { Button, CopyIcon, ExternalLinkIcon } from '@leather.io/ui';
import { truncateMiddle } from '@leather.io/utils';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { AmountDisplay } from '../../../../shared/recipes/amount-display';
import { ReviewDivider, ReviewRow, ReviewSection } from '../../../../shared/recipes/review-sheet';
import { FramePage } from '../../../../shared/recipes/tab-page';
import {
  InlineSheet,
  RecipientAddress,
  TxStatusBadge,
  WaxSeal,
} from '../../shared/extension-parts';
import {
  type ErrorScenario,
  type ProposalFacts,
  type SendScenario,
  fiatLine,
} from '../../shared/fixtures';

// Today's three summaries, recreated from apps/extension/src/app/pages/send/sent-summary/.
// One component per route, as shipped, so the differences between them stay visible.

type Fact = [label: string, value: string];

// stacks-chain-tx-summary.tsx upper-cases the symbol for SIP-10 (L82, and
// `token.toUpperCase()` in the layout L102), so today's sBTC rows read "SBTC".
function upper(value: string, scenario: SendScenario) {
  return value.replace(scenario.symbol, scenario.symbol.toUpperCase());
}

// The metadata rows under Status, per asset:
// STX (stacks-chain-tx-summary.tsx L55-62), sponsored sBTC (L93-100) and a
// regular SIP-10, which gets only Fee, Memo and Nonce (L137-142).
function stacksFacts(scenario: SendScenario): Fact[] {
  const tail: Fact[] = [
    ['Memo', scenario.memo ?? '—'],
    ['Nonce', scenario.nonce ?? ''],
  ];
  if (scenario.asset === 'usdcx') return [['Fee', scenario.fee], ...tail];
  return [
    ['Total spend', upper(scenario.total, scenario)],
    ['Sending', upper(scenario.sending, scenario)],
    ['Fee', upper(scenario.fee, scenario)],
    ...tail,
  ];
}

// btc-sent-summary.tsx L86-92. No Status row, and Fee is the rate
// (formFeeRowValue: "12 sats/vB"), not an amount.
function bitcoinFacts(scenario: SendScenario): Fact[] {
  const facts: Fact[] = [
    ['Total spend', scenario.total],
    ['Sending', scenario.sending],
    ['Fee', scenario.feeRate ?? scenario.fee],
  ];
  return scenario.arrivesIn ? [...facts, ['Arrives in', scenario.arrivesIn]] : facts;
}

// proposal-sent-summary.tsx L80-86: Sending is the raw value and symbol, Fee and
// Memo show when present (a BTC proposal passes no memo; an STX one falls back
// to "No memo"), the ID is truncated 6 + 6 and Status is a fixed string.
function proposalFacts(scenario: SendScenario, proposal: ProposalFacts): Fact[] {
  const memo: Fact[] = scenario.chain === 'stacks' ? [['Memo', scenario.memo ?? 'No memo']] : [];
  return [
    ['Sending', scenario.sending],
    ['Fee', scenario.chain === 'bitcoin' ? (scenario.feeRate ?? scenario.fee) : scenario.fee],
    ...memo,
    ['Proposal ID', truncateMiddle(proposal.id, 6)],
    ['Status', 'Awaiting co-signers'],
  ];
}

function factsFor(scenario: SendScenario) {
  if (scenario.proposal) return proposalFacts(scenario, scenario.proposal);
  return scenario.chain === 'bitcoin' ? bitcoinFacts(scenario) : stacksFacts(scenario);
}

// components/layout/card/components/summary-footer.tsx: two InfoCardBtn, both the
// default solid Button with the icon at the end.
function SummaryFooter() {
  return (
    <>
      <Button iconEnd={ExternalLinkIcon}>View details</Button>
      <Button iconEnd={CopyIcon}>Copy ID</Button>
    </>
  );
}

// PageHeader isSummaryPage (features/container/headers/page.header.tsx L35, L60-66):
// no back arrow, close returns Home. Then TxDone, InfoCardAssetValue, To, a dashed
// separator and the rows.
export function TodaySummary({
  frame,
  onNavigate,
  scenario,
}: ScreenProps & { scenario: SendScenario }) {
  function toHome() {
    onNavigate?.('activity');
  }
  const isProposal = scenario.kind === 'proposal';
  const footer = isProposal
    ? { actions: { primary: { label: 'Done', onClick: toHome } } }
    : { customFooter: <SummaryFooter /> };
  const hasStatus = !isProposal && scenario.chain === 'stacks';
  return (
    <FramePage
      frame={frame}
      title={isProposal ? 'Proposal submitted' : 'Sent'}
      onClose={toHome}
      {...footer}
    >
      <Flex direction="column">
        <WaxSeal />
        <AmountDisplay
          amount={scenario.amount}
          symbol={scenario.symbol}
          fiat={scenario.fiat && scenario.todayFiat ? fiatLine(scenario.fiat) : undefined}
        />
      </Flex>
      <ReviewSection>
        <ReviewRow label="To" value={<RecipientAddress address={scenario.recipient} />} />
      </ReviewSection>
      <ReviewDivider />
      <ReviewSection>
        {hasStatus ? (
          <ReviewRow label="Status" value={<TxStatusBadge scenario={scenario} />} />
        ) : null}
        {factsFor(scenario).map(([label, value]) => (
          <ReviewRow key={label} label={label} value={value} />
        ))}
      </ReviewSection>
    </FramePage>
  );
}

// ── Errors ──────────────────────────────────────────────────────────────────

// BTC sign or broadcast error: the full page at /send/btc/error. Mirrors
// pages/send/broadcast-error/broadcast-error.tsx L29-44 and
// components/broadcast-error.layout.tsx. No header and no buttons: the only way
// out is closing the popup.
export function TodayBitcoinError({ error }: { error: ErrorScenario }) {
  const propose = error.mode === 'propose';
  return (
    <Flex
      direction="column"
      alignItems="center"
      px="space.05"
      my="space.05"
      width="100%"
      maxWidth="pageWidth"
      mx="auto"
      textAlign="center"
      color="ink.text-primary"
    >
      <Box mt="space.05">
        <styled.img
          src="/multisig/illustrations/generic-error.png"
          alt="Unhappy user interface cloud"
          width="106px"
        />
      </Box>
      <styled.span mx="space.05" mt="space.05" textStyle="heading.05">
        {propose
          ? 'There was an error proposing your transaction'
          : 'There was an error broadcasting your transaction'}
      </styled.span>
      <styled.span color="ink.text-subdued" mt="space.04" textStyle="body.02">
        {propose ? 'Unable to propose transaction' : 'Unable to broadcast transaction'}
      </styled.span>
      <Box
        bg="ink.component-background-default"
        borderRadius="sm"
        mt="space.05"
        mx="space.05"
        p="space.04"
        textAlign="left"
        textStyle="code"
        fontSize="10px"
        wordBreak="break-all"
      >
        {error.raw ?? 'Unknown error response'}
      </Box>
    </Flex>
  );
}

function sheetCopy(error: ErrorScenario) {
  if (error.mode === 'unknown')
    return {
      title: 'Transaction status unknown',
      body: 'Your transaction may have been sent. Check your activity before trying again.',
    };
  const action = error.mode === 'propose' ? 'propose' : 'broadcast';
  const reason = error.raw ? ` because of the error: ${error.raw.toLowerCase()}` : '';
  return {
    title: `Unable to ${action} transaction`,
    body: `Your transaction failed to ${action}${reason}`,
  };
}

// Stacks broadcast or propose error, and the sponsored unknown outcome: a sheet
// over the send form. Mirrors
// components/broadcast-error-dialog/broadcast-error-dialog.tsx L30-70. Close
// lands on the form (Home for the unknown outcome); there is no retry.
export function TodayStacksErrorSheet({
  frame,
  onNavigate,
  error,
}: ScreenProps & { error: ErrorScenario }) {
  const copy = sheetCopy(error);
  function close() {
    if (error.mode === 'unknown') onNavigate?.('activity');
  }
  return (
    <InlineSheet
      frame={frame}
      onClose={close}
      footer={
        <Button fullWidth onClick={close}>
          Close
        </Button>
      }
    >
      <Flex
        direction="column"
        justifyContent="center"
        mx="space.06"
        mb="space.02"
        textAlign="center"
        minHeight="180px"
        color="ink.text-primary"
      >
        <styled.img
          src="/multisig/illustrations/generic-error.png"
          width="106px"
          height="72px"
          m="0 auto"
          alt=""
        />
        <styled.h1 mt="space.05" textStyle="heading.05">
          {copy.title}
        </styled.h1>
        <styled.span mt="space.03" px="space.04" textStyle="body.01">
          {copy.body}
        </styled.span>
      </Flex>
    </InlineSheet>
  );
}
