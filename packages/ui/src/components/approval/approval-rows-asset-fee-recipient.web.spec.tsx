import { type ComponentProps, createRef } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import {
  ApprovalAssetRow,
  ApprovalExactAmount,
  ApprovalFeeRow,
  ApprovalRecipientRow,
} from './approval-rows.web';
import { expectNothingShortened, longUnbroken } from './approval.test-utils.web';

const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const contractPrincipal = `${address}.pool-v2`;
const pressableSurface = 'bg_ink.background-secondary';
const tile = 'bdr_round';
const isolate = 'unicode-bidi_isolate';
const exactWhitespace = 'white-space_break-spaces';
const wraps = 'ov-wrap_anywhere';
const nameFont = 'textStyle_label.02';
const addressFont = 'textStyle_address';
const codeFont = 'textStyle_code';
const reversedName = 'alice.btc\u202ESP000000000000000000002Q6VF78';
const reversedSymbol = '\u202ESTX 000,1';
const estimateSource = { name: 'Simulation', explanation: 'Run against the chain state.' };

type AssetDirection = ComponentProps<typeof ApprovalAssetRow>['direction'];
const directionCases: [AssetDirection, string | undefined, string][] = [
  ['out', 'activity/sent', 'ink.text-primary'],
  ['in', 'activity/received', 'green.action-primary-default'],
  ['neutral', undefined, 'ink.text-primary'],
];
type ContextStatus = NonNullable<ComponentProps<typeof ApprovalRecipientRow>['context']>['status'];
const contextCases: [ContextStatus, string, string][] = [
  ['clear', 'green.text-primary', 'checkmark-circle'],
  ['neutral', 'ink.text-subdued', 'info-circle'],
  ['caution', 'yellow.text-primary', 'error-triangle'],
  ['blocked', 'red.text-primary', 'error-triangle'],
];

const blankValues = [
  '',
  '   ',
  '\n\t',
  '\u200B\u200D',
  '\u2060 \uFEFF',
  '\u2800\u3164',
  '\uFFFC',
  '\uE000\u{F0000}',
  '\u0378\u{E0080}',
];

function addressBox(container: HTMLElement) {
  return container.querySelector(`[class*="${addressFont}"]`)?.parentElement;
}

function shownAddress(container: HTMLElement) {
  return Array.from(container.querySelectorAll(`[class*="${addressFont}"]`))
    .map(group => group.textContent)
    .join('');
}

function nameElement(container: HTMLElement, value: string) {
  return Array.from(container.querySelectorAll('span')).find(
    span => span.textContent === value && span.className.includes(nameFont)
  );
}

type AssetBound = ComponentProps<typeof ApprovalAssetRow>['bound'];

