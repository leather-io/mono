import { type ComponentProps, createRef } from 'react';

import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { ApprovalChoice, ApprovalChoiceList } from './approval-choice.web';
import { ApprovalDetailGroup, ApprovalDetailGroups } from './approval-detail-group.web';
import { ApprovalFingerprint } from './approval-fingerprint.web';
import { ApprovalAccountPicker } from './approval-identity.web';
import { ApprovalSigners } from './approval-signers.web';
import { ApprovalSwitchRow } from './approval-switch-row.web';

const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const bitcoinAddress = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';
const mixedCaseHash =
  '9C41e7b2D05aF36e8B17c4290dF5a6E3417bC82e5D9f0A6c3b84E1d27F56a09c0123456789AbCdEf';
const shortTailHash = mixedCaseHash.slice(0, 70);
const longUnbroken = 'x'.repeat(180);
const reversedName = 'Member\u202E dengiS';
const isolate = 'unicode-bidi_isolate';
const wraps = 'ov-wrap_anywhere';
const focusRing = 'focusVisible:leather-ring_2px';
const rowFocusRing =
  '[&:has([role=switch]:focus-visible)]:leather-ring_2px_solid_{colors.blue.action-primary-default}';
const rowFocusRingOffset = '[&:has([role=switch]:focus-visible)]:leather-ring-o_2px';
const pressable = 'cursor_pointer';
const filledCard = 'bg_ink.background-secondary';
const filledSegment = '[class*="bg_green.action-primary-default"]';
const shorteningStyles = ['nowrap', 'trunc_', 'lc_', 'tov_', 'ov_hidden', 'title=', '…'];
const account: ComponentProps<typeof ApprovalAccountPicker>['account'] = {
  icon: 'pizza',
  signer: 'software',
};

function expectNothingShortened(container: HTMLElement) {
  shorteningStyles.forEach(style => expect(container.innerHTML).not.toContain(style));
}

function describedText(element: HTMLElement) {
  return element.ownerDocument.getElementById(String(element.getAttribute('aria-describedby')))
    ?.textContent;
}

function renderChoices(value: string, onValueChange = vi.fn()) {
  return {
    onValueChange,
    ...render(
      <ApprovalChoiceList label="Fee speed" value={value} onValueChange={onValueChange}>
        <ApprovalChoice
          value="standard"
          label="Standard"
          caption={['Estimated by Leather', 'About 10 min']}
          amount={{ value: '0.003000', symbol: 'STX' }}
          amountCaption="< $0.01"
        />
        <ApprovalChoice value="custom" label="Custom" icon={<svg data-testid="icon" />}>
          <input aria-label="Custom fee" />
        </ApprovalChoice>
      </ApprovalChoiceList>
    ),
  };
}

