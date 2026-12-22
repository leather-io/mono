import type { ComponentProps } from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';

import { ApprovalLegRow } from './approval-leg-row.web';
import { ApprovalOptionsProvider } from './approval-options.web';
import { ApprovalGroup, ApprovalSection } from './approval-section.web';

type LegProps = ComponentProps<typeof ApprovalLegRow>;
type LegFlags = NonNullable<LegProps['flags']>;

const address = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const longAddress = `bc1p${'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.repeat(3).slice(0, 86)}`;
const amount = { value: '0.00010000', symbol: 'BTC' };
const legCount = 3;
const ownerCases: ['yours' | 'change' | 'external', string][] = [
  ['yours', 'Yours'],
  ['change', 'Change'],
  ['external', 'External'],
];
const sideCases: [LegProps['side'], number, string][] = [
  ['input', 3, 'Input #3'],
  ['output', 0, 'Output #0'],
  ['input', -1, 'Input'],
  ['output', 1.5, 'Output'],
  ['output', Number.NaN, 'Output'],
];
const flagCases: [LegFlags[number], string][] = [
  ['unverified', 'Warning: Amount and owner not confirmed by Leather'],
  ['script-path', 'Warning: Script path. Your key signs one of its spending paths'],
  ['inscription-or-rune', 'Warning: May hold an inscription or rune'],
];
const unreadableLine =
  'Warning: Unreadable script. Not yours and not change. Counted in what you send.';
const unreadableInputLine = 'Warning: Unreadable script. Leather can’t tell who owns this input.';

type OutputLegProps = Omit<Extract<LegProps, { side: 'output'; address: string }>, 'side'>;

function leg(props: Partial<OutputLegProps> = {}) {
  return (
    <ApprovalLegRow
      side="output"
      index={0}
      owner="external"
      address={address}
      amount={amount}
      {...props}
    />
  );
}

function shownText(container: HTMLElement) {
  return String(container.textContent).replace(/\s/g, '');
}

function marks(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[aria-hidden="true"]')).filter(
    mark => mark.firstElementChild !== null
  );
}

afterEach(() => {
  cleanup();
});