describe(ApprovalAssetRow.name, () => {
  test('shows the label, the whole amount and the fiat value', () => {
    const { container } = render(
      <ApprovalAssetRow
        icon={<span>icon</span>}
        label="You send"
        direction="out"
        amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
        fiat="$406.20"
      />
    );

    expect(screen.getByText('You send')).toBeTruthy();
    expect(container.textContent).toBe('You sendicon500.000000 STX$406.20');
    expect(screen.getByText('$406.20').className).toContain(wraps);
    expect(screen.queryByRole('button')).toBeNull();
    expectNothingShortened(container);
  });

  test.each<[AssetBound | undefined, string | undefined, string]>([
    ['exact', undefined, 'StakeExactly1'],
    ['at-least', 'Set by the app', 'StakeAt least1Set by the app'],
    ['exact-item', 'No other', 'StakeExactly this item1No other'],
    ['everything', undefined, 'StakeEverything1'],
    ['once-approved', undefined, 'StakeOnly once approved1'],
    [undefined, 'Exactly, as text', 'Stake1Exactly, as text'],
  ])('draws the bound %s beside the label and the caption %j as given', (bound, caption, text) => {
    const { container } = render(
      <ApprovalAssetRow
        icon={null}
        label="Stake"
        direction="neutral"
        amount="1"
        bound={bound}
        caption={caption}
      />
    );

    expect(container.textContent).toBe(text);
  });

  test.each(directionCases)(
    'takes the mark and colour from direction %s, whatever the label says',
    (direction, asset, colour) => {
      const { container } = render(
        <ApprovalAssetRow icon={null} label="You receive" amount="1 STX" direction={direction} />
      );
      const amount = screen.getByText('1 STX');

      expect(container.innerHTML.includes('activity/')).toBe(asset !== undefined);
      if (asset) expect(container.innerHTML).toContain(asset);
      expect(amount.parentElement?.className).toContain(colour);
      expect(amount.className).toContain(isolate);
    }
  );

  test.each(directionCases)(
    'ignores a label that says "You send" when the direction is %s',
    (direction, asset) => {
      const { container } = render(
        <ApprovalAssetRow icon={null} label="You send" amount="1 STX" direction={direction} />
      );

      expect(container.innerHTML.includes('activity/sent')).toBe(asset === 'activity/sent');
    }
  );

  test('hides the direction mark from assistive technology', () => {
    const { container } = render(
      <ApprovalAssetRow icon={null} label="You send" amount="1 STX" direction="out" />
    );

    expect(container.querySelector('[aria-hidden]')?.innerHTML).toContain('activity/sent');
  });

  test.each([
    ['$964.66', '$964.66 · from Simulation'],
    [undefined, 'From Simulation'],
  ])('marks an estimate with fiat %s and keeps the amount and its bound', (fiat, fiatLine) => {
    const { container } = render(
      <ApprovalAssetRow
        icon={null}
        label="You receive"
        direction="in"
        bound="at-least"
        isSetByApp
        amount={<ApprovalExactAmount value="1,187.420000" symbol="STX" />}
        fiat={fiat}
        estimateSource={estimateSource}
      />
    );

    expect(container.textContent).toBe(
      `You receiveSet by appEstimate≈1,187.420000 STX${fiatLine}At least`
    );
    expect(container.querySelectorAll('[class*="color-mix"]')).toHaveLength(1);
    expect(container.innerHTML).not.toContain('leather-op_');

    fireEvent.click(screen.getByRole('button', { name: 'Estimate' }));

    expect(screen.getByRole('tooltip').textContent).toBe('Run against the chain state.');
  });

  test('reveals the previous amount on focus of the Updated badge', () => {
    const { container } = render(
      <ApprovalAssetRow
        icon={null}
        label="Stake"
        direction="neutral"
        amount="2 STX"
        updated="Was 1 STX"
      />
    );

    expect(container.textContent).toBe('StakeUpdated2 STX');
    fireEvent.focus(screen.getByRole('button', { name: 'Updated' }));
    expect(screen.getByRole('tooltip').textContent).toBe('Was 1 STX');
  });

  test('keeps a reversing symbol inside the amount', () => {
    const { container } = render(
      <ApprovalAssetRow
        icon={null}
        label="You send"
        direction="out"
        amount={<ApprovalExactAmount value="1.50" symbol={reversedSymbol} />}
        fiat="$1.00"
      />
    );
    const symbol = screen.getByText(reversedSymbol);

    expect(symbol.className).toContain(isolate);
    expect(symbol.parentElement?.parentElement?.className).toContain(isolate);
    expect(container.textContent).toBe(`You send1.50 ${reversedSymbol}$1.00`);
  });

  test('shortens no long text in any part', () => {
    const { container } = render(
      <ApprovalAssetRow
        icon={null}
        label={longUnbroken}
        direction="neutral"
        caption={`a${longUnbroken}`}
        amount={`b${longUnbroken}`}
        fiat={`c${longUnbroken}`}
        updated={`d${longUnbroken}`}
      />
    );

    expectNothingShortened(container);
  });
});