describe(ApprovalChoiceList.name, () => {
  test('is a named radio group whose state comes from value', () => {
    renderChoices('standard');
    expect(screen.getByRole('radiogroup', { name: 'Fee speed' })).toBeTruthy();
    const radios = screen.getAllByRole('radio');
    expect(radios.map(radio => radio.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(radios.map(radio => radio.tagName)).toEqual(['BUTTON', 'BUTTON']);
    radios.forEach(radio => expect(radio.className).toContain(focusRing));
  });

  test('names each choice by its label and describes it by amount and captions', () => {
    renderChoices('standard');
    const radio = screen.getByRole('radio', { name: 'Standard' });
    expect(describedText(radio)).toBe('0.003000 STX< $0.01Estimated by LeatherAbout 10 min');
  });

  test('has no description when a choice is only a label', () => {
    render(
      <ApprovalChoiceList label="Fee" value="a" onValueChange={vi.fn()}>
        <ApprovalChoice value="a" label="A" />
      </ApprovalChoiceList>
    );
    expect(screen.getByRole('radio').hasAttribute('aria-describedby')).toBe(false);
  });

  test('reports the pressed choice and does not select by itself', () => {
    const { onValueChange } = renderChoices('standard');
    fireEvent.click(screen.getByRole('radio', { name: 'Custom' }));
    expect(onValueChange).toHaveBeenCalledWith('custom');
    expect(screen.getByRole('radio', { name: 'Custom' }).getAttribute('aria-checked')).toBe(
      'false'
    );
  });

  test.each(['standard', 'custom'])('sends focus on the group to the %s choice', value => {
    renderChoices(value);
    screen.getByRole('radiogroup').focus();
    expect(document.activeElement?.getAttribute('value')).toBe(value);
    expect(document.activeElement?.getAttribute('aria-checked')).toBe('true');
  });

  test('shows the children of the selected choice only, outside the radio', () => {
    const { unmount } = renderChoices('standard');
    expect(screen.queryByLabelText('Custom fee')).toBeNull();
    unmount();
    renderChoices('custom');
    expect(screen.getByLabelText('Custom fee').closest('button')).toBeNull();
  });

  test('draws the mark after the label in one row, filled only when selected', () => {
    renderChoices('standard');
    const [selected, other] = screen.getAllByRole('radio');
    const label = within(selected).getByText('Standard');
    const mark = label.nextElementSibling;
    expect(mark?.hasAttribute('aria-hidden')).toBe(true);
    expect(mark?.className).toContain('flex-sh_0');
    expect(label.className).toContain('flex_1');
    expect(label.parentElement?.className).toContain('ai_flex-start');
    expect(label.parentElement?.className).not.toContain('flex-wrap');
    expect(mark?.className).toContain('bd-c_ink.action-primary-default');
    expect(mark?.children).toHaveLength(1);
    const otherMark = within(other).getByText('Custom').nextElementSibling;
    expect(otherMark?.className).toContain('bd-c_ink.border-default');
    expect(otherMark?.children).toHaveLength(0);
  });

  test('centres an avatar and tops a tile', () => {
    render(
      <ApprovalChoiceList label="Fee" value="a" onValueChange={vi.fn()}>
        <ApprovalChoice value="a" label="A" avatar={<svg data-testid="avatar" />} />
        <ApprovalChoice value="b" label="B" icon={<svg data-testid="tile" />} />
      </ApprovalChoiceList>
    );
    expect(screen.getByTestId('avatar').closest('[data-align]')?.getAttribute('data-align')).toBe(
      'middle'
    );
    expect(screen.getByTestId('tile').closest('[data-align]')?.getAttribute('data-align')).toBe(
      'top'
    );
    expect(screen.getByTestId('tile').closest('[class*="bdr_round"]')).toBeTruthy();
    expect(screen.getByTestId('avatar').closest('[class*="bdr_round"]')).toBeNull();
  });

  test('shows a long or reversed label in full, isolated', () => {
    const { container } = render(
      <ApprovalChoiceList label="Fee" value="a" onValueChange={vi.fn()}>
        <ApprovalChoice value="a" label={longUnbroken} caption={longUnbroken} />
        <ApprovalChoice value="b" label={reversedName} />
      </ApprovalChoiceList>
    );
    expect(screen.getByRole('radio', { name: longUnbroken })).toBeTruthy();
    expect(screen.getByText(reversedName).className).toContain(isolate);
    expect(screen.getByText(reversedName).className).toContain(wraps);
    expectNothingShortened(container);
  });

  test('names a choice with a blank label by a fixed text', () => {
    render(
      <ApprovalChoiceList label="Fee" value="a" onValueChange={vi.fn()}>
        <ApprovalChoice value="a" label={' \u200B'} />
      </ApprovalChoiceList>
    );
    expect(screen.getByRole('radio', { name: 'Unnamed option' })).toBeTruthy();
  });

  test('draws nothing for a choice outside a list', () => {
    const { container } = render(<ApprovalChoice value="a" label="A" />);
    expect(container.innerHTML).toBe('');
  });
});

describe(ApprovalSwitchRow.name, () => {
  test('is a switch named by its title and described by its caption', () => {
    render(
      <ApprovalSwitchRow
        title="Use Testnet"
        caption="Leave this off for Mainnet."
        isChecked={false}
        onCheckedChange={vi.fn()}
      />
    );
    const control = screen.getByRole('switch', { name: 'Use Testnet' });
    expect(control.getAttribute('aria-checked')).toBe('false');
    expect(describedText(control)).toBe('Leave this off for Mainnet.');
  });

  test('has no description without a caption', () => {
    render(<ApprovalSwitchRow title="Use Testnet" isChecked={false} onCheckedChange={vi.fn()} />);
    expect(screen.getByRole('switch').hasAttribute('aria-describedby')).toBe(false);
  });

  test('shows on after a remount while the parent holds on', () => {
    const first = render(<ApprovalSwitchRow title="T" isChecked onCheckedChange={vi.fn()} />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
    first.unmount();
    render(<ApprovalSwitchRow title="T" isChecked onCheckedChange={vi.fn()} />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  test('reports a press on the switch or the label and keeps the state it is given', () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <ApprovalSwitchRow title="Use Testnet" isChecked={false} onCheckedChange={onCheckedChange} />
    );
    const control = screen.getByRole('switch');
    fireEvent.click(control);
    expect(onCheckedChange.mock.calls).toEqual([[true]]);
    expect(control.getAttribute('aria-checked')).toBe('false');
    rerender(<ApprovalSwitchRow title="Use Testnet" isChecked onCheckedChange={onCheckedChange} />);
    expect(control.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByText('Use Testnet'));
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  test('draws the system focus ring on the row when the switch has keyboard focus', () => {
    render(<ApprovalSwitchRow title="T" isChecked={false} onCheckedChange={vi.fn()} />);
    const row = screen.getByRole('switch').closest(`[class*="${filledCard}"]`);
    expect(row?.className).toContain(rowFocusRing);
    expect(row?.className).toContain(rowFocusRingOffset);
  });

  test('keeps the icon and the switch outside the label', () => {
    render(
      <ApprovalSwitchRow
        title="Use Testnet"
        icon={<svg data-testid="icon" />}
        isChecked={false}
        onCheckedChange={vi.fn()}
      />
    );
    expect(screen.getByTestId('icon').closest('label')).toBeNull();
    expect(screen.getByRole('switch').closest('label')).toBeNull();
  });

  test('wraps a long title and caption and isolates the title', () => {
    const { container } = render(
      <ApprovalSwitchRow
        title={longUnbroken}
        caption={longUnbroken}
        isChecked={false}
        onCheckedChange={vi.fn()}
      />
    );
    expect(screen.getByRole('switch', { name: longUnbroken })).toBeTruthy();
    expect(container.querySelector('label')?.className).toContain(wraps);
    expect(container.querySelector('label')?.className).toContain(isolate);
    expectNothingShortened(container);
  });
});

describe(ApprovalAccountPicker.name, () => {
  test('without onChange is a filled card with no control, no cue and no pressable look', () => {
    const { container } = render(
      <ApprovalAccountPicker account={account} name="Account 1" address={address} />
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText('Change')).toBeNull();
    expect(screen.getByText('Account')).toBeTruthy();
    expect(screen.getByText('Account 1')).toBeTruthy();
    expect(container.firstElementChild?.className).toContain(filledCard);
    expect(container.innerHTML).not.toContain(pressable);
    expect(container.querySelectorAll('[tabindex]')).toHaveLength(0);
  });

  test('with onChange is one button that states what it opens and whether it is open', () => {
    const onChange = vi.fn();
    const triggerRef = createRef<HTMLButtonElement>();
    const { rerender } = render(
      <ApprovalAccountPicker
        account={account}
        name="Account 1"
        address={address}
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
        account={account}
        name="Account 1"
        address={address}
        isOpen
        onChange={onChange}
      />
    );
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('true');
  });

  test('describes the button by name, Connected and both addresses, Stacks first', () => {
    render(
      <ApprovalAccountPicker
        account={account}
        name="Account 1"
        address={address}
        bitcoinAddress={bitcoinAddress}
        isConnected
        isOpen={false}
        onChange={vi.fn()}
      />
    );
    expect(describedText(screen.getByRole('button'))).toBe(
      `Account 1Connected${address}${bitcoinAddress}`
    );
  });

  test('shows both addresses in full, each isolated', () => {
    const { container } = render(
      <ApprovalAccountPicker
        account={account}
        name="Account 1"
        address={address}
        bitcoinAddress={bitcoinAddress}
      />
    );
    [address, bitcoinAddress].forEach(value => {
      const element = screen.getByText(value);
      expect(element.textContent).toBe(value);
      expect(element.className).toContain(isolate);
      expect(element.className).toContain(wraps);
    });
    expectNothingShortened(container);
  });

  test('draws the Connected badge only when connected', () => {
    const { rerender } = render(
      <ApprovalAccountPicker account={account} name="Account 1" address={address} />
    );
    expect(screen.queryByText('Connected')).toBeNull();
    rerender(
      <ApprovalAccountPicker account={account} name="Account 1" address={address} isConnected />
    );
    expect(screen.getByText('Connected')).toBeTruthy();
  });

  test('isolates the name so it cannot reorder the badge or the address', () => {
    render(
      <ApprovalAccountPicker account={account} name={reversedName} address={address} isConnected />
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
      <ApprovalAccountPicker account={account} name="Account 1" address={value} />
    );
    expect(screen.getByText('No address')).toBeTruthy();
    expect(container.textContent).toBe('AccountAccount 1No address');
  });

  test.each([
    ['a contract principal', `${address}.pool-v2`],
    ['a Taproot address', 'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297'],
    ['an upper-case bech32 address', 'BC1QAR0SRRR7XFKVY5L643LYDNW9RE59GTZZWF5MDQ'],
  ])('shows %s in full', (_, value) => {
    render(<ApprovalAccountPicker account={account} name="Account 1" address={value} />);
    expect(screen.getByText(value).textContent).toBe(value);
    expect(screen.queryByText('No address')).toBeNull();
  });

  test('judges each address on its own', () => {
    render(
      <ApprovalAccountPicker
        account={account}
        name="Account 1"
        address={address}
        bitcoinAddress=" "
      />
    );
    expect(screen.getByText(address)).toBeTruthy();
    expect(screen.getByText('No address')).toBeTruthy();
  });

  test('shows a fixed text for a blank name, also in the button name', () => {
    render(
      <ApprovalAccountPicker
        account={account}
        name={' \u200B'}
        address={address}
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

describe(ApprovalDetailGroups.name, () => {
  test('gives each group a level 3 heading and keeps groups and rows in order', () => {
    const { container } = render(
      <ApprovalDetailGroups>
        <ApprovalDetailGroup label="Call">
          <p>Contract</p>
          <p>Function</p>
        </ApprovalDetailGroup>
        <ApprovalDetailGroup label={longUnbroken}>
          <p>Nonce</p>
        </ApprovalDetailGroup>
      </ApprovalDetailGroups>
    );
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings.map(heading => heading.textContent)).toEqual(['Call', longUnbroken]);
    expect(headings[1]?.className).toContain(wraps);
    const rows = Array.from(headings[0]?.nextElementSibling?.children ?? []);
    expect(rows.map(row => row.textContent)).toEqual(['Contract', 'Function']);
    expect(container.textContent).toBe(`CallContractFunction${longUnbroken}Nonce`);
    expectNothingShortened(container);
  });
});

function fingerprintLines(container: HTMLElement) {
  const visual = container.querySelector('[aria-hidden="true"]');
  return Array.from(visual?.children ?? []).map(line =>
    Array.from(line.children).map(group => group.textContent)
  );
}

describe(ApprovalFingerprint.name, () => {
  test('shows every character in its own case, four to a group, sixteen to a line', () => {
    const { container } = render(<ApprovalFingerprint label="Hash" value={mixedCaseHash} />);
    const lines = fingerprintLines(container);
    expect(lines).toHaveLength(5);
    lines.forEach(groups => {
      expect(groups).toHaveLength(4);
      groups.forEach(group => expect(group).toHaveLength(4));
    });
    expect(lines.flat().join('')).toBe(mixedCaseHash);
    expect(screen.getByText('Hash')).toBeTruthy();
    expectNothingShortened(container);
  });

  test('reads the whole value to a screen reader character by character', () => {
    const { container } = render(<ApprovalFingerprint label="Hash" value={mixedCaseHash} />);
    const spoken = container.querySelector('[aria-hidden="true"] + span');
    expect(spoken?.textContent).toBe(mixedCaseHash.split('').join(' '));
    expect(spoken?.className).toContain('sr_true');
    expect(spoken?.closest('[aria-hidden]')).toBeNull();
  });

  test('shows a value of odd length', () => {
    const { container } = render(<ApprovalFingerprint label="Hash" value="9c41e" />);
    expect(fingerprintLines(container)).toEqual([['9c41', 'e']]);
    expect(screen.queryByText('Not available')).toBeNull();
  });

  test('keeps a short last group and a short last line', () => {
    const { container } = render(<ApprovalFingerprint label="Hash" value={shortTailHash} />);
    const lines = fingerprintLines(container);
    expect(lines).toHaveLength(5);
    expect(lines[4]).toEqual([shortTailHash.slice(64, 68), shortTailHash.slice(68)]);
    expect(lines[4]?.[1]).toHaveLength(2);
    expect(lines.flat().join('')).toBe(shortTailHash);
  });

  test.each([
    ['blank', ''],
    ['white space only', '  '],
    ['a space inside', '9c41 e7b2'],
    ['a right-to-left override', '9c41\u202Ee7b2'],
    ['a zero-width character', '9c41\u200Be7b2'],
    ['a character outside hex', '9c41g7b2'],
    ['a prefix', '0x9c41e7b2'],
    ['a leading space', ' 9c41e7b2'],
    ['a trailing space', '9c41e7b2 '],
    ['an emoji', '9c41\u{1F600}e7b2'],
    ['a line break', '9c41\ne7b2'],
  ])('shows Not available for a value with %s', (_, value) => {
    const { container } = render(<ApprovalFingerprint label="Hash" value={value} caption="c" />);
    expect(screen.getByText('Not available')).toBeTruthy();
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(container.textContent).toBe('HashNot availablec');
  });
});

type Signers = ComponentProps<typeof ApprovalSigners>['signers'];
const threeSigners: Signers = [
  { name: 'Member 2', device: 'ledger', status: 'signed', detail: 'proposed it' },
  { name: 'Account 1 (you)', device: 'extension', status: 'signing', account },
  { name: 'Member 3', device: 'mobile', status: 'waiting' },
];
type SignerStatus = Signers[number]['status'];
const statusCases: [SignerStatus, string, string, string][] = [
  ['signed', 'Signed', 'checkmark-circle', 'green-action-primary-default'],
  ['waiting', 'Waiting', '/circle-16', 'ink-text-non-interactive'],
  ['declined', 'Declined', 'error-circle', 'red-action-primary-default'],
  ['signing', 'Signing now', 'pencil', 'ink-text-primary'],
  ['not-needed', 'Not needed', '/circle-16', 'ink-text-non-interactive'],
];
type SignerDevice = Signers[number]['device'];
const deviceCases: [SignerDevice, string][] = [
  ['extension', 'Leather extension'],
  ['ledger', 'Ledger'],
  ['mobile', 'Leather mobile'],
];

function signerRows(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[class*="grid-area_name"]')).map(
    name => name.parentElement
  );
}

describe(ApprovalSigners.name, () => {
  test('counts signatures and states the rule', () => {
    render(<ApprovalSigners required={2} signers={threeSigners} caption="Yours makes 2 of 2." />);
    expect(screen.getByText('1 of 2 signatures')).toBeTruthy();
    expect(screen.getByText('2 of 3 signers must sign')).toBeTruthy();
    expect(screen.getByText('Yours makes 2 of 2.')).toBeTruthy();
  });

  test('draws rows in the given order, each with its own device, detail and status', () => {
    const { container } = render(<ApprovalSigners required={2} signers={threeSigners} />);
    expect(signerRows(container).map(row => row?.textContent)).toEqual([
      'Member 2Ledger · proposed itSigned',
      'Account 1 (you)Leather extensionSigning now',
      'Member 3Leather mobileWaiting',
    ]);
  });

  test.each(statusCases)(
    'draws the %s status as text with its own icon',
    (status, label, icon, color) => {
      render(<ApprovalSigners required={1} signers={[{ name: 'M', device: 'ledger', status }]} />);
      const mark = screen.getByText(label).previousElementSibling;
      expect(mark?.hasAttribute('aria-hidden')).toBe(true);
      expect(mark?.innerHTML).toContain(icon);
      expect(mark?.innerHTML).toContain(color);
      expect(screen.getByText(label).parentElement?.className).toContain('grid-area_status');
    }
  );

  test.each(deviceCases)('names the %s device', (device, label) => {
    render(<ApprovalSigners required={1} signers={[{ name: 'M', device, status: 'waiting' }]} />);
    expect(screen.getByText(label)).toBeTruthy();
  });

  test('keeps name and status in separate columns of one row', () => {
    const { container } = render(<ApprovalSigners required={2} signers={threeSigners} />);
    const [row] = signerRows(container);
    expect(row?.className).toContain('d_grid');
    expect(row?.className).toContain('leather-grid-tc_auto_minmax(0,_1fr)_auto ');
    expect(row?.className).toContain('leather-grid-template-areas_"avatar_name_status"');
    expect(row?.className).toContain(
      '[@container_(max-width:_220px)]:leather-grid-template-areas_"status_status"_"avatar_name"'
    );
    expect(row?.className).toContain(
      '[@container_(max-width:_220px)]:leather-grid-tc_auto_minmax(0,_1fr)'
    );
    expect(row?.parentElement?.className).toContain('cq-t_inline-size');
    expect(
      Array.from(row?.children ?? []).map(child => child.className.match(/grid-area_\w+/)?.[0])
    ).toEqual(['grid-area_avatar', 'grid-area_name', 'grid-area_status']);
    expect(screen.getByText('Member 2').closest('[class*="grid-area_status"]')).toBeNull();
  });

  test('shows the true number signed, also above the number required', () => {
    const signers: Signers = [
      { name: 'A', device: 'ledger', status: 'signed' },
      { name: 'B', device: 'ledger', status: 'signed' },
      { name: 'C', device: 'ledger', status: 'signed' },
    ];
    const { container } = render(<ApprovalSigners required={2} signers={signers} />);
    expect(screen.getByText('3 of 2 signatures')).toBeTruthy();
    expect(container.querySelectorAll(filledSegment)).toHaveLength(2);
  });

  test('says how many declined, and when the threshold cannot be met', () => {
    const declined: Signers = [
      { name: 'A', device: 'ledger', status: 'declined' },
      { name: 'B', device: 'ledger', status: 'waiting' },
      { name: 'C', device: 'ledger', status: 'waiting' },
    ];
    const { rerender } = render(<ApprovalSigners required={2} signers={declined} />);
    expect(screen.getByText('2 of 3 signers must sign · 1 declined')).toBeTruthy();
    rerender(<ApprovalSigners required={3} signers={declined} />);
    expect(screen.getByText('3 of 3 signers must sign · can no longer pass')).toBeTruthy();
  });

  test('fills one meter segment per signature and none for a declined signer', () => {
    const signers: Signers = [
      { name: 'A', device: 'ledger', status: 'declined' },
      { name: 'B', device: 'ledger', status: 'signed' },
      { name: 'C', device: 'ledger', status: 'signing' },
    ];
    const { container } = render(<ApprovalSigners required={3} signers={signers} />);
    const meter = container.querySelector('[class*="w_64px"]');
    expect(meter?.getAttribute('aria-hidden')).toBe('true');
    expect(meter?.children).toHaveLength(3);
    expect(meter?.querySelectorAll(filledSegment)).toHaveLength(1);
    expect(meter?.firstElementChild?.className).toContain('bg_green.action-primary-default');
  });

  test('draws the meter up to 8 required signatures and not above', () => {
    const { container, rerender } = render(<ApprovalSigners required={8} signers={threeSigners} />);
    expect(container.querySelector('[class*="w_64px"]')?.children).toHaveLength(8);
    rerender(<ApprovalSigners required={9} signers={threeSigners} />);
    expect(container.querySelector('[class*="w_64px"]')).toBeNull();
    expect(screen.getByText('1 of 9 signatures')).toBeTruthy();
  });

  test.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 1e21])(
    'shows a fixed text and no meter when required is %s',
    required => {
      const { container } = render(<ApprovalSigners required={required} signers={threeSigners} />);
      expect(screen.getByText('Signature count unavailable')).toBeTruthy();
      expect(container.querySelector('[class*="w_64px"]')).toBeNull();
      expect(container.textContent).not.toContain('signatures');
      expect(container.textContent).not.toContain('must sign');
      expect(signerRows(container)).toHaveLength(3);
    }
  );

  test('shows names and details in full, isolated, and keeps equal names apart', () => {
    const signers: Signers = [
      { name: longUnbroken, device: 'ledger', status: 'signed', detail: longUnbroken },
      { name: reversedName, device: 'mobile', status: 'declined', detail: reversedName },
      { name: reversedName, device: 'mobile', status: 'waiting' },
      { name: '', device: 'ledger', status: 'waiting', detail: ' \u200B' },
    ];
    const { container } = render(<ApprovalSigners required={2} signers={signers} />);
    const [name, detail] = screen.getAllByText(longUnbroken);
    expect(name?.className).toContain(isolate);
    expect(detail?.className).toContain(isolate);
    expect(detail?.parentElement?.textContent).toBe(`Ledger · ${longUnbroken}`);
    expect(screen.getAllByText(reversedName)).toHaveLength(3);
    expect(signerRows(container)[3]?.textContent).toBe('Unnamed signerLedgerWaiting');
    expectNothingShortened(container);
  });

  test('has nothing to press', () => {
    const { container } = render(<ApprovalSigners required={2} signers={threeSigners} />);
    expect(container.querySelectorAll('button, a, [tabindex]')).toHaveLength(0);
  });
});
