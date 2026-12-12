import { type ComponentProps, type RefObject, act, createRef, useState } from 'react';

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalAccountPickerSheet } from './approval-account-picker-sheet.web';

type SheetProps = ComponentProps<typeof ApprovalAccountPickerSheet>;
type Wallets = SheetProps['wallets'];

const reviewTimeMs = 600;
const armTimeMs = 860;
const frameMs = 16;
const burstGapMs = 150;
const burstLength = 12;
const rowHeight = 60;
const walletHeaderHeight = 40;
const bodyHeight = 300;
const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const secondAddress = 'SP3FBR2AGK5H9QBDH3EEN6DF8EK8JY7RX8QJ5SVTE';
const bitcoinAddress = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const longUnbroken = 'x'.repeat(180);
const reversedName = 'Savings\u202E tnerruC';
const manyCount = 200;
const shorteningStyles = ['nowrap', 'trunc_', 'lc_', 'tov_', 'ov_hidden', 'title=', '…'];
const wallets: Wallets = [
  {
    name: 'Wallet 1',
    accounts: [
      {
        id: 'a1',
        account: { icon: 'pizza', signer: 'software', name: 'Account 1', address },
        bitcoinAddress,
        fiatBalance: '$1,949.76',
      },
      {
        id: 'a2',
        account: { icon: 'rocket', signer: 'software', name: 'Savings', address: secondAddress },
      },
    ],
  },
  {
    name: 'Ledger wallet',
    isLedger: true,
    accounts: [
      { id: 'l1', account: { icon: 'rocket', signer: 'ledger', name: 'Ledger 1', address } },
    ],
  },
];
const manyWallets: Wallets = [
  {
    name: 'Wallet 1',
    accounts: Array.from({ length: manyCount }, (_, index) => ({
      id: `m${index}`,
      account: { icon: 'pizza', signer: 'software', name: `Account ${index + 1}`, address },
    })),
  },
];

function sheet(props: Partial<SheetProps> = {}) {
  return (
    <ApprovalAccountPickerSheet
      wallets={wallets}
      value="a1"
      returnFocusRef={createRef<HTMLElement>()}
      onValueChange={vi.fn()}
      onApply={vi.fn()}
      onDismiss={vi.fn()}
      {...props}
    />
  );
}

function advanceTime(durationMs: number) {
  act(() => {
    vi.advanceTimersByTime(durationMs);
  });
}

function list() {
  return screen.getByRole('radiogroup', { name: 'Accounts' });
}

function radios() {
  return screen.getAllByRole('radio');
}

function apply() {
  return screen.getByRole('button', { name: 'Use account' });
}

function trayBody() {
  const body = document.querySelector<HTMLElement>('[data-approval-tray-body]');
  if (!body) throw new Error('The tray body is missing');
  return body;
}

function stubListLayout() {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (
    this: HTMLElement
  ) {
    return this === trayBody() ? bodyHeight : 0;
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const index = radios().findIndex(radio => radio === this);
    if (index < 0) return new DOMRect(0, 0, 0, bodyHeight);
    return new DOMRect(0, walletHeaderHeight + index * rowHeight, 0, rowHeight);
  });
}

interface StatefulSheetProps {
  onValueChange(id: string): void;
  onApply(id: string): void;
}

function StatefulSheet({ onValueChange, onApply }: StatefulSheetProps) {
  const [value, setValue] = useState('a1');
  return sheet({
    value,
    currentId: 'a1',
    onApply,
    onValueChange(id) {
      onValueChange(id);
      setValue(id);
    },
  });
}

function walletOf(option: Wallets[number]['accounts'][number]): Wallets {
  return [{ name: 'Wallet 1', accounts: [option] }];
}