describe(ApprovalFeeRow.name, () => {
  test('shows the app source beside the fee label without losing the summary', () => {
    const { container } = render(
      <ApprovalFeeRow amount="0.003 STX" isSetByApp summary="Standard" />
    );

    expect(container.textContent).toBe('Network feeSet by app0.003 STXStandard');
  });

  test('shows the default label, the amount, the fiat value and each caption line once', () => {
    const { container } = render(
      <ApprovalFeeRow
        amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
        fiat="< $0.01"
        speed="standard"
        summary="Standard"
        caption={['Set by the app', 'Third line']}
      />
    );

    expect(container.textContent).toBe(
      'Network fee0.003000 STX< $0.01 · StandardSet by the appThird line'
    );
    expect(screen.getByText('< $0.01 · Standard').className).toContain(wraps);
    expect(screen.getByText('Set by the app').className).toContain('d_block');
    expect(container.innerHTML).toContain('animal-rabbit');
    expect(container.innerHTML).toContain('width="24"');
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.innerHTML).not.toContain(pressableSurface);
    expect(container.innerHTML).not.toContain('px_space.04');
    expectNothingShortened(container);
  });

  test('shows the caption as given', () => {
    render(<ApprovalFeeRow label="Fee" amount="1 STX" summary="6 sat/vB · about 8 min ago" />);

    expect(screen.getByText('6 sat/vB · about 8 min ago')).toBeTruthy();
  });

  test('is one button that opens a dialog when it has an edit handler', () => {
    const onEdit = vi.fn();
    const trigger = createRef<HTMLButtonElement>();
    render(
      <ApprovalFeeRow
        amount="0.003 STX"
        summary="Standard"
        editTriggerRef={trigger}
        onEdit={onEdit}
      />
    );
    const row = screen.getByRole('button', { name: 'Change fee' });
    const descriptionId = row.getAttribute('aria-describedby');
    const description = descriptionId ? document.getElementById(descriptionId) : null;

    fireEvent.click(row);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(trigger.current).toBe(row);
    expect(row.getAttribute('type')).toBe('button');
    expect(row.getAttribute('aria-haspopup')).toBe('dialog');
    expect(row.className).toContain(pressableSurface);
    expect(row.className).toContain('focusVisible:leather-ring_2px');
    expect(row.innerHTML).toContain('px_space.04');
    expect(description?.textContent).toBe('Network feeChange0.003 STXStandard');
  });

  test('keeps the previous fee in the editable card outside the change button', () => {
    const onEdit = vi.fn();
    const { container } = render(
      <ApprovalFeeRow amount="0.003 STX" updated="Was 0.002 STX" onEdit={onEdit} />
    );
    const updated = screen.getByRole('button', { name: 'Updated' });
    const card = container.firstElementChild;

    expect(card?.className).toContain(pressableSurface);
    expect(card?.contains(updated)).toBe(true);
    expect(card?.textContent).toBe('Network feeUpdatedChange0.003 STX');
    const change = screen.getByRole('button', { name: 'Change fee' });
    expect(change.contains(updated)).toBe(false);
    fireEvent.click(change);
    expect(onEdit).toHaveBeenCalledTimes(1);
    fireEvent.click(updated);
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Was 0.002 STX');
  });

  test('draws no cue and no fill without an edit handler', () => {
    const { container } = render(<ApprovalFeeRow amount="0.003 STX" summary="Locked" />);

    expect(container.textContent).toBe('Network fee0.003 STXLocked');
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.innerHTML).not.toContain(pressableSurface);
    expect(container.innerHTML).not.toContain('cursor_pointer');
  });

  test('groups the row with its footnote, and the button inside has no fill of its own', () => {
    const { container } = render(
      <ApprovalFeeRow
        amount="0.003 STX"
        footnote={`Paid in STX ${longUnbroken}`}
        updated="Was 0.002 STX"
        onEdit={vi.fn()}
      />
    );
    const row = screen.getByRole('button', { name: 'Change fee' });

    expect(container.firstElementChild?.className).toContain(pressableSurface);
    expect(screen.getByText(`Paid in STX ${longUnbroken}`).className).toContain(wraps);
    expect(screen.getByText('Updated')).toBeTruthy();
    expect(row.className).not.toContain(pressableSurface);
    expect(row.className).toContain('cursor_pointer');
    expect(row.className).toContain('focusVisible:leather-ring_2px');
    expect(row.contains(screen.getByRole('button', { name: 'Updated' }))).toBe(false);
  });

  test('draws the icon of the site that pays, and any given icon inside the fee tile', () => {
    const requester = render(<ApprovalFeeRow amount="1" payerOrigin="https://leather.io" />);

    expect(requester.container.innerHTML).not.toContain('animal-');
    expect(requester.container.innerHTML).not.toContain(tile);
    requester.unmount();

    const custom = render(<ApprovalFeeRow amount="1" icon={<span>mark</span>} />);

    expect(custom.container.innerHTML).not.toContain('animal-');
    expect(screen.getByText('mark').parentElement?.className).toContain(tile);
  });
});

