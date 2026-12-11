import { Stack } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { AmountDisplay } from '../../../../shared/recipes/amount-display';
import { HelperText } from '../../../../shared/recipes/inline-info';
import { ReviewDivider, ReviewRow, ReviewSection } from '../../../../shared/recipes/review-sheet';
import { FramePage } from '../../../../shared/recipes/tab-page';
import { AssetIcon, RecipientAddress, TxStatusBadge } from '../../shared/extension-parts';
import { CopyRow, FeeRow } from '../../shared/facts';
import {
  type SendScenario,
  failureLabel,
  fiatLine,
  signatureCount,
  stayOnPage,
} from '../../shared/fixtures';
import { HandOff, handOffNote } from '../../shared/hand-off';

// Variant a: one Sent summary. One layout and one row order for
// /sent/btc/:txId, /sent/:symbol/:txid and /sent/proposal; a fact an asset does
// not have is left out, never moved.
//
//   hero (token icon, amount, fiat)
//   Status · To
//   Sending · Fee · Total spend
//   Memo · Nonce (Stacks) / Arrives in (BTC) · Transaction ID or Proposal ID

function StatusRow({ scenario }: { scenario: SendScenario }) {
  const { proposal } = scenario;
  // The propose response carries `status` and `signatures`; the local policy
  // record holds the threshold. Today the row is a fixed "Awaiting co-signers".
  if (proposal)
    return proposal.status === 'queued' ? (
      <ReviewRow label="Status" value="Queued" caption="Behind an active transaction" />
    ) : (
      <ReviewRow label="Status" value="Awaiting co-signers" caption={signatureCount(proposal)} />
    );
  return (
    <ReviewRow
      label="Status"
      value={<TxStatusBadge scenario={scenario} readable />}
      caption={scenario.failureStatus ? failureLabel(scenario.failureStatus) : undefined}
    />
  );
}

function DetailRows({ scenario }: { scenario: SendScenario }) {
  const { proposal } = scenario;
  return (
    <ReviewSection>
      {scenario.memo ? <ReviewRow label="Memo" value={scenario.memo} /> : null}
      {scenario.nonce ? <ReviewRow label="Nonce" value={scenario.nonce} /> : null}
      {scenario.arrivesIn && scenario.status === 'pending' ? (
        <ReviewRow label="Arrives in" value={scenario.arrivesIn} />
      ) : null}
      {proposal ? (
        <CopyRow label="Proposal ID" id={proposal.id} full copyLabel="Copy proposal ID" />
      ) : null}
      {scenario.txid ? (
        <CopyRow label="Transaction ID" id={scenario.txid} copyLabel="Copy transaction ID" />
      ) : null}
    </ReviewSection>
  );
}

export function SentSummary({
  frame,
  onNavigate,
  scenario,
}: ScreenProps & { scenario: SendScenario }) {
  function toHome() {
    onNavigate?.('activity');
  }
  const isProposal = scenario.kind === 'proposal';
  // Done is the one solid action and returns Home on all three routes (#3052).
  // The proposal footer stacks the hand-off above it: two buttons side by side
  // cannot hold "View in Leather Multisig" at 390px.
  const footer = isProposal
    ? {
        customFooter: (
          <Stack gap="space.03" width="100%" minWidth={0}>
            <HandOff scenario={scenario} variant="outline" />
            <Button fullWidth onClick={toHome}>
              Done
            </Button>
          </Stack>
        ),
      }
    : {
        actions: {
          // The Playground does not leave the page for the explorer.
          secondary: { label: 'View in explorer', onClick: stayOnPage },
          primary: { label: 'Done', onClick: toHome },
        },
      };
  return (
    <FramePage
      frame={frame}
      title={isProposal ? 'Proposal submitted' : 'Sent'}
      onClose={toHome}
      {...footer}
    >
      <Stack gap="0" alignItems="center" pt="space.03">
        <AssetIcon asset={scenario.asset} />
        <AmountDisplay
          amount={scenario.amount}
          symbol={scenario.symbol}
          fiat={scenario.fiat ? fiatLine(scenario.fiat) : undefined}
          inset="tight"
        />
      </Stack>
      <ReviewSection>
        <StatusRow scenario={scenario} />
        <ReviewRow label="To" value={<RecipientAddress address={scenario.recipient} />} />
      </ReviewSection>
      {isProposal ? <HelperText>{handOffNote}</HelperText> : null}
      <ReviewDivider />
      <ReviewSection>
        <ReviewRow label="Sending" value={scenario.sending} />
        <FeeRow scenario={scenario} />
        <ReviewRow label="Total spend" value={scenario.total} />
      </ReviewSection>
      <ReviewDivider />
      <DetailRows scenario={scenario} />
    </FramePage>
  );
}
