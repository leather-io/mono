import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  ApprovalContractRow,
  ApprovalCopyAction,
  ApprovalExactAmount,
  ApprovalIdentifier,
  ApprovalRow,
} from './approval-rows.web';
import { expectNothingShortened, longUnbroken } from './approval.test-utils.web';

const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const contractName = 'bitflow-swap-router-v-1-2';
const pressableSurface = 'bg_ink.background-secondary';
const isolate = 'unicode-bidi_isolate';
const exactWhitespace = 'white-space_break-spaces';
const reversedSymbol = '\u202EXTS 000';
const copied = 'Copied to clipboard';
const copyFailed = 'Copy failed';

function nestedSpanTexts(container: HTMLElement) {
  return Array.from(container.querySelectorAll('span span'), span => span.textContent);
}

afterEach(() => vi.unstubAllGlobals());

describe(ApprovalExactAmount.name, () => {
  test.each([
    ['1,000.000000', ['.000000', 'STX']],
    ['0.00100000', ['00000', 'STX']],
    ['-1.50', ['0', 'STX']],
    ['100', ['STX']],
    ['0.5', ['STX']],
    ['.000', ['STX']],
    ['abc.00', ['STX']],
    [`1${'0'.repeat(60)}.25`, ['STX']],
  ])('shows %s in full and dims only zeros after the decimal point', (value, nested) => {
    const { container } = render(<ApprovalExactAmount value={value} symbol="STX" />);

    expect(container.textContent).toBe(`${value} STX`);
    expect(nestedSpanTexts(container)).toEqual([value, ...nested]);
    expectNothingShortened(container);
  });

  test('keeps the direction of the amount and of the symbol apart', () => {
    const { container } = render(<ApprovalExactAmount value="1.5" symbol={reversedSymbol} />);

    expect(screen.getByText(reversedSymbol).className).toContain(isolate);
    expect(screen.getByText('1.5').className).toContain(isolate);
    expect(container.firstElementChild?.className).toContain(isolate);
  });
});

describe(ApprovalIdentifier.name, () => {
  test.each([
    `${address}.${contractName}`,
    address,
    `${address}.${longUnbroken}`,
    `${address}.a.b`,
    `${address}.`,
    'Pay bob.',
  ])('shows the principal "%s" in full', principal => {
    const { container } = render(<ApprovalIdentifier principal>{principal}</ApprovalIdentifier>);

    expect(container.textContent).toBe(principal);
    expectNothingShortened(container);
  });

  test('keeps the direction of the address and of the contract name apart', () => {
    const { container } = render(
      <ApprovalIdentifier principal>{`${address}\u202E.${contractName}`}</ApprovalIdentifier>
    );

    expect(container.querySelector('code')?.className).toContain(isolate);
    expect(screen.getByText(`${address}\\u{202e}`).className).toContain(isolate);
    expect(screen.getByText(`.${contractName}`).className).toContain(isolate);
  });

  test.each([true, false])('shows whitespace exactly (principal: %s)', principal => {
    const value = '  a          b\n c  ';
    const { container } = render(
      <ApprovalIdentifier principal={principal}>{value}</ApprovalIdentifier>
    );
    const code = container.querySelector('code');

    expect(code?.textContent).toBe(value);
    expect(code?.className).toContain(exactWhitespace);
    expect(code?.className).toContain(isolate);
  });

  test.each([true, false])(
    'writes out characters that hide or change direction (principal: %s)',
    principal => {
      const { container } = render(
        <ApprovalIdentifier principal={principal}>
          {'a\u202Eb\u200Bc\td.e\u2066f'}
        </ApprovalIdentifier>
      );

      expect(container.textContent).toBe('a\\u{202e}b\\u{200b}c\\u{9}d.e\\u{2066}f');
    }
  );

  test('shows any other identifier in full', () => {
    const { container } = render(<ApprovalIdentifier>{longUnbroken}</ApprovalIdentifier>);

    expect(screen.getByText(longUnbroken)).toBeTruthy();
    expectNothingShortened(container);
  });
});

