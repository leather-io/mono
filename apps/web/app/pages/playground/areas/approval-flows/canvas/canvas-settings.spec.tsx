import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';

import { CanvasSettingsProvider, useCanvasSettings } from './canvas-settings';

function CanvasLocation() {
  const { view, screen: screenId, theme, formFactor } = useCanvasSettings();
  return <output>{[view, screenId, theme, formFactor].join(' · ')}</output>;
}

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

describe(CanvasSettingsProvider.name, () => {
  test('drops retired presentation options while preserving the shared screen location', () => {
    window.history.replaceState(
      null,
      '',
      '?view=viewer&screen=connect-walletconnect&theme=dark&form=phone&title=large&hsurface=card&hradius=xl#connect'
    );

    render(
      <CanvasSettingsProvider>
        <CanvasLocation />
      </CanvasSettingsProvider>
    );

    expect(screen.getByText('viewer · connect-walletconnect · dark · phone')).toBeTruthy();
    expect(window.location.search).toBe(
      '?view=viewer&screen=connect-walletconnect&theme=dark&form=phone'
    );
    expect(window.location.hash).toBe('#connect');
  });
});
