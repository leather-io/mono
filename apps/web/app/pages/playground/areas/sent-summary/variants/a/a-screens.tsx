import type { ComponentType } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { errorScreen } from '../../shared/error-screens';
import { type ScenarioId, type ScreenId, scenarios } from '../../shared/fixtures';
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
import { todayScreens } from '../today/today-screens';
import { SentSummary } from './a-layout';

// Variant a: a dedicated end screen stays, with one layout for all three routes.
// The Ledger step and Activity are kept exactly as today.

function summary(id: ScenarioId) {
  return function SummaryScreen(props: ScreenProps) {
    return <SentSummary {...props} scenario={scenarios[id]} />;
  };
}

export const aScreens: Record<ScreenId, ComponentType<ScreenProps>> = {
  ...flowNotDrawnScreens,
  'btc-confirmed': BtcConfirmedNotDrawnScreen,
  'btc-confirmed-after-send': BtcConfirmedNotDrawnScreen,
  review: ReviewScreen,
  'review-btc': BtcReviewScreen,
  'review-vault': VaultReviewScreen,
  'stx-stuck': StuckNotDrawnScreen,
  'confirmed-after-send': AfterSendNotDrawnScreen,
  btc: summary('btc'),
  stx: summary('stx'),
  sip10: summary('sip10'),
  'sbtc-sponsored': summary('sbtc-sponsored'),
  ledger: LedgerApproveScreen,
  'ledger-rejected': LedgerRejectedScreen,
  confirmed: summary('confirmed'),
  failed: summary('failed'),
  'error-btc': errorScreen('error-btc'),
  'error-stx': errorScreen('error-stx'),
  'status-unknown': errorScreen('status-unknown'),
  proposal: summary('proposal'),
  'proposal-queued': summary('proposal-queued'),
  'proposal-btc': summary('proposal-btc'),
  'proposal-error': errorScreen('proposal-error'),
  activity: todayScreens.activity,
  swap: swapNotDrawn(
    'Variant a keeps Activity as today: a swap row opens the block explorer. It did not draw a details screen.'
  ),
};
