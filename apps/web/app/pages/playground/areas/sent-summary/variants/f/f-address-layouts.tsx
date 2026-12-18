import type { ComponentType } from 'react';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { type AddressCaseId, addressCases } from '../../shared/fixtures';
import { type IdentifierLayout, SendScreen } from '../d/d-layout';

// A comparison, not part of the flow: the details screen in four layouts of its
// full-length identifiers (`identifiers` on d's SendScreen), one screen per
// option so the contact sheet shows them side by side. The case is picked with
// the buttons over the frame (the screen's `prototype.starts`) or `?case=`.

const caseIds: AddressCaseId[] = ['stx', 'btc-taproot', 'received', 'contract', 'review'];

function pickCase(start: string | undefined) {
  const wanted = start ?? new URLSearchParams(window.location.search).get('case');
  return caseIds.find(id => id === wanted) ?? 'stx';
}

function layoutScreen(identifiers: IdentifierLayout): ComponentType<ScreenProps> {
  return function AddressLayoutScreen({ frame, theme, start }: ScreenProps) {
    const id = pickCase(start);
    const { scenario, stage } = addressCases[id];
    return (
      <SendScreen
        key={id}
        frame={frame}
        theme={theme}
        scenario={scenario}
        placement="footer"
        status="banner"
        exit="close"
        stage={stage}
        entry="activity"
        identifiers={identifiers}
      />
    );
  };
}

export const addressLayoutScreens = {
  'address-layout-a': layoutScreen('a'),
  'address-layout-b': layoutScreen('b'),
  'address-layout-c': layoutScreen('c'),
  'address-layout-d': layoutScreen('d'),
};
