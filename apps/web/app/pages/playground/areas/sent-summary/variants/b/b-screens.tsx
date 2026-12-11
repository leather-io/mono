import { type ComponentType, useEffect } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { errorScreen } from '../../shared/error-screens';
import { ActivityRows, HomeActivityLayout } from '../../shared/extension-parts';
import { type ScenarioId, type ScreenId, activity, scenarios } from '../../shared/fixtures';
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
  swapNotDrawn,
} from '../../shared/swap-placeholder';
import {
  type DetailsEntry,
  ProposalDetails,
  TransactionDetails,
  setOpenedFromActivity,
} from './b-layout';

// Variant b: land on transaction details. The Ledger step and the error screens
// are variant a's; an error happens before a transaction exists.

function details(id: ScenarioId, entry: DetailsEntry) {
  return function DetailsScreen(props: ScreenProps) {
    return (
      <TransactionDetails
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

// The pending row opens transaction details instead of the block explorer, and
// its Options menu moves into that screen. A vault account's Activity does not
// change: proposals are not listed here (#3000).
function ActivityScreen({ frame, onNavigate }: ScreenProps) {
  useEffect(() => {
    return () => setOpenedFromActivity(false);
  }, []);
  return (
    <HomeActivityLayout frame={frame}>
      <ActivityRows
        items={activity}
        showRowActions={false}
        onOpenPending={() => onNavigate?.('stx')}
        onPressPending={() => setOpenedFromActivity(Boolean(onNavigate))}
      />
    </HomeActivityLayout>
  );
}

export const bScreens: Record<ScreenId, ComponentType<ScreenProps>> = {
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
  swap: swapNotDrawn(
    'Variant b drew its details screen for sends only. See variants d and e for a swap.'
  ),
};
