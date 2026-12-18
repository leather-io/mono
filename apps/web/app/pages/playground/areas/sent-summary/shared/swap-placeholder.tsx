import type { ComponentType } from 'react';

import type { ScreenProps } from '../../../shared/exploration/exploration-config';
import { ScreenPlaceholder } from '../../../shared/exploration/screen-placeholder';
import type { FlowScreenId } from './fixtures';

// The `swap` screen exists for the details concepts (c, d, e). Today and the
// concepts that did not draw a swap show the template's placeholder with the
// reason, so every variant's `screens` record stays complete.
export function swapNotDrawn(note: string) {
  return function SwapNotDrawnScreen() {
    return <ScreenPlaceholder title="Swap details: not drawn" note={note} />;
  };
}

// The `stx-stuck` screen exists for variant f's status banner. Nothing else
// draws it: the extension has no "taking long" state today.
export function StuckNotDrawnScreen() {
  return (
    <ScreenPlaceholder
      title="Pending, taking long: not drawn"
      note="The extension has no such state today. Variant f draws what its status banner would say."
    />
  );
}

// The `confirmed-after-send` screen exists for variants d, e and f, whose
// details footer depends on how the screen was reached.
export function AfterSendNotDrawnScreen() {
  return (
    <ScreenPlaceholder
      title="Confirmed, still open after sending: not drawn"
      note="Here the screen does not depend on how it was reached. See STX confirmed."
    />
  );
}

// The walkable send prototype and the shipped screens around it (Home · Tokens,
// the Transfer sheet, choose asset, the send forms, the BTC fee choice, token
// details) are drawn for variant f, the chosen direction. Every other variant
// shows the template's placeholder for them.
function FlowNotDrawnScreen() {
  return (
    <ScreenPlaceholder
      title="Walkable flow: not drawn"
      note="Only variant F, the chosen direction, draws the send flow from Home to Done."
    />
  );
}

export const flowNotDrawnScreens: Record<FlowScreenId, ComponentType<ScreenProps>> = {
  flow: FlowNotDrawnScreen,
  home: FlowNotDrawnScreen,
  transfer: FlowNotDrawnScreen,
  'choose-asset': FlowNotDrawnScreen,
  'form-stx': FlowNotDrawnScreen,
  'form-btc': FlowNotDrawnScreen,
  'fee-btc': FlowNotDrawnScreen,
  'token-stx': FlowNotDrawnScreen,
  'token-btc': FlowNotDrawnScreen,
  accounts: FlowNotDrawnScreen,
  'vault-home': FlowNotDrawnScreen,
  'vault-form-stx': FlowNotDrawnScreen,
  'review-vault-btc': FlowNotDrawnScreen,
  'address-layout-a': FlowNotDrawnScreen,
  'address-layout-b': FlowNotDrawnScreen,
  'address-layout-c': FlowNotDrawnScreen,
  'address-layout-d': FlowNotDrawnScreen,
};

// `btc-confirmed` and `btc-confirmed-after-send` exist for variants d, e and f.
export function BtcConfirmedNotDrawnScreen() {
  return (
    <ScreenPlaceholder
      title="BTC confirmed: not drawn"
      note="Drawn for the details variants (D, E and F) only. See BTC sent."
    />
  );
}
