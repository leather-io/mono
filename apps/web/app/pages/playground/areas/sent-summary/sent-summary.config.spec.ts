// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';

import { sentSummaryConfig } from './sent-summary.config';

const flows = sentSummaryConfig.variants.f.modes?.prototype?.flows ?? [];

function flow(id: string) {
  const found = flows.find(item => item.id === id);
  if (!found) throw new Error(`No flow ${id}`);
  return found;
}

describe('variant f prototype flows', () => {
  test('every scripted step after the first names the action that produces it', () => {
    for (const item of flows)
      expect(item.steps.slice(1).every(step => Boolean(step.action))).toBe(true);
  });

  test('a send ends by pressing Done once the transaction has settled by itself', () => {
    for (const id of ['send-stx', 'send-btc']) {
      const steps = flow(id).steps.slice(-3);
      expect(steps.map(step => step.action)).toEqual(['confirm', 'settled', 'done']);
      expect(steps[1]?.auto).toBe(true);
      expect(steps[2]?.target).toBe('done');
    }
  });

  test('a Ledger send signs on Confirm, then ends like any send', () => {
    for (const id of ['send-stx-ledger', 'send-btc-ledger']) {
      const found = flow(id);
      const steps = found.steps.slice(-4);
      expect(found.start).toBe('ledger');
      expect(steps.map(step => step.action)).toEqual([
        'confirm',
        'ledger-approve',
        'settled',
        'done',
      ]);
      expect(steps[2]?.auto).toBe(true);
    }
  });

  test('the fee choice of a Ledger BTC send leads to Review, not to the device', () => {
    const steps = flow('send-btc-ledger').steps;
    const fee = steps.findIndex(step => step.action === 'choose-fee');
    expect(steps[fee]?.label).toBe('Review');
    expect(steps[fee + 1]?.action).toBe('confirm');
  });

  test('a Ledger proposal approves on the device, then leaves through the close X', () => {
    const steps = flow('propose-stx-ledger').steps.slice(-3);
    expect(steps.map(step => step.action)).toEqual(['confirm', 'ledger-approve', 'done']);
    expect(steps[2]?.target).toBe('close');
  });

  test('a proposal has no Done: its flow leaves through the close X', () => {
    for (const id of ['propose-stx', 'propose-btc', 'propose-queued']) {
      const steps = flow(id).steps.slice(-2);
      expect(steps.map(step => step.action)).toEqual(['confirm', 'done']);
      expect(steps[1]?.target).toBe('close');
    }
  });

  test('Explore freely has no script', () => {
    expect(flow('free').steps).toEqual([]);
  });
});
