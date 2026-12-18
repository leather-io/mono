import { type ComponentProps, createRef } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { ApprovalAccountCard, ApprovalAccountPicker } from './approval-identity.web';

const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const bitcoinAddress = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const shortAddress = 'SP2J…9EJ7';
const shortBitcoinAddress = 'bc1q…5mdq';
const reversedName = 'Member\u202E dengiS';
const isolate = 'unicode-bidi_isolate';
const wraps = 'ov-wrap_anywhere';
const focusRing = 'focusVisible:leather-ring_2px';
const pressable = 'cursor_pointer';
const filledCard = 'bg_ink.background-secondary';
const account: Omit<ComponentProps<typeof ApprovalAccountPicker>['account'], 'name' | 'address'> = {
  icon: 'pizza',
  signer: 'software',
};

function describedText(element: HTMLElement) {
  return element.ownerDocument.getElementById(String(element.getAttribute('aria-describedby')))
    ?.textContent;
}

describe(ApprovalAccountPicker.name, () => {
  test('the card is a filled card with no control, no cue and no pressable look', () => {
    const { container } = render(
      <ApprovalAccountCard account={{ ...account, name: 'Account 1', address }} />
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.getByText('Account')).toBeTruthy();
    expect(screen.getByText('Account 1')).toBeTruthy();
    expect(container.firstElementChild?.className).toContain(filledCard);
    expect(container.innerHTML).not.toContain(pressable);
    expect(container.querySelectorAll('[tabindex]')).toHaveLength(0);
  });

  test('the picker is one button that states what it opens and whether it is open', () => {
    const onChange = vi.fn();
    const triggerRef = createRef<HTMLButtonElement>();
    const { rerender } = render(
      <ApprovalAccountPicker
        account={{ ...account, name: 'Account 1', address }}
        isOpen={false}
        triggerRef={triggerRef}
        onChange={onChange}
      />
    );
    const button = screen.getByRole('button', { name: 'Change account, currently Account 1' });
    expect(triggerRef.current).toBe(button);
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.className).toContain(focusRing);
    expect(button.className).toContain(pressable);
    expect(button.querySelectorAll('button, a, input')).toHaveLength(0);
    expect(screen.getByText('Change')).toBeTruthy();
    fireEvent.click(button);
    expect(onChange).toHaveBeenCalledTimes(1);
    rerender(
      <ApprovalAccountPicker
        account={{ ...account, name: 'Account 1', address }}
        isOpen
        onChange={onChange}
      />
    );
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('true');
  });

  test('describes the button by name, Connected and both addresses, Stacks first', () => {
    render(
      <ApprovalAccountPicker
        account={{ ...account, name: 'Account 1', address }}
        bitcoinAddress={bitcoinAddress}
        isConnected
        isOpen={false}
        onChange={vi.fn()}
      />
    );
    expect(describedText(screen.getByRole('button'))).toBe(
      `Account 1Connected${shortAddress}·${shortBitcoinAddress}`
    );
  });

  test('names a Ledger account in the description of the button and in the card', () => {
    const ledgerAccount: ComponentProps<typeof ApprovalAccountPicker>['account'] = {
      ...account,
      signer: 'ledger',
      name: 'Account 1',
      address,
    };
    const { unmount } = render(
      <ApprovalAccountPicker account={ledgerAccount} isOpen={false} onChange={vi.fn()} />
    );
    expect(describedText(screen.getByRole('button'))).toBe(`Account 1Ledger${shortAddress}`);
    unmount();
    const { container } = render(<ApprovalAccountCard account={ledgerAccount} />);
    expect(container.textContent).toBe(`AccountAccount 1Ledger${shortAddress}`);
    expect(screen.getByText('Ledger').className).toContain('sr_true');
  });

  test('shows both addresses in the short form, each isolated', () => {
    const { container } = render(
      <ApprovalAccountCard
        account={{ ...account, name: 'Account 1', address }}
        bitcoinAddress={bitcoinAddress}
      />
    );
    [shortAddress, shortBitcoinAddress].forEach(value => {
      const element = screen.getByText(value);
      expect(element.className).toContain(isolate);
      expect(element.className).toContain(wraps);
    });
    expect(container.textContent).not.toContain(address);
    expect(container.textContent).not.toContain(bitcoinAddress);
  });

  test('draws the Connected badge only when connected', () => {
    const { rerender } = render(
      <ApprovalAccountCard account={{ ...account, name: 'Account 1', address }} />
    );
    expect(screen.queryByText('Connected')).toBeNull();
    rerender(
      <ApprovalAccountCard account={{ ...account, name: 'Account 1', address }} isConnected />
    );
    expect(screen.getByText('Connected')).toBeTruthy();
  });

  test('isolates the name so it cannot reorder the badge or the address', () => {
    render(
      <ApprovalAccountCard account={{ ...account, name: reversedName, address }} isConnected />
    );
    const name = screen.getByText(reversedName);
    expect(name.className).toContain(isolate);
    expect(name.contains(screen.getByText('Connected'))).toBe(false);
  });

  test.each([
    ['empty', ''],
    ['invisible', '\u2800'],
    ['holding a space', 'SP2J6ZY48GV1 EZ5V2V5RB9MP66SW86PYKKNRV9EJ7'],
    ['holding a line break', `${address}\n${bitcoinAddress}`],
    ['holding a no-break space', `SP2J\u00A06ZY4`],
    ['holding Braille blanks', `${address}\u2800\u2800\u2800${bitcoinAddress}`],
    ['holding a Hangul filler', `SP2J\u31646ZY4`],
    ['holding a zero-width character', `SP2J\u200B6ZY4`],
    ['holding a right-to-left override', `SP2J\u202E6ZY4`],
    ['holding a letter outside ASCII', `SP2J\u04306ZY4`],
  ])('draws No address for an address that is %s', (_, value) => {
    const { container } = render(
      <ApprovalAccountCard account={{ ...account, name: 'Account 1', address: value }} />
    );
    expect(screen.getByText('No address')).toBeTruthy();
    expect(container.textContent).toBe('AccountAccount 1No address');
  });

  test.each([
    ['a contract principal', `${address}.pool-v2`, 'SP2J…9EJ7.pool-v2'],
    [
      'a Taproot address',
      'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297',
      'bc1p…3297',
    ],
    ['an upper-case bech32 address', 'BC1QAR0SRRR7XFKVY5L643LYDNW9RE59GTZZWF5MDQ', 'BC1Q…5MDQ'],
  ])('shows %s in the short form', (_, value, shown) => {
    render(<ApprovalAccountCard account={{ ...account, name: 'Account 1', address: value }} />);
    expect(screen.getByText(shown).textContent).toBe(shown);
    expect(screen.queryByText('No address')).toBeNull();
  });

  test('judges each address on its own', () => {
    render(
      <ApprovalAccountCard
        account={{ ...account, name: 'Account 1', address }}
        bitcoinAddress=" "
      />
    );
    expect(screen.getByText(shortAddress)).toBeTruthy();
    expect(screen.getByText('No address')).toBeTruthy();
  });

  test('shows a fixed text for a blank name, also in the button name', () => {
    render(
      <ApprovalAccountPicker
        account={{ ...account, name: ' \u200B', address }}
        isOpen={false}
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText('Unnamed account')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Change account, currently Unnamed account' })
    ).toBeTruthy();
  });
});
