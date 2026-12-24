import type { ComponentType } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { ActivityRows, HomeActivityLayout } from '../../shared/extension-parts';
import {
  type ErrorId,
  type ScenarioId,
  type ScreenId,
  activity,
  errors,
  scenarios,
} from '../../shared/fixtures';
import {
  LedgerApproveScreen,
  LedgerRejectedScreen,
  ReviewScreen,
} from '../../shared/ledger-screens';
import { BtcReviewScreen, VaultReviewScreen } from '../../shared/review-screens';
import {
  BtcConfirmedNotDrawnScreen,
  StuckNotDrawnScreen,
  flowNotDrawnScreens,
  swapNotDrawn,
} from '../../shared/swap-placeholder';
import { todayFlowScreens } from '../f/f-flow';
import { TodayBitcoinError, TodayStacksErrorSheet, TodaySummary } from './today-layout';

// Today, recreated from the extension source at edefd20e5. Every screen cites
// the file it mirrors in today-layout.tsx and ../../shared/.

function summary(id: ScenarioId) {
  return function SummaryScreen(props: ScreenProps) {
    return <TodaySummary {...props} scenario={scenarios[id]} />;
  };
}

function errorSheet(id: ErrorId) {
  return function ErrorSheetScreen(props: ScreenProps) {
    return <TodayStacksErrorSheet {...props} error={errors[id]} />;
  };
}

function BitcoinErrorScreen() {
  return <TodayBitcoinError error={errors['error-btc']} />;
}

// features/activity-list: the just-sent transaction as a pending row, once the
// feed returns it (polled every 15s, no optimistic row). The row opens the block
// explorer; its actions sit in the Options menu.
function ActivityScreen({ frame }: ScreenProps) {
  return (
    <HomeActivityLayout frame={frame}>
      <ActivityRows items={activity} showRowActions />
    </HomeActivityLayout>
  );
}

export const todayScreens: Record<ScreenId, ComponentType<ScreenProps>> = {
  ...flowNotDrawnScreens,
  ...todayFlowScreens,
  'btc-confirmed': BtcConfirmedNotDrawnScreen,
  'btc-confirmed-after-send': BtcConfirmedNotDrawnScreen,
  review: ReviewScreen,
  'review-btc': BtcReviewScreen,
  'review-vault': VaultReviewScreen,
  'stx-stuck': StuckNotDrawnScreen,
  'confirmed-after-send': summary('confirmed'),
  btc: summary('btc'),
  stx: summary('stx'),
  sip10: summary('sip10'),
  'sbtc-sponsored': summary('sbtc-sponsored'),
  ledger: LedgerApproveScreen,
  'ledger-rejected': LedgerRejectedScreen,
  confirmed: summary('confirmed'),
  failed: summary('failed'),
  'error-btc': BitcoinErrorScreen,
  'error-stx': errorSheet('error-stx'),
  'status-unknown': errorSheet('status-unknown'),
  proposal: summary('proposal'),
  'proposal-queued': summary('proposal-queued'),
  'proposal-btc': summary('proposal-btc'),
  'proposal-error': errorSheet('proposal-error'),
  activity: ActivityScreen,
  swap: swapNotDrawn(
    'Today a swap row on Activity opens the block explorer in a new tab. The extension has no details screen.'
  ),
};