describe(ApprovalRow.name, () => {
  test('shows the app source in the heading and keeps the chain ID beside the value', () => {
    const { container } = render(
      <ApprovalRow label="Network" value="Stacks mainnet" caption="Chain ID 1" isSetByApp />
    );

    expect(container.textContent).toBe('NetworkSet by appStacks mainnetChain ID 1');
  });

  test('shows the label, the value and every caption line in full', () => {
    const { container } = render(
      <ApprovalRow label={longUnbroken} value={longUnbroken} caption={['Chain ID 1', 'Line 2']} />
    );

    expect(screen.getAllByText(longUnbroken)).toHaveLength(2);
    expect(screen.getByText('Chain ID 1').className).toContain('d_block');
    expect(screen.getByText('Line 2').className).toContain('d_block');
    expect(container.innerHTML).toContain('flex-wrap_wrap');
    expectNothingShortened(container);
  });

  test('shows the label as given', () => {
    render(<ApprovalRow label="To" value="Alice" />);

    expect(screen.getByText('To')).toBeTruthy();
    expect(screen.queryByText('Recipient')).toBeNull();
  });

  test('is one button named by the action and the label when it has an action', () => {
    const onAction = vi.fn();
    render(
      <ApprovalRow
        label="Paying from"
        value="Native SegWit"
        caption="3 coins"
        action={{ label: 'Edit sources', onPress: onAction }}
      />
    );
    const row = screen.getByRole('button', { name: 'Edit sources Paying from' });
    const descriptionId = row.getAttribute('aria-describedby');
    const description = descriptionId ? document.getElementById(descriptionId) : null;

    fireEvent.click(row);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(row.getAttribute('type')).toBe('button');
    expect(description?.textContent).toBe('Native SegWit3 coins');
    expect(row.className).toContain(pressableSurface);
  });

  test.each([
    ['nothing trailing', undefined],
    ['plain trailing text', 'uint'],
  ])('is a plain row with %s', (_case, trailing) => {
    const { container } = render(<ApprovalRow label="Amount" value="1" trailing={trailing} />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(container.innerHTML).not.toContain(pressableSurface);
  });

  test('is a plain row around a trailing copy action', () => {
    const { container } = render(
      <ApprovalRow
        label="Transaction ID"
        value="abc"
        trailing={<ApprovalCopyAction value="abc" />}
      />
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
    expect(container.innerHTML).not.toContain(pressableSurface);
  });
});

describe(ApprovalContractRow.name, () => {
  test('shows the contract name, the full deployer address and the caption', () => {
    const { container } = render(
      <ApprovalContractRow
        label="Contract"
        contractId={`${address}.${contractName}`}
        caption="recognised by Leather"
      />
    );

    expect(screen.getByText('Contract')).toBeTruthy();
    expect(screen.getByText(contractName)).toBeTruthy();
    expect(screen.getByText(address)).toBeTruthy();
    expect(screen.getByText('· recognised by Leather', { exact: false })).toBeTruthy();
    expectNothingShortened(container);
  });

  test('keeps the direction of an address apart from the caption after it', () => {
    render(
      <ApprovalContractRow
        label="Contract"
        contractId={`${address}\u202E.${contractName}`}
        caption="recognised by Leather"
      />
    );

    expect(screen.getByText(`${address}\u202E`).className).toContain(isolate);
  });

  test('splits at the first dot only', () => {
    render(<ApprovalContractRow label="Contract" contractId={`${address}.a.b`} />);

    expect(screen.getByText('a.b')).toBeTruthy();
    expect(screen.getByText(address)).toBeTruthy();
  });

  test.each([address, `${address}.`])('shows the address of "%s" with no name', contractId => {
    const { container } = render(<ApprovalContractRow label="Contract" contractId={contractId} />);

    expect(screen.getByText(address)).toBeTruthy();
    expect(container.querySelector('code')?.textContent).toBe('');
  });
});

describe(ApprovalCopyAction.name, () => {
  test('copies the value exactly and says so', async () => {
    const value = `  ${longUnbroken}  `;
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<ApprovalCopyAction value={value} label="Copy transaction ID" caption="64 bytes" />);
    const button = screen.getByRole('button', { name: 'Copy transaction ID' });

    fireEvent.click(button);

    expect(await screen.findByText(copied)).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(value);
    expect(button.getAttribute('type')).toBe('button');
    expect(screen.getByText(copied).getAttribute('aria-live')).toBe('polite');
    expect(screen.getByText('64 bytes').className).toContain('ov-wrap_anywhere');
  });

  test('says the copy failed when the clipboard rejects', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    render(<ApprovalCopyAction value="abc" />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));

    expect((await screen.findByText(copyFailed)).getAttribute('aria-live')).toBe('polite');
    expect(screen.queryByText(copied)).toBeNull();
  });

  test('says the copy failed when there is no clipboard', async () => {
    vi.stubGlobal('navigator', {});
    render(<ApprovalCopyAction value="abc" />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));

    expect(await screen.findByText(copyFailed)).toBeTruthy();
    expect(screen.queryByText(copied)).toBeNull();
  });
});
