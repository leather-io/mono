import { type ReactNode, useState } from 'react';

import { Grid, HStack, Stack, styled } from 'leather-styles/jsx';

import {
  BlockchainActivityIndicatorIcon,
  Button,
  CheckmarkCircleIcon,
  ErrorCircleIcon,
  Spinner,
} from '@leather.io/ui';
import { truncateMiddle } from '@leather.io/utils';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { AmountDisplay } from '../../../../shared/recipes/amount-display';
import { HelperText } from '../../../../shared/recipes/inline-info';
import { ReviewRow, ReviewSection } from '../../../../shared/recipes/review-sheet';
import { SectionHeader } from '../../../../shared/recipes/section-header';
import { FramePage } from '../../../../shared/recipes/tab-page';
import { AssetIcon, InlineToast, RecipientAddress } from '../../shared/extension-parts';
import { CopyRow, FeeRow } from '../../shared/facts';
import {
  type SendScenario,
  failureLabel,
  fiatLine,
  sponsoredFeeLocked,
  stayOnPage,
} from '../../shared/fixtures';
import { HandOff } from '../../shared/hand-off';

// Variant b: no dedicated end screen. After Confirm the user lands on a
// transaction details screen, the same one an Activity row opens. Field
// vocabulary follows the web app's VaultActivityDetail
// (apps/web/app/pages/multisig/components/vault-activity-detail.tsx L148-216):
// To, From, Amount, Fee, Memo, Nonce, Broadcast date, Network, Transaction ID.

// How the screen was reached: right after Confirm (a toast, close, Done) or from
// an Activity row (back to Activity).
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

function indicatorFor(scenario: SendScenario) {
  if (scenario.status === 'failed') return 'failed';
  if (scenario.status === 'pending' || scenario.proposal) return 'pending';
  return 'sent';
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack gap="space.01">
      <SectionHeader title={title} />
      <ReviewSection>{children}</ReviewSection>
    </Stack>
  );
}

function StatusMark({ scenario }: { scenario: SendScenario }) {
  if (scenario.status === 'pending') return <Spinner color="ink.text-secondary" />;
  if (scenario.status === 'failed') return <ErrorCircleIcon color="red.action-primary-default" />;
  return <CheckmarkCircleIcon color="green.action-primary-default" />;
}

// The shipped status words (features/tx-status-badge/tx-status-badge.tsx), with
// "Failed" in place of the raw API status, which becomes the supporting line.
function statusCopy(scenario: SendScenario) {
  if (scenario.status === 'pending')
    return {
      title: 'In mempool',
      support: scenario.arrivesIn ? `Arrives in ${scenario.arrivesIn}` : undefined,
    };
  if (scenario.status === 'failed')
    return {
      title: 'Failed',
      support: scenario.failureStatus ? failureLabel(scenario.failureStatus) : undefined,
    };
  return { title: 'Confirmed', support: undefined };
}

// Increase fee and Cancel transaction leave the Activity row's Options menu
// (components/stacks-transaction-item/stacks-transaction-action-menu.tsx) and
// the BTC row's Increase fee button, and open the same sheets from here. Cancel
// is the quieter of the two. A sponsored send has neither; the shipped reason is
// shown in their place.
function PendingActions({ scenario }: { scenario: SendScenario }) {
  if (scenario.sponsored) return <HelperText>{sponsoredFeeLocked}.</HelperText>;
  const isStacks = scenario.chain === 'stacks';
  return (
    <Grid
      gridTemplateColumns={isStacks ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)'}
      gap="space.02"
    >
      {isStacks ? (
        <Button variant="ghost" size="md" fullWidth minWidth={0}>
          Cancel transaction
        </Button>
      ) : null}
      <Button variant="outline" size="md" fullWidth minWidth={0}>
        Increase fee
      </Button>
    </Grid>
  );
}

// One block directly under the amount for every state: the status, a supporting
// line where the data exists (the BTC arrival estimate; the raw reason of a
// failure; nothing for a pending Stacks transaction, which has no estimate), and
// while pending the actions on this transaction. Status title and supporting
// line form one text column beside the indicator (i-need-to.md "Fees and
// transaction status").
function StatusBlock({ scenario }: { scenario: SendScenario }) {
  const copy = statusCopy(scenario);
  return (
    <Stack gap="space.04" p="space.04" bg="ink.background-secondary" borderRadius="md">
      <HStack gap="space.03" alignItems="center">
        <StatusMark scenario={scenario} />
        <Stack gap="space.00" minWidth={0}>
          <styled.span textStyle="label.02" color="ink.text-primary">
            {copy.title}
          </styled.span>
          {copy.support ? (
            <styled.span textStyle="caption.01" color="ink.text-secondary">
              {copy.support}
            </styled.span>
          ) : null}
        </Stack>
      </HStack>
      {scenario.status === 'pending' ? <PendingActions scenario={scenario} /> : null}
    </Stack>
  );
}