describe(ApprovalRecipientRow.name, () => {
  test('shows the default label and the whole address in the address font', () => {
    const { container } = render(<ApprovalRecipientRow address={address} />);

    expect(container.textContent).toBe(`Recipient${address}`);
    expect(shownAddress(container)).toBe(address);
    expect(addressBox(container)?.className).toContain(exactWhitespace);
    expect(addressBox(container)?.className).toContain(isolate);
    expect(container.innerHTML).toContain('user-16-16');
    expect(container.querySelector(`[class*="${tile}"]`)?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('button')).toBeNull();
    expectNothingShortened(container);
  });

  test('shows a contract principal whole, as code, with nothing regrouped', () => {
    const { container } = render(<ApprovalRecipientRow address={contractPrincipal} isContract />);
    const code = container.querySelector('code');

    expect(code?.textContent).toBe(contractPrincipal);
    expect(code?.className).toContain(codeFont);
    expect(code?.className).toContain(exactWhitespace);
    expect(shownAddress(container)).toBe('');
  });

  test('shows the label as given and each caption line', () => {
    render(<ApprovalRecipientRow label="To" address={address} caption={['Line 1', 'Line 2']} />);

    expect(screen.getByText('To')).toBeTruthy();
    expect(screen.queryByText('Recipient')).toBeNull();
    expect(screen.getByText('Line 1').className).toContain('d_block');
    expect(screen.getByText('Line 2').className).toContain('d_block');
  });

  test.each([
    ['Owner changed.', 'Resolved by Leather.'],
    [undefined, 'Resolved by Leather.'],
  ])('shows the BNS caution %s under the name and the source on focus', (caution, source) => {
    const { container } = render(
      <ApprovalRecipientRow
        address={address}
        name={{ value: 'alice.btc', kind: 'bns', source, caution }}
      />
    );

    expect(container.textContent).toBe(`Recipientalice.btcBNS name${caution ?? ''}${address}`);
    expect(screen.getByText('BNS name').parentElement?.getAttribute('data-approval-badge')).toBe(
      'info'
    );
    fireEvent.focus(screen.getByRole('button', { name: 'BNS name' }));
    expect(screen.getByRole('tooltip').textContent).toBe(source);
  });

  test('shows a BNS caution under the name when there is no source', () => {
    const { container } = render(
      <ApprovalRecipientRow
        address={address}
        name={{ value: 'alice.btc', kind: 'bns', caution: 'Owner changed.' }}
      />
    );

    expect(container.textContent).toBe(`Recipientalice.btcBNS nameOwner changed.${address}`);
    expect(screen.getByText('BNS name').parentElement?.getAttribute('data-approval-badge')).toBe(
      'info'
    );
    expect(screen.queryByRole('button', { name: 'BNS name' })).toBeNull();
  });

  test('marks one of your own names in an item of its own, also beside a context label', () => {
    const { container } = render(
      <ApprovalRecipientRow
        address={address}
        name={{ value: 'Savings', kind: 'yours' }}
        context={{ status: 'clear', label: 'Your account' }}
      />
    );
    const mark = screen.getByText('· yours');

    expect(container.textContent).toBe(`RecipientYour accountSavings· yours${address}`);
    expect(mark.previousElementSibling).toBe(nameElement(container, 'Savings'));
    expect(mark.className).toContain('flex-sh_0');
    expect(screen.queryByText('BNS name')).toBeNull();
  });

  test.each(contextCases)(
    'shows a %s context label with its tone and icon',
    (status, tone, asset) => {
      const { container } = render(
        <ApprovalRecipientRow address={address} context={{ status, label: 'Context' }} />
      );

      expect(screen.getByText('Context').className).toContain(tone);
      expect(container.innerHTML).toContain(asset);
      expectNothingShortened(container);
    }
  );

  test.each([
    reversedName,
    'alice.btc\nSP000000000000000000002Q6VF78',
    'a\t\tb          c',
    '  alice.btc  ',
    '<img src=x onerror=alert(1)>',
    '\u0430lice.btc',
    '\u0430lice\u202E.btc',
    'al\u200Bice.btc',
    'alice\u00A0.btc',
  ])('draws no name block for the BNS name %j, which is not plain text', value => {
    const { container } = render(
      <ApprovalRecipientRow address={address} name={{ value, kind: 'bns', source: 'Source' }} />
    );

    expect(container.textContent).toBe(`Recipient${address}`);
    expect(screen.queryByText('BNS name')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  test.each([address, `${longUnbroken}.btc`, '<img/src=x/onerror=alert(1)>'])(
    'keeps the hostile name %j apart from the address and unlike it',
    value => {
      const { container } = render(
        <ApprovalRecipientRow
          address={address}
          name={{ value, kind: 'bns' }}
          context={{ status: 'neutral', label: 'BNS resolved' }}
        />
      );
      const name = nameElement(container, value);

      expect(name?.className).toContain(isolate);
      expect(name?.className).toContain(wraps);
      expect(name?.className).not.toContain('white-space');
      expect(name?.className).not.toContain('leather-ff_');
      expect(name?.className).not.toContain(addressFont);
      expect(name?.className).not.toContain(codeFont);
      expect(screen.getByText('BNS name')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'BNS name' })).toBeNull();
      expect(shownAddress(container)).toBe(address);
      expect(container.querySelector(`[class*="${addressFont}"]`)?.className).not.toContain(
        nameFont
      );
      expect(container.querySelector('img')).toBeNull();
      expectNothingShortened(container);
    }
  );

  test.each(blankValues)(
    'draws no name block for the name %j, which has no visible character',
    value => {
      const { container } = render(
        <ApprovalRecipientRow address={address} name={{ value, kind: 'bns', source: 'Source' }} />
      );

      expect(container.textContent).toBe(`Recipient${address}`);
    }
  );

  test.each(blankValues)(
    'draws only "No address" when the address %j has nothing to show',
    value => {
      const { container } = render(
        <ApprovalRecipientRow
          address={value}
          name={{ value: 'alice.btc', kind: 'bns' }}
          caption="SP2J…9EJ7 · checked by Leather"
          context={{ status: 'clear', label: 'Your account' }}
          avatar={<span>avatar</span>}
        />
      );

      expect(container.textContent).toBe('RecipientNo address');
    }
  );

  test('draws a given avatar in place of the default one', () => {
    const { container } = render(
      <ApprovalRecipientRow address={address} avatar={<span>avatar</span>} />
    );

    expect(screen.getByText('avatar')).toBeTruthy();
    expect(container.innerHTML).not.toContain('user-16-16');
  });
});

describe('ApprovalRecipientRow addressHighlight', () => {
  test('marks only the given characters and reads the address and the marked part aloud', () => {
    const { container } = render(
      <ApprovalRecipientRow address={address} addressHighlight={{ start: 16, length: 4 }} />
    );
    const visual = container.querySelector('[aria-hidden="true"][class*="flex-wrap_wrap"]');
    const characters = Array.from(visual?.querySelectorAll('span > span') ?? []);
    expect(characters.map(character => character.textContent).join('')).toBe(address);
    const marked = characters.filter(character =>
      character.className.includes('bg_yellow.background-secondary')
    );
    expect(marked.map(character => character.textContent).join('')).toBe('2V5R');
    expect(characters.indexOf(marked[0] ?? characters[0])).toBe(16);
    expect(visual?.nextElementSibling?.textContent).toBe(
      `${address}. Characters 17 to 20 are highlighted: 2 V 5 R`
    );
    expect(container.innerHTML).not.toContain(exactWhitespace);
  });

  test.each([
    ['outside the address', address, { start: 38, length: 4 }, addressFont],
    ['negative', address, { start: -1, length: 4 }, addressFont],
    ['empty', address, { start: 0, length: 0 }, addressFont],
    ['fractional', address, { start: 1.5, length: 4 }, addressFont],
  ])('draws the plain address when the highlight is %s', (_, value, addressHighlight, font) => {
    const { container } = render(
      <ApprovalRecipientRow address={value} addressHighlight={addressHighlight} />
    );
    expect(container.innerHTML).not.toContain('bg_yellow.background-secondary');
    expect(container.textContent).not.toContain('are highlighted');
    expect(container.innerHTML).toContain(font);
  });
});
