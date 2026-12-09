import { renderToStaticMarkup } from 'react-dom/server';

import { JSDOM } from 'jsdom';
import { describe, expect, test, vi } from 'vitest';

import { type JourneyTransaction, createJourneyRun } from './journey-state';
import type { JourneyDefinition, JourneyStep } from './journey-types';
import { JourneyWalletBrowser } from './journey-wallet-browser';
import { sendDraftError } from './journey-wallet-send';
import { journeyBalances, resolveJourney } from './journey-world';

function renderWallet(platform: 'extension' | 'mobile' = 'extension') {
  const step: JourneyStep = {
    id: 'send',
    kind: 'transaction',
    title: 'Send 25 STX',
    primaryLabel: 'Send',
    method: 'stx_transferStx',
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
        platform={platform}
      />
    )
  ).window.document;
}

describe(JourneyWalletBrowser.name, () => {
  test('shows wallet balances without reopening cached transactions', () => {
    const document = renderWallet();
    expect(document.querySelector('[data-wallet-screen]')?.getAttribute('data-wallet-screen')).toBe(
      'tokens'
    );
    expect(document.body.textContent).toContain('Priced balance');
    expect(document.body.textContent).toContain('9,974.997');
    expect(document.body.textContent).not.toContain('Send 25 STX');
  });

  test('keeps Home and Browser navigation for mobile approval journeys', () => {
    const document = renderWallet('mobile');
    expect(document.querySelector('[role="tablist"]')?.textContent).toBe('HomeBrowser');
  });

  test.each(['bitcoin', 'stx', 'sbtc'])('prefills a reviewable %s send', variant => {
    const journeyId = `internal-send:${variant}`;
    const definition = resolveJourney(journeyId);
    const step = definition?.steps[0];
    if (!definition || !step) throw new Error(`Missing send journey ${journeyId}`);
    const run = createJourneyRun({ id: 'wallet', journeyId, signer: 'software', startedAt: 0 });
    const document = new JSDOM(
      renderToStaticMarkup(
        <JourneyWalletBrowser
          definition={definition}
          run={run}
          initialScreen="send"
          onReviewSend={vi.fn()}
        />
      )
    ).window.document;
    const recipient = document.querySelector<HTMLInputElement>('input[aria-label="Recipient"]');
    const amount = document.querySelector<HTMLInputElement>('input[aria-label="Amount"]');

    expect(recipient?.value).toBe(step.recipient);
    expect(amount?.value).toBe(step.movements[0]?.amount);
    expect(recipient?.readOnly).toBe(false);
    expect(amount?.readOnly).toBe(false);
    expect(
      sendDraftError(step, journeyBalances(definition, run), {
        amount: amount?.value ?? '',
        recipient: recipient?.value ?? '',
      })
    ).toBeUndefined();
  });
});
