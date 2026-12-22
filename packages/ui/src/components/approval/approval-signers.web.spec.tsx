import { type ComponentProps } from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import type { ApprovalAccountPicker } from './approval-identity.web';
import { ApprovalSigners } from './approval-signers.web';
import { expectNothingShortened, longUnbroken } from './approval.test-utils.web';

const reversedName = 'Member\u202E dengiS';
const isolate = 'unicode-bidi_isolate';
const filledSegment = '[class*="bg_green.action-primary-default"]';
const account: Omit<ComponentProps<typeof ApprovalAccountPicker>['account'], 'name' | 'address'> = {
  icon: 'pizza',
  signer: 'software',
};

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
