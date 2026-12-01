import { renderToStaticMarkup } from 'react-dom/server';

import { JSDOM } from 'jsdom';
import { describe, expect, test } from 'vitest';

import { createJourneyCatalogScenario } from './journey-catalog';
import type { JourneyDefinition, JourneyStep } from './journey-types';
import { JourneyApprovalView, JourneyWalletReceipt } from './journey-wallet-views';

const request: JourneyStep = {
  id: 'distinctive-request',
  kind: 'transaction',
  title: 'Send 83.142 STX',
  primaryLabel: 'Send',
  method: 'stx_transferStx',
  chain: 'stacks',
  movements: [{ symbol: 'STX', amount: '83.142', direction: 'out' }],
  fee: { amount: '0.007', symbol: 'STX' },
  protection: 'Only this exact transfer can be approved.',
};

const definition: JourneyDefinition = {
  id: 'distinctive-app',
  title: 'Distinctive transfer',
  category: 'generic',
  appName: 'Review fixture',
  origin: 'https://review-fixture.example',
  description: 'Review a transfer.',
  goal: 'Identify the actual amount and fee.',
  steps: [request],
};

function documentOf(markup: string) {
  return new JSDOM(markup).window.document;
}

describe('Journey request continuity', () => {
  test('catalog and interactive approval show the same current request facts', () => {
    const changedRequest: JourneyStep = {
      ...request,
      title: 'Send 92.753 STX',
      movements: [{ symbol: 'STX', amount: '92.753', direction: 'out' }],
    };
    for (const step of [request, changedRequest]) {
      const catalog = documentOf(
        renderToStaticMarkup(createJourneyCatalogScenario(definition, step).render())
      );
      const runner = documentOf(
        renderToStaticMarkup(
          <JourneyApprovalView definition={definition} step={step} signer="software" />
        )
      );
      expect(catalog.body.textContent).toEqual(runner.body.textContent);
      expect(runner.body.textContent).toContain(step.title);
      expect(runner.body.textContent).toContain('review-fixture.example');
      expect(runner.body.textContent).toContain('0.007');
      expect(runner.body.textContent).toContain('Only this exact transfer can be approved.');
    }
  });

  test('interactive requests enable the shared launch animation while static views stay still', () => {
    const connectRequest: JourneyStep = { ...request, kind: 'connect', movements: [] };
    for (const step of [request, connectRequest]) {
      const interactive = documentOf(
        renderToStaticMarkup(
          <JourneyApprovalView
            definition={definition}
            step={step}
            signer="software"
            onApprove={() => undefined}
          />
        )
      );
      const still = documentOf(
        renderToStaticMarkup(
          <JourneyApprovalView definition={definition} step={step} signer="software" />
        )
      );
      expect(interactive.querySelector('[data-approval-launch]')).not.toBeNull();
      expect(still.querySelector('[data-approval-launch]')).toBeNull();
    }
  });

  test('keeps spend and protection visible with technical details collapsed', () => {
    const contractRequest: JourneyStep = {
      ...request,
      contractName: 'demo-contract',
      functionName: 'call-demo-contract',
    };
    const review = documentOf(
      renderToStaticMarkup(
        <JourneyApprovalView definition={definition} step={contractRequest} signer="software" />
      )
    );
    const disclosures = review.querySelectorAll('[data-approval-section="Details"] button');

    expect(disclosures).toHaveLength(1);
    expect(disclosures[0]?.getAttribute('aria-expanded')).toBe('false');
    expect(review.body.textContent).not.toContain(contractRequest.functionName);
    expect(review.body.textContent).not.toContain(contractRequest.contractName);
    expect(review.body.textContent).toContain(request.title);
    expect(review.body.textContent).toContain('0.007');
    expect(review.body.textContent).toContain(request.protection);
  });

  test('shows a change control only for an editable Connect account', () => {
    const connectRequest: JourneyStep = {
      ...request,
      kind: 'connect',
      chain: 'bitcoin',
      movements: [],
    };
    const selectable = documentOf(
      renderToStaticMarkup(
        <JourneyApprovalView
          definition={definition}
          step={connectRequest}
          signer="ledger"
          onAccountChange={() => undefined}
        />
      )
    );
    expect(
      selectable.querySelector('button[aria-label="Change account, currently Account 2"]')
    ).not.toBeNull();
    const sharedAddress = selectable.querySelector('[data-approval-zone="account-picker"] [title]');
    expect(sharedAddress?.getAttribute('title')).toBe('bc1q4sykgyq3uec8e2fm0fzxkhj84537efau5956xd');
    const staticReview = documentOf(
      renderToStaticMarkup(
        <JourneyApprovalView definition={definition} step={connectRequest} signer="ledger" />
      )
    );
    expect(staticReview.querySelector('button[aria-haspopup="dialog"]')).toBeNull();
  });

  test('vault approval identifies the vault funds separately from the personal signer', () => {
    const vaultDefinition: JourneyDefinition = { ...definition, category: 'vaults' };
    const document = documentOf(
      renderToStaticMarkup(
        <JourneyApprovalView definition={vaultDefinition} step={request} signer="ledger" />
      )
    );
    expect(document.querySelector('[data-approval-zone="account"]')?.textContent).toContain(
      'Team Treasury'
    );
    expect(document.querySelector('[data-approval-zone="account"]')?.textContent).toContain(
      'as Account 2'
    );
  });

  test('acknowledges an in-wallet submission and returns to the wallet', () => {
    const document = documentOf(
      renderToStaticMarkup(
        <JourneyWalletReceipt
          definition={definition}
          step={request}
          signer="ledger"
          onBack={() => undefined}
        />
      )
    );
    expect(document.querySelector('h1')?.textContent).toBe('Transaction sent');
    expect(document.querySelector('button')?.textContent).toBe('Done');
    expect(document.body.textContent).toContain('Submitted to the network.');
    expect(document.body.textContent).toContain('Account 2');
    expect(document.body.textContent).not.toContain('View activity');
  });

  test('shows a recoverable failure when reopening a cached failed wallet send', () => {
    const document = documentOf(
      renderToStaticMarkup(
        <JourneyWalletReceipt
          definition={definition}
          step={request}
          signer="software"
          failed
          onBack={() => undefined}
        />
      )
    );
    expect(document.querySelector('h1')?.textContent).toBe('Transaction failed');
    expect(document.body.textContent).toContain('No assets moved and no fee was paid.');
  });
});