function describedText(element: HTMLElement) {
  return String(element.getAttribute('aria-describedby'))
    .split(' ')
    .map(id => element.ownerDocument.getElementById(id)?.textContent)
    .join(' | ');
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'performance',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe(ApprovalAccountPickerSheet.name, () => {
  test('is a tray named Select account holding one radio group of the accounts', () => {
    render(sheet());
    expect(screen.getByRole('dialog', { name: 'Select account' })).toBeTruthy();
    expect(screen.getAllByRole('radiogroup')).toHaveLength(1);
    expect(radios().map(radio => radio.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    expect(screen.getByRole('radio', { name: 'Account 1' })).toBe(radios()[0]);
    expect(screen.getByRole('radio', { name: 'Ledger 1' })).toBe(radios()[2]);
  });

  test('the list is one tab stop that hands focus to the checked account', () => {
    render(sheet({ value: 'a2' }));
    expect(list().getAttribute('tabindex')).toBe('0');
    expect(radios().map(radio => radio.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1']);
    fireEvent.focus(list());
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Savings' }));
  });

  test('shows the selected state with a mark, not only a colour', () => {
    render(sheet({ value: 'a2' }));
    const marks = radios().map(
      radio => radio.querySelectorAll('[aria-hidden]:last-child > div').length
    );
    expect(marks).toEqual([0, 1, 0]);
  });

  test('each radio is named by the account alone and described by wallet, addresses, balance', () => {
    render(sheet());
    const first = screen.getByRole('radio', { name: 'Account 1' });
    expect(first.textContent).toContain(address);
    expect(first.textContent).toContain(bitcoinAddress);
    expect(describedText(first)).toBe(
      `Wallet 1 | ${address} | ${bitcoinAddress} | Balance $1,949.76`
    );
    expect(describedText(first)).not.toContain('Account 1');
    const second = screen.getByRole('radio', { name: 'Savings' });
    expect(describedText(second)).toBe(`Wallet 1 | ${secondAddress}`);
    const ledger = screen.getByRole('radio', { name: 'Ledger 1' });
    expect(describedText(ledger)).toBe(`Ledger walletLedger | ${address}`);
  });

  test('the word Balance is for screen readers only and the figure stays isolated', () => {
    render(sheet());
    const word = screen.getByText('Balance');
    expect(word.className).toContain('sr_true');
    expect(word.parentElement?.className).toContain('unicode-bidi_isolate');
    expect(word.parentElement?.textContent).toBe('Balance $1,949.76');
  });

  test('every picture in the list is hidden from screen readers', () => {
    render(sheet({ currentId: 'a1' }));
    const pictures = Array.from(list().querySelectorAll('svg, img'));
    expect(pictures.length).toBeGreaterThan(0);
    expect(pictures.filter(picture => !picture.closest('[aria-hidden]'))).toEqual([]);
    expect(radios().filter(radio => !radio.querySelector('[aria-hidden]:first-child'))).toEqual([]);
    expect(screen.getByText('Ledger').firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  test('choosing an account reports it and applies nothing', () => {
    const onValueChange = vi.fn();
    const onApply = vi.fn();
    const onDismiss = vi.fn();
    render(sheet({ onValueChange, onApply, onDismiss }));
    advanceTime(armTimeMs);
    fireEvent.click(screen.getByRole('radio', { name: 'Savings' }));
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith('a2');
    expect(onApply).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
    expect(radios()[0]?.getAttribute('aria-checked')).toBe('true');
  });

  test('no account can be chosen while the tray is still sliding in', () => {
    const onValueChange = vi.fn();
    const onApply = vi.fn();
    render(sheet({ onValueChange, onApply }));
    advanceTime(armTimeMs - 1);
    const second = screen.getByRole('radio', { name: 'Savings' });
    fireEvent.click(second);
    fireEvent.keyDown(radios()[0] ?? second, { key: 'ArrowDown' });
    fireEvent.keyDown(radios()[0] ?? second, { key: 'End' });
    fireEvent.click(apply());
    advanceTime(0);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
  });

  test('arrow keys move through the accounts and report each one once', () => {
    const onValueChange = vi.fn();
    render(sheet({ onValueChange }));
    advanceTime(armTimeMs);
    const first = radios()[0];
    first?.focus();
    if (first) fireEvent.keyDown(first, { key: 'ArrowDown' });
    advanceTime(0);
    expect(document.activeElement).toBe(radios()[1]);
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith('a2');
  });

  test.each([
    ['End', 0, 2, 'l1'],
    ['PageDown', 0, 2, 'l1'],
    ['Home', 2, 0, 'a1'],
    ['PageUp', 2, 0, 'a1'],
  ])('%s selects the account it focuses', (key, from, to, id) => {
    const onValueChange = vi.fn();
    render(sheet({ value: 'a2', onValueChange }));
    advanceTime(armTimeMs);
    const start = radios()[from];
    start?.focus();
    if (start) fireEvent.keyDown(start, { key });
    advanceTime(0);
    expect(document.activeElement).toBe(radios()[to]);
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith(id);
  });

  test('focus that arrives by Tab or by a press selects nothing by itself', () => {
    const onValueChange = vi.fn();
    render(sheet({ onValueChange }));
    advanceTime(armTimeMs);
    const first = radios()[0] ?? list();
    first.focus();
    fireEvent.keyDown(first, { key: 'Tab' });
    radios()[1]?.focus();
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.keyDown(first, { key: 'End' });
    fireEvent.pointerDown(radios()[1] ?? list());
    radios()[1]?.focus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('a move key selects once: focus that moves later by itself selects nothing', () => {
    const onValueChange = vi.fn();
    render(sheet({ onValueChange }));
    advanceTime(armTimeMs);
    const first = radios()[0] ?? list();
    first.focus();
    fireEvent.keyDown(first, { key: 'End' });
    advanceTime(0);
    expect(onValueChange).toHaveBeenCalledOnce();
    radios()[1]?.focus();
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  test('a press after a move key that moved nothing clears the move', () => {
    const onValueChange = vi.fn();
    render(sheet({ value: '', onValueChange }));
    advanceTime(armTimeMs);
    fireEvent.keyDown(list(), { key: 'End' });
    fireEvent.pointerDown(radios()[1] ?? list());
    radios()[1]?.focus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('the balance and the mark wrap under the account when the row gets narrow', () => {
    render(sheet());
    const row = radios()[0]?.firstElementChild;
    const summary = row?.firstElementChild;
    expect(row?.className).toContain('flex-wrap_wrap');
    expect(row?.className).toContain('jc_flex-end');
    expect(summary instanceof HTMLElement && summary.style.flexBasis).toBe('96px');
    expect(summary?.className).toContain('flex_1');
  });

  test('a choice the host did not take can be made again', () => {
    const onValueChange = vi.fn();
    const view = render(sheet({ onValueChange }));
    advanceTime(armTimeMs);
    fireEvent.click(screen.getByRole('radio', { name: 'Savings' }));
    view.rerender(sheet({ onValueChange }));
    fireEvent.click(screen.getByRole('radio', { name: 'Savings' }));
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  test('a move key reports to the latest handler', () => {
    const before = vi.fn();
    const after = vi.fn();
    const view = render(sheet({ value: 'a2', onValueChange: before }));
    advanceTime(armTimeMs);
    view.rerender(sheet({ value: 'a2', onValueChange: after }));
    const first = radios()[0] ?? list();
    first.focus();
    fireEvent.keyDown(first, { key: 'End' });
    advanceTime(0);
    expect(before).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledOnce();
    expect(after).toHaveBeenCalledWith('l1');
  });

  test('a move key that moved nothing selects nothing when focus comes back', () => {
    const onValueChange = vi.fn();
    render(sheet({ value: '', onValueChange }));
    advanceTime(armTimeMs);
    fireEvent.keyDown(list(), { key: 'End' });
    fireEvent.blur(list(), { relatedTarget: apply() });
    radios()[1]?.focus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('in a stateful host the check follows the arrow and focus stays on that account', () => {
    const onValueChange = vi.fn();
    const onApply = vi.fn();
    render(<StatefulSheet onValueChange={onValueChange} onApply={onApply} />);
    advanceTime(armTimeMs);
    const first = radios()[0];
    first?.focus();
    if (first) fireEvent.keyDown(first, { key: 'ArrowDown' });
    advanceTime(0);
    expect(radios().map(radio => radio.getAttribute('aria-checked'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(document.activeElement).toBe(radios()[1]);
    expect(onValueChange).toHaveBeenCalledOnce();
    const second = radios()[1];
    if (second) fireEvent.keyDown(second, { key: 'End' });
    advanceTime(0);
    expect(document.activeElement).toBe(radios()[2]);
    expect(radios()[2]?.getAttribute('aria-checked')).toBe('true');
    expect(within(radios()[0] ?? list()).getByText('Current')).toBeTruthy();
    fireEvent.click(apply());
    expect(onApply).toHaveBeenCalledOnce();
    expect(onApply).toHaveBeenCalledWith('l1');
  });

  test('is controlled: the checked account follows the value, also after a remount', () => {
    const view = render(sheet({ value: 'a1' }));
    view.rerender(sheet({ value: 'l1' }));
    expect(screen.getByRole('radio', { name: 'Ledger 1' }).getAttribute('aria-checked')).toBe(
      'true'
    );
    view.unmount();
    render(sheet({ value: 'a2' }));
    expect(screen.getByRole('radio', { name: 'Savings' }).getAttribute('aria-checked')).toBe(
      'true'
    );
  });

  test('Use account passes the checked id, not the current one, once', () => {
    const onApply = vi.fn();
    const onDismiss = vi.fn();
    render(sheet({ value: 'a2', currentId: 'a1', onApply, onDismiss }));
    advanceTime(armTimeMs);
    fireEvent.click(apply());
    fireEvent.click(apply());
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onApply).toHaveBeenCalledOnce();
    expect(onApply).toHaveBeenCalledWith('a2');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test('a burst on Use account applies once while the host renders again and again', () => {
    const onApply = vi.fn();
    const view = render(sheet({ value: 'a2', onApply }));
    advanceTime(armTimeMs);
    Array.from({ length: burstLength }).forEach(() => {
      fireEvent.click(apply());
      view.rerender(sheet({ value: 'a2', onApply }));
      advanceTime(burstGapMs);
    });
    expect(onApply).toHaveBeenCalledOnce();
    advanceTime(reviewTimeMs);
    fireEvent.click(apply());
    expect(onApply).toHaveBeenCalledTimes(2);
  });

  test.each([
    ['Cancel', () => fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
    ['Close', () => fireEvent.click(screen.getByRole('button', { name: 'Close' }))],
    ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
  ])('%s dismisses once and applies nothing', (_, press) => {
    const onApply = vi.fn();
    const onDismiss = vi.fn();
    const onValueChange = vi.fn();
    render(sheet({ onApply, onDismiss, onValueChange }));
    advanceTime(armTimeMs);
    press();
    fireEvent.click(apply());
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onApply).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('hands focus back to the trigger it was given', () => {
    const triggerRef: RefObject<HTMLButtonElement | null> = createRef();
    function host(isOpen: boolean) {
      return (
        <>
          <button ref={triggerRef} type="button">
            Change account
          </button>
          {isOpen && sheet({ returnFocusRef: triggerRef })}
        </>
      );
    }
    const view = render(host(true));
    expect(document.activeElement?.textContent).toBe('Select account');
    view.rerender(host(false));
    expect(document.activeElement).toBe(triggerRef.current);
  });

  test.each(['', 'missing', 'A1'])(
    'a value %j that is no account checks nothing and cannot apply',
    value => {
      const onApply = vi.fn();
      render(sheet({ value, onApply }));
      advanceTime(armTimeMs);
      expect(radios().every(radio => radio.getAttribute('aria-checked') === 'false')).toBe(true);
      expect(apply()).toHaveProperty('disabled', true);
      fireEvent.click(apply());
      expect(onApply).not.toHaveBeenCalled();
    }
  );

  test('marks the current account with a badge and a state no name can imitate', () => {
    render(sheet({ value: 'a2', currentId: 'a1' }));
    const first = screen.getByRole('radio', { name: 'Account 1' });
    expect(within(first).getByText('Current').className).not.toContain('unicode-bidi_isolate');
    expect(first.getAttribute('aria-current')).toBe('true');
    expect(describedText(first)).not.toContain('Current');
    expect(first.getAttribute('aria-checked')).toBe('false');
    const second = screen.getByRole('radio', { name: 'Savings' });
    expect(within(second).queryByText('Current')).toBeNull();
    expect(second.hasAttribute('aria-current')).toBe(false);
  });

  test('without a current id draws no badge', () => {
    render(sheet({ currentId: undefined }));
    expect(screen.queryByText('Current')).toBeNull();
    expect(radios().some(radio => radio.hasAttribute('aria-current'))).toBe(false);
  });

  test.each(['Current', 'Connected', 'Ledger'])(
    'an account named %s is plain text, not a wallet mark',
    name => {
      const hostile: Wallets = [
        {
          name: 'Wallet 1',
          accounts: [{ id: 'h1', account: { icon: 'pizza', signer: 'software', name, address } }],
        },
      ];
      render(sheet({ wallets: hostile, value: 'h1', currentId: 'other' }));
      const text = screen.getByText(name);
      expect(screen.getByRole('radio', { name }).hasAttribute('aria-current')).toBe(false);
      expect(text.className).toContain('unicode-bidi_isolate');
      expect(text.className).toContain('textStyle_label.02');
      expect(text.className).not.toContain('bd-c_');
      expect(text.className).not.toContain('bdr_round');
    }
  );

  test('a name that looks like an address stays in the name slot, above the real address', () => {
    const hostile: Wallets = [
      {
        name: 'Wallet 1',
        accounts: [
          {
            id: 'h1',
            account: { icon: 'pizza', signer: 'software', name: secondAddress, address },
          },
        ],
      },
    ];
    render(sheet({ wallets: hostile, value: 'h1' }));
    const radio = screen.getByRole('radio', { name: secondAddress });
    const name = within(radio).getByText(secondAddress);
    const real = within(radio).getByText(address);
    expect(name.className).toContain('textStyle_label.02');
    expect(real.className).toContain('textStyle_caption.01');
    expect(name.compareDocumentPosition(real) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('hostile names and addresses are isolated, whole and never shortened', () => {
    const hostile: Wallets = [
      {
        name: `Wallet \u202E${longUnbroken}`,
        accounts: [
          {
            id: 'h1',
            account: {
              icon: 'pizza',
              signer: 'software',
              name: longUnbroken,
              address: longUnbroken,
            },
            bitcoinAddress: longUnbroken,
            fiatBalance: longUnbroken,
          },
          { id: 'h2', account: { icon: 'pizza', signer: 'software', name: reversedName, address } },
        ],
      },
    ];
    render(sheet({ wallets: hostile, value: 'h1' }));
    const html = list().outerHTML;
    shorteningStyles.forEach(style => expect(html).not.toContain(style));
    expect(html.split(longUnbroken).length - 1).toBe(5);
    expect(screen.getByText(reversedName).className).toContain('unicode-bidi_isolate');
    expect(screen.getByText(`Wallet \u202E${longUnbroken}`).className).toContain(
      'unicode-bidi_isolate'
    );
  });

  test.each(['', '   ', 'SP2J\u202E6ZY4', 'SP2J 6ZY4', '\u0405\u04202J6ZY4'])(
    'an account whose address %j is not plain shows No address and cannot be chosen or applied',
    value => {
      const onValueChange = vi.fn();
      const onApply = vi.fn();
      const hostile = walletOf({
        id: 'h1',
        account: { icon: 'pizza', signer: 'software', name: 'Account 1', address: value },
      });
      render(sheet({ wallets: hostile, value: 'h1', onValueChange, onApply }));
      advanceTime(armTimeMs);
      const radio = radios()[0] ?? list();
      expect(within(radio).getByText('No address')).toBeTruthy();
      expect(radio).toHaveProperty('disabled', true);
      expect(apply()).toHaveProperty('disabled', true);
      fireEvent.click(radio);
      fireEvent.click(apply());
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onApply).not.toHaveBeenCalled();
    }
  );

  test('a bad Bitcoin address alone also blocks the account', () => {
    const hostile = walletOf({
      id: 'h1',
      account: { icon: 'pizza', signer: 'software', name: 'Account 1', address },
      bitcoinAddress: 'bc1q\u202Ear0',
    });
    render(sheet({ wallets: hostile, value: 'h1' }));
    expect(radios()[0]).toHaveProperty('disabled', true);
    expect(apply()).toHaveProperty('disabled', true);
  });

  test('an account with plain addresses can be chosen and applied', () => {
    render(sheet());
    expect(radios().some(radio => radio.hasAttribute('disabled'))).toBe(false);
    expect(apply()).toHaveProperty('disabled', false);
  });

  test('move keys skip an account that cannot be chosen', () => {
    const onValueChange = vi.fn();
    const mixed: Wallets = [
      {
        name: 'Wallet 1',
        accounts: [
          { id: 'g1', account: { icon: 'pizza', signer: 'software', name: 'Good 1', address } },
          { id: 'b1', account: { icon: 'pizza', signer: 'software', name: 'Bad', address: '' } },
          { id: 'g2', account: { icon: 'pizza', signer: 'software', name: 'Good 2', address } },
        ],
      },
    ];
    render(sheet({ wallets: mixed, value: 'g1', onValueChange }));
    advanceTime(armTimeMs);
    const first = radios()[0];
    first?.focus();
    if (first) fireEvent.keyDown(first, { key: 'ArrowDown' });
    advanceTime(0);
    expect(document.activeElement).toBe(radios()[2]);
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith('g2');
  });

  test('blank names draw the fixed texts', () => {
    const hostile: Wallets = [
      {
        name: ' \u200B',
        accounts: [
          { id: 'h1', account: { icon: 'pizza', signer: 'software', name: ' \u200B', address } },
        ],
      },
    ];
    render(sheet({ wallets: hostile, value: 'h1' }));
    expect(screen.getByText('Unnamed wallet')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Unnamed account' })).toBeTruthy();
  });

  test('draws the Ledger mark only for a Ledger wallet', () => {
    render(sheet());
    expect(screen.getAllByText('Ledger')).toHaveLength(1);
    expect(screen.getByText('Ledger wallet').nextElementSibling?.textContent).toBe('Ledger');
    expect(screen.getByText('Wallet 1').nextElementSibling).toBeNull();
  });

  test('a wallet with no accounts is not drawn', () => {
    render(sheet({ wallets: [...wallets, { name: 'Empty wallet', accounts: [] }] }));
    expect(screen.queryByText('Empty wallet')).toBeNull();
  });

  test('no accounts: says so and cannot apply', () => {
    const onApply = vi.fn();
    render(sheet({ wallets: [], value: '', onApply }));
    expect(screen.getByText('No accounts to choose from')).toBeTruthy();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(apply()).toHaveProperty('disabled', true);
  });

  test('a blank balance is not drawn', () => {
    const hostile: Wallets = [
      {
        name: 'Wallet 1',
        accounts: [
          {
            id: 'h1',
            account: { icon: 'pizza', signer: 'software', name: 'Account 1', address },
            fiatBalance: ' ',
          },
        ],
      },
    ];
    render(sheet({ wallets: hostile, value: 'h1' }));
    expect(describedText(radios()[0] ?? list())).toBe(`Wallet 1 | ${address}`);
    expect(screen.queryByText('Balance')).toBeNull();
  });

  test('brings the checked account into view inside the list on open, once, never the page', () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    stubListLayout();
    const view = render(sheet({ wallets: manyWallets, value: 'm149' }));
    expect(trayBody().scrollTop).toBe(0);
    advanceTime(frameMs);
    const rowBottom = walletHeaderHeight + 150 * rowHeight;
    expect(trayBody().scrollTop).toBe(rowBottom - bodyHeight);
    trayBody().scrollTop = 0;
    view.rerender(sheet({ wallets: manyWallets, value: 'm150' }));
    advanceTime(frameMs);
    expect(trayBody().scrollTop).toBe(0);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  test('a checked account already in view moves nothing, so its wallet name stays', () => {
    stubListLayout();
    render(sheet({ wallets: manyWallets, value: 'm3' }));
    trayBody().scrollTop = 0;
    advanceTime(frameMs);
    expect(trayBody().scrollTop).toBe(0);
  });

  test('scrolls nothing when no account is checked, or when closed before the first frame', () => {
    stubListLayout();
    const view = render(sheet({ wallets: manyWallets, value: '' }));
    advanceTime(frameMs);
    expect(trayBody().scrollTop).toBe(0);
    view.unmount();
    const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    const cancelFrame = vi.spyOn(window, 'cancelAnimationFrame');
    const second = render(sheet({ wallets: manyWallets, value: 'm149' }));
    rect.mockClear();
    second.unmount();
    expect(cancelFrame).toHaveBeenCalledTimes(2);
    advanceTime(frameMs);
    expect(rect).not.toHaveBeenCalled();
  });

  test('two hundred accounts are one group with one tab stop', () => {
    render(sheet({ wallets: manyWallets, value: 'm149' }));
    expect(radios()).toHaveLength(manyCount);
    expect(list().getAttribute('tabindex')).toBe('0');
    expect(radios().filter(radio => radio.getAttribute('tabindex') === '0')).toHaveLength(0);
    expect(radios().filter(radio => radio.getAttribute('aria-checked') === 'true')).toHaveLength(1);
  });

  test('is a tall tray with its own height limit', () => {
    render(sheet());
    expect(screen.getByRole('dialog').style.maxHeight).toBe('calc(100% - 64px)');
    expect(trayBody().className).toContain('100vh');
  });

  test('focus goes to the title on open, not to an account or a button', () => {
    render(sheet());
    expect(document.activeElement?.textContent).toBe('Select account');
    expect(document.activeElement?.tagName).toBe('P');
  });
});