function Hero({ scenario }: { scenario: SendScenario }) {
  return (
    <Stack gap="0" alignItems="center" pt="space.03">
      <AssetIcon
        asset={scenario.asset}
        indicator={<BlockchainActivityIndicatorIcon indicator={indicatorFor(scenario)} size={16} />}
      />
      <AmountDisplay
        amount={`− ${scenario.amount}`}
        symbol={scenario.symbol}
        fiat={scenario.fiat ? fiatLine(scenario.fiat) : undefined}
        inset="tight"
      />
    </Stack>
  );
}

function TransferGroup({ scenario }: { scenario: SendScenario }) {
  return (
    <Group title="Transfer">
      <ReviewRow label="To" value={<RecipientAddress address={scenario.recipient} />} />
      <ReviewRow
        label="From"
        value={scenario.account.name}
        caption={truncateMiddle(scenario.account.address, 5)}
      />
    </Group>
  );
}

function AmountGroup({ scenario }: { scenario: SendScenario }) {
  return (
    <Group title="Breakdown">
      <ReviewRow label="Amount" value={scenario.sending} caption={scenario.fiat} />
      <FeeRow scenario={scenario} />
      <ReviewRow label="Total" value={scenario.total} />
    </Group>
  );
}

interface TransactionDetailsProps extends ScreenProps {
  scenario: SendScenario;
  entry: DetailsEntry;
  // The pending STX send is the row drawn on Activity.
  followsActivity?: boolean;
}

export function TransactionDetails({
  frame,
  onNavigate,
  scenario,
  entry: initialEntry,
  followsActivity = false,
}: TransactionDetailsProps) {
  const entry = useEntry(initialEntry, followsActivity);
  const [toastOpen, setToastOpen] = useState(entry === 'confirm');
  function toActivity() {
    onNavigate?.('activity');
  }
  // The Playground does not leave the page for the explorer.
  const explorer = { label: 'View in explorer', onClick: stayOnPage };
  return (
    <FramePage
      frame={frame}
      title="Transaction details"
      onBack={entry === 'activity' ? toActivity : undefined}
      onClose={entry === 'confirm' ? toActivity : undefined}
      actions={
        entry === 'confirm'
          ? { secondary: explorer, primary: { label: 'Done', onClick: toActivity } }
          : { mode: 'management', primary: explorer }
      }
    >
      {toastOpen ? (
        <InlineToast message="Transaction sent" onDismiss={() => setToastOpen(false)} />
      ) : null}
      <Hero scenario={scenario} />
      <StatusBlock scenario={scenario} />
      <TransferGroup scenario={scenario} />
      <AmountGroup scenario={scenario} />
      <Group title="Details">
        {scenario.memo ? <ReviewRow label="Memo" value={scenario.memo} /> : null}
        {scenario.nonce ? <ReviewRow label="Nonce" value={scenario.nonce} /> : null}
        <ReviewRow label="Broadcast date" value={scenario.date} />
        <ReviewRow label="Network" value={scenario.network} />
        {scenario.txid ? (
          <CopyRow label="Transaction ID" id={scenario.txid} copyLabel="Copy transaction ID" />
        ) : null}
      </Group>
    </FramePage>
  );
}

// A vault send is a different story. No transaction is broadcast yet and the
// extension has no read path for proposals, so this is a snapshot of the propose
// response: status and signatures are labelled "when submitted", there are no
// pending actions, and the hand-off to Leather Multisig is the next step. It is
// reached once, after Propose; nothing in Activity opens it later. That is why
// its confirmation is a notice that stays, not the toast a transaction gets.
export function ProposalDetails({
  frame,
  onNavigate,
  scenario,
}: ScreenProps & { scenario: SendScenario }) {
  function toHome() {
    onNavigate?.('activity');
  }
  const { proposal } = scenario;
  if (!proposal) return null;
  const queued = proposal.status === 'queued';
  return (
    <FramePage
      frame={frame}
      title="Proposal details"
      onClose={toHome}
      notice={{
        variant: 'success',
        message:
          'Proposal submitted. It shows in Activity once co-signers sign and broadcast it in Leather Multisig.',
      }}
      customFooter={<HandOff scenario={scenario} variant="solid" />}
    >
      <Hero scenario={scenario} />
      <Group title="When submitted">
        <ReviewRow
          label="Status"
          value={queued ? 'Queued' : 'Awaiting co-signers'}
          caption={queued ? 'Behind an active transaction' : undefined}
        />
        <ReviewRow label="Signatures" value={`${proposal.signed} of ${proposal.threshold}`} />
        <ReviewRow label="Submitted" value={proposal.submitted} />
      </Group>
      <TransferGroup scenario={scenario} />
      <AmountGroup scenario={scenario} />
      <Group title="Details">
        {scenario.memo ? <ReviewRow label="Memo" value={scenario.memo} /> : null}
        <ReviewRow label="Network" value={scenario.network} />
        <CopyRow label="Proposal ID" id={proposal.id} full copyLabel="Copy proposal ID" />
      </Group>
    </FramePage>
  );
}
