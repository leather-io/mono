import type { ComponentType } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { type ScreenId, scenarios } from '../../shared/fixtures';
import { SendScreen } from '../d/d-layout';
import { detailsScreens } from '../d/d-screens';
import { addressLayoutScreens } from './f-address-layouts';
import { flowScreens } from './f-flow';

// Variant f: variant d's screens (actions in the footer) with the Status row
// replaced by a status banner (../d/d-layout.tsx; the two differ in that one
// argument), plus the walkable send flow and the shipped screens around it
// (./f-flow.tsx), which only this variant draws.
// The propose Review of a Bitcoin vault, in this variant's treatment. Its
// Confirm plays into `proposal-btc`.
function VaultBtcReview(props: ScreenProps) {
  return (
    <SendScreen
      {...props}
      scenario={scenarios['proposal-btc']}
      placement="footer"
      status="banner"
      stage="review"
      exit="close"
      leadsTo="proposal-btc"
    />
  );
}

export const fScreens: Record<ScreenId, ComponentType<ScreenProps>> = {
  ...detailsScreens('footer', 'banner', 'close'),
  ...flowScreens,
  ...addressLayoutScreens,
  'review-vault-btc': VaultBtcReview,
};
