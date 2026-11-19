import { renderToStaticMarkup } from 'react-dom/server';

import { JSDOM } from 'jsdom';
import { describe, expect, test } from 'vitest';

import { type JourneyTransaction, createJourneyRun } from './journey-state';
import type { JourneyDefinition, JourneyStep } from './journey-types';
import { JourneyWalletBrowser } from './journey-wallet-browser';

function renderWallet(method: string, platform: 'extension' | 'mobile' = 'extension') {
  const step: JourneyStep = {
    id: 'send',
    kind: 'transaction',
    title: 'Send 25 STX',
    primaryLabel: 'Send',
    method,
    chain: 'stacks',
    movements: [{ symbol: 'STX', amount: '25', direction: 'out', fiat: '$20.31' }],
    fee: { amount: '0.003', symbol: 'STX' },
  };
  const definition: JourneyDefinition = {
    id: 'fixture',
    title: 'Fixture',
    category: 'apps',
    appName: 'Fixture',
    origin: 'https://fixture.example',
    description: 'Fixture',
    goal: 'Review',
    steps: [step],
  };
  const initial = createJourneyRun({
    id: 'wallet',
    journeyId: 'fixture',
    signer: 'software',
    startedAt: 0,
  });
  const transactions: JourneyTransaction[] = [
    { requestId: 'receipt', stepIndex: 0, status: 'confirmed', feePaid: true, amounts: {} },
  ];
  return new JSDOM(
    renderToStaticMarkup(
      <JourneyWalletBrowser
        definition={definition}
        run={{ ...initial, transactions }}
        initialTab="activity"
        platform={platform}
      />
    )
  ).window.document;
}

describe('Wallet Activity context', () => {
  test('keeps mapped transfer amounts distinct from unmapped account net changes', () => {
    expect(renderWallet('stx_transferStx').body.textContent).toContain('−25 STX');
    expect(renderWallet('stx_transferStx').body.textContent).not.toContain('−25.003 STX');
    expect(renderWallet('stx_callContract').body.textContent).toContain('−25.003 STX');
  });

  test('mobile context uses fiat first and keeps Home Activity Browser navigation', () => {
    const document = renderWallet('stx_transferStx', 'mobile');
    const row = [...document.querySelectorAll('button')].find(item =>
      item.textContent?.includes('Send 25 STX')
    );
    expect(row?.textContent).toContain('−$20.31−25 STX');
    expect(document.querySelector('[role="tablist"]')?.textContent).toBe('HomeActivityBrowser');
  });
});