describe(ApprovalLegRow.name, () => {
  test.each(ownerCases)('owner %s is drawn as the tag %s', (owner, label) => {
    render(leg({ owner }));
    expect(screen.getByText(label)).toBeTruthy();
  });

  test('the tag comes from the owner prop, never from the address or the caption', () => {
    const { container } = render(leg({ owner: 'external', caption: 'Yours Change' }));
    expect(screen.getByText('External')).toBeTruthy();
    expect(screen.queryByText('Yours')).toBeNull();
    expect(screen.queryByText('Change')).toBeNull();
    expect(container.textContent).toContain('Yours Change');
  });

  test.each(sideCases)('side %s with index %j says %s', (side, index, text) => {
    const { container } = render(
      <ApprovalLegRow side={side} index={index} script="unreadable" amount={amount} />
    );
    expect(container.textContent).toContain(text);
    expect(container.textContent?.includes('#')).toBe(text.includes('#'));
  });

  test.each([address, longAddress])('the whole address %s is in the row', value => {
    const { container } = render(leg({ address: value }));
    expect(shownText(container)).toContain(value);
    expect(container.innerHTML).not.toContain('…');
    expect(screen.queryByText('No address')).toBeNull();
  });

  test.each(['', '   ', 'bc1q\u202Ear0', '\u0432c1qar0'])(
    'an address %j that is not plain shows No address',
    value => {
      const { container } = render(leg({ address: value }));
      expect(screen.getByText('No address')).toBeTruthy();
      expect(shownText(container)).not.toContain('ar0');
    }
  );

  test('a data output and an unreadable script draw fixed texts, not an address', () => {
    const view = render(<ApprovalLegRow side="output" index={4} script="data" amount={amount} />);
    expect(screen.getByText('Data')).toBeTruthy();
    expect(screen.getByText('OP_RETURN')).toBeTruthy();
    view.rerender(<ApprovalLegRow side="input" index={1} script="unreadable" amount={amount} />);
    expect(screen.getByText('Unreadable')).toBeTruthy();
    expect(screen.getByText('Script with no address')).toBeTruthy();
    expect(screen.queryByText('External')).toBeNull();
  });

  test('draws the amount digits and symbol, and a fixed text when there is none', () => {
    const view = render(leg());
    expect(view.container.textContent).toContain('0.00010000');
    expect(screen.getByText('BTC').className).toContain('unicode-bidi_isolate');
    view.rerender(leg({ amount: undefined }));
    expect(screen.getByText('Not confirmed')).toBeTruthy();
  });

  test.each(flagCases)('the flag %s draws its fixed text with a mark', (flag, text) => {
    const { container } = render(leg({ flags: [flag] }));
    expect(container.textContent).toContain(text);
    expect(marks(container)).toHaveLength(1);
  });

  test('no flags: no mark and no warning', () => {
    const { container } = render(leg());
    expect(marks(container)).toHaveLength(0);
    expect(container.textContent).not.toContain('Warning');
  });

  test('the word Warning before a flag is for screen readers only', () => {
    render(leg({ flags: ['script-path'] }));
    expect(screen.getByText('Warning:').className).toContain('sr_true');
  });

  test('an unverified leg says so in the tag, and draws neither the owner nor the amount', () => {
    const { container } = render(leg({ owner: 'yours', flags: ['unverified'] }));
    expect(screen.getByText('Can’t verify')).toBeTruthy();
    expect(screen.queryByText('Yours')).toBeNull();
    expect(screen.getByText('Not confirmed')).toBeTruthy();
    expect(container.textContent).not.toContain(amount.value);
  });

  test('an unreadable script always draws its warning, a data output draws none', () => {
    const view = render(
      <ApprovalLegRow side="output" index={1} script="unreadable" amount={amount} />
    );
    expect(view.container.textContent).toContain(unreadableLine);
    expect(marks(view.container)).toHaveLength(1);
    view.rerender(<ApprovalLegRow side="output" index={1} script="data" amount={amount} />);
    expect(marks(view.container)).toHaveLength(0);
  });

  test('an unreadable input draws a warning about its owner, not about what you send', () => {
    const { container } = render(
      <ApprovalLegRow side="input" index={1} script="unreadable" amount={amount} />
    );
    expect(container.textContent).toContain(unreadableInputLine);
    expect(container.textContent).not.toContain('change');
    expect(container.textContent).not.toContain('what you send');
    expect(marks(container)).toHaveLength(1);
  });

  test.each([
    ['an override in the symbol', { value: '1.00000000', symbol: '\u202ECTB' }],
    ['an empty symbol', { value: '1.00000000', symbol: '' }],
    ['an empty value', { value: '', symbol: 'BTC' }],
    ['a value that is not plain', { value: '1\u200B0', symbol: 'BTC' }],
  ])('an amount with %s is not drawn', (_, hostile) => {
    const { container } = render(leg({ amount: hostile }));
    expect(screen.getByText('Not confirmed')).toBeTruthy();
    expect(container.textContent).not.toContain('BTC');
    expect(container.textContent).not.toContain('1.0');
  });

  test('is not pressable', () => {
    render(leg({ flags: ['unverified'], caption: 'Taproot' }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('in a section the legs share one card and are never drawn as a movement', () => {
    const { container } = render(
      <ApprovalOptionsProvider isSolo={false}>
        <ApprovalSection label="Inputs">
          <ApprovalGroup>
            {Array.from({ length: legCount }, (_, index) => (
              <ApprovalLegRow
                key={index}
                side="input"
                index={index}
                owner="yours"
                address={address}
                amount={amount}
              />
            ))}
          </ApprovalGroup>
        </ApprovalSection>
      </ApprovalOptionsProvider>
    );
    expect(screen.getAllByText('Yours')).toHaveLength(legCount);
    expect(container.innerHTML).not.toContain('arrow-down');
    expect(container.innerHTML).not.toContain('activity/');
    const cards = new Set(
      screen.getAllByText('Yours').map(tag => tag.closest('[class*="bd-w_1"]'))
    );
    expect(cards.size).toBe(1);
  });
});
