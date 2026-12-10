import type { ComponentType } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { errorScreen } from '../../shared/error-screens';
import { ActivityRows, HomeActivityLayout } from '../../shared/extension-parts';
import { type ScenarioId, type ScreenId, activity, scenarios, swap } from '../../shared/fixtures';
import { LedgerApproveScreen, LedgerRejectedFooterScreen } from '../../shared/ledger-screens';
import { StuckNotDrawnScreen, flowNotDrawnScreens } from '../../shared/swap-placeholder';
import {
  type ActionPlacement,
  type DetailsEntry,
  SendScreen,
  type SendStage,
  type StatusStyle,
  SwapDetails,
} from './d-layout';

// Variants d and e: #2775's activity details and the Review that leads into it,
// drawn as one screen in two stages. One set of screens, built for a placement
// of the pending actions: `footer` here, `under-status` in variant e. The error
// screens are the shared ones variants a, b and c use; the Ledger sheet opens
// over this variant's Review and its rejected step has Close in the footer.

interface SendOptions {
  placement: ActionPlacement;
  status: StatusStyle;
  stage: SendStage;
  entry?: DetailsEntry;
  // A Review names the details screen its Confirm plays into.
  leadsTo?: ScreenId;
}

function send(id: ScenarioId, { placement, status, stage, entry, leadsTo }: SendOptions) {
  return function SendStageScreen(props: ScreenProps) {
    return (
      <SendScreen
        {...props}
        scenario={scenarios[id]}
        placement={placement}
        status={status}
        stage={stage}
        entry={entry}
        leadsTo={leadsTo}
      />
    );
  };
}

// As #2775: every row opens details instead of the block explorer. The pending
// actions live on the details screen only, so the row's Options menu is gone
// (the PR keeps it; see NOTES.md).
function ActivityScreen({ frame, onNavigate }: ScreenProps) {
  return (
    <HomeActivityLayout frame={frame}>
      <ActivityRows
        items={activity}
        showRowActions={false}
        onOpenPending={() => onNavigate?.('stx')}
      />
    </HomeActivityLayout>
  );
}

// `status`: D's Status row (variants d and e) or the status banner (variant f).
export function detailsScreens(
  placement: ActionPlacement,
  status: StatusStyle = 'row'
): Record<ScreenId, ComponentType<ScreenProps>> {
  function SwapScreen(props: ScreenProps) {
    return <SwapDetails {...props} scenario={swap} status={status} />;
  }
  function review(id: ScenarioId, leadsTo: ScreenId) {
    return send(id, { placement, status, stage: 'review', leadsTo });
  }
  function details(id: ScenarioId) {
    return send(id, { placement, status, stage: 'details' });
  }
  const StxReview = review('stx', 'stx');
  // The Ledger sheet opens over the Review the user confirmed on. Drawn without
  // the click-through, so the Review under the sheet stays still.
  function LedgerApprove({ frame, theme }: ScreenProps) {
    return (
      <LedgerApproveScreen
        frame={frame}
        theme={theme}
        underlay={<StxReview frame={frame} theme={theme} />}
      />
    );
  }
  function LedgerRejected({ frame, theme }: ScreenProps) {
    return (
      <LedgerRejectedFooterScreen
        frame={frame}
        theme={theme}
        underlay={<StxReview frame={frame} theme={theme} />}
      />
    );
  }
  return {
    ...flowNotDrawnScreens,
    'btc-confirmed': details('btc-confirmed'),
    'btc-confirmed-after-send': send('btc-confirmed', {
      placement,
      status,
      stage: 'details',
      entry: 'send',
    }),
    review: StxReview,
    'review-btc': review('btc', 'btc'),
    'review-vault': review('proposal', 'proposal'),
    // The banner has a state for it; the Status row variants do not draw it.
    'stx-stuck': status === 'banner' ? details('stx-stuck') : StuckNotDrawnScreen,
    btc: details('btc'),
    stx: details('stx'),
    sip10: details('sip10'),
    'sbtc-sponsored': details('sbtc-sponsored'),
    ledger: LedgerApprove,
    'ledger-rejected': LedgerRejected,
    // Opened from Activity: no footer. The same transaction, still open after
    // sending, gets Done.
    confirmed: details('confirmed'),
    'confirmed-after-send': send('confirmed', {
      placement,
      status,
      stage: 'details',
      entry: 'send',
    }),
    failed: details('failed'),
    'error-btc': errorScreen('error-btc'),
    'error-stx': errorScreen('error-stx'),
    'status-unknown': errorScreen('status-unknown'),
    proposal: details('proposal'),
    'proposal-queued': details('proposal-queued'),
    'proposal-btc': details('proposal-btc'),
    'proposal-error': errorScreen('proposal-error'),
    activity: ActivityScreen,
    swap: SwapScreen,
  };
}

export const dScreens = detailsScreens('footer');
