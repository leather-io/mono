import { type ComponentType, useEffect } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { errorScreen } from '../../shared/error-screens';
import { ActivityRows, HomeActivityLayout } from '../../shared/extension-parts';
import { type ScenarioId, type ScreenId, activity, scenarios, swap } from '../../shared/fixtures';
import {
  LedgerApproveScreen,
  LedgerRejectedScreen,
  ReviewScreen,
} from '../../shared/ledger-screens';
import { BtcReviewScreen, VaultReviewScreen } from '../../shared/review-screens';
import {
  AfterSendNotDrawnScreen,
  BtcConfirmedNotDrawnScreen,
  StuckNotDrawnScreen,
  flowNotDrawnScreens,
} from '../../shared/swap-placeholder';
import {
  ActivityDetails,
  type DetailsEntry,
  ProposalDetails,
  SwapDetails,
  setOpenedFromActivity,
} from './c-layout';

// Variant c: land on the activity details screen from open PR #2775. The PR does
// not touch the Ledger step or the error screens, so those are the shared
// screens variant b uses.

function details(id: ScenarioId, entry: DetailsEntry) {
  return function DetailsScreen(props: ScreenProps) {
    return (
      <ActivityDetails
        {...props}
        scenario={scenarios[id]}
        entry={entry}
        followsActivity={id === 'stx'}
      />
    );
  };
}

function proposal(id: ScenarioId) {
  return function ProposalScreen(props: ScreenProps) {
    return <ProposalDetails {...props} scenario={scenarios[id]} />;
  };
}

// #2775 features/activity-list/components/activity-row.tsx L57-61, L94: every
// row opens /activity/:chain/:txid instead of the block explorer. The row keeps
// its action (L85-90): the Options menu on a pending Stacks send, Increase fee
// on a pending BTC send, so the pending actions are in two places.
function ActivityScreen({ frame, onNavigate }: ScreenProps) {
  useEffect(() => {
    return () => setOpenedFromActivity(false);
  }, []);
  return (
    <HomeActivityLayout frame={frame}>
      <ActivityRows
        items={activity}
        showRowActions
        onOpenPending={() => onNavigate?.('stx')}
        onPressPending={() => setOpenedFromActivity(Boolean(onNavigate))}
      />
    </HomeActivityLayout>
  );
}

function SwapScreen(props: ScreenProps) {
  return <SwapDetails {...props} scenario={swap} />;
}

export const cScreens: Record<ScreenId, ComponentType<ScreenProps>> = {
  ...flowNotDrawnScreens,
  'btc-confirmed': BtcConfirmedNotDrawnScreen,
  'btc-confirmed-after-send': BtcConfirmedNotDrawnScreen,
  review: ReviewScreen,
  'review-btc': BtcReviewScreen,
  'review-vault': VaultReviewScreen,
  'stx-stuck': StuckNotDrawnScreen,
  'confirmed-after-send': AfterSendNotDrawnScreen,
  btc: details('btc', 'confirm'),
  stx: details('stx', 'confirm'),
  sip10: details('sip10', 'confirm'),
  'sbtc-sponsored': details('sbtc-sponsored', 'confirm'),
  ledger: LedgerApproveScreen,
  'ledger-rejected': LedgerRejectedScreen,
  confirmed: details('confirmed', 'activity'),
  failed: details('failed', 'activity'),
  'error-btc': errorScreen('error-btc'),
  'error-stx': errorScreen('error-stx'),
  'status-unknown': errorScreen('status-unknown'),
  proposal: proposal('proposal'),
  'proposal-queued': proposal('proposal-queued'),
  'proposal-btc': proposal('proposal-btc'),
  'proposal-error': errorScreen('proposal-error'),
  activity: ActivityScreen,
  swap: SwapScreen,
};
