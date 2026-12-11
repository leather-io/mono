import type { ComponentProps } from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import {
  ApprovalCaution,
  ApprovalCheck,
  ApprovalGuarantee,
  ApprovalInlineAction,
  ApprovalPermission,
} from './approval-notices.web';
import { ApprovalSourceCheck } from './approval-source.web';

const cautionTitle = 'Unrestricted';
const cautionBody = 'This contract can move any asset.';
const cautionDetails = 'No post-conditions limit what leaves your account.';
const strongBody = 'Only the amounts above can leave.';
const weakBody = 'Any asset can leave.';

type SourceStatus = ComponentProps<typeof ApprovalSourceCheck>['status'];
type GuaranteeKind = ComponentProps<typeof ApprovalGuarantee>['kind'];

function renderCautionWithOpenDetails() {
  render(
    <ApprovalCaution title={cautionTitle} details={cautionDetails}>
      {cautionBody}
    </ApprovalCaution>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Why this matters' }));
}

describe(ApprovalCaution.name, () => {
  test('keeps the details of a caution behind a footnote', () => {
    render(
      <ApprovalCaution title={cautionTitle} details={cautionDetails}>
        {cautionBody}
      </ApprovalCaution>
    );

    expect(screen.getByRole('status').textContent).toContain(cautionTitle);
    expect(screen.getByText(cautionBody)).toBeTruthy();
    expect(screen.queryByText(cautionDetails)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Why this matters' }));
    expect(screen.getByText(cautionDetails)).toBeTruthy();
  });

  test('names the details dialog and closes it with Close', () => {
    renderCautionWithOpenDetails();
    expect(screen.getByRole('dialog', { name: 'Why this matters' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText(cautionDetails)).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('closes the details with Escape', () => {
    renderCautionWithOpenDetails();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText(cautionDetails)).toBeNull();
  });

  test('opens the details on mouse hover', () => {
    render(<ApprovalCaution title={cautionTitle} details={cautionDetails} />);

    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Why this matters' }), {
      pointerType: 'mouse',
    });
    expect(screen.getByText(cautionDetails)).toBeTruthy();
  });

  test('keeps the details open on a second click', () => {
    renderCautionWithOpenDetails();

    fireEvent.click(screen.getByRole('button', { name: 'Why this matters' }));
    expect(screen.getByText(cautionDetails)).toBeTruthy();
  });

  test('shows the details of a blocking caution inline', () => {
    render(
      <ApprovalCaution title={cautionTitle} details={cautionDetails} tone="blocking">
        {cautionBody}
      </ApprovalCaution>
    );

    expect(screen.getByText(cautionDetails)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Why this matters' })).toBeNull();
  });

  test('names who reported it', () => {
    render(<ApprovalCaution title={cautionTitle} source="Chainalysis" />);

    expect(screen.getByRole('status').textContent).toContain('Reported by Chainalysis.');
  });
});

describe(ApprovalCheck.name, () => {
  test('shows its title and caption', () => {
    render(<ApprovalCheck title="Simulation passed" caption="Checked a moment ago" />);

    expect(screen.getByText('Simulation passed')).toBeTruthy();
    expect(screen.getByText('Checked a moment ago')).toBeTruthy();
  });
});

describe(ApprovalPermission.name, () => {
  test('shows the permission text', () => {
    render(<ApprovalPermission kind="cannot">Move your funds</ApprovalPermission>);

    expect(screen.getByText('Move your funds')).toBeTruthy();
  });
});

describe(ApprovalInlineAction.name, () => {
  test('calls onSelect when pressed', () => {
    const onSelect = vi.fn();
    render(<ApprovalInlineAction label="See the new fee" onSelect={onSelect} />);

    fireEvent.click(screen.getByRole('button', { name: 'See the new fee' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe(ApprovalGuarantee.name, () => {
  test.each<[GuaranteeKind, string]>([
    ['strict', 'Strict.'],
    ['account-only', 'Your account only.'],
    ['final', 'Outputs final.'],
    ['staking', 'Staking action.'],
  ])('labels the strong guarantee %s', (kind, label) => {
    render(<ApprovalGuarantee kind={kind}>{strongBody}</ApprovalGuarantee>);

    expect(screen.getByText(label).parentElement?.textContent).toContain(strongBody);
    expect(screen.queryByRole('status')).toBeNull();
  });

  test.each<[GuaranteeKind, string]>([
    ['unrestricted', 'Unrestricted'],
    ['open', 'Outputs can change'],
  ])('raises the weak guarantee %s as a caution', (kind, label) => {
    render(<ApprovalGuarantee kind={kind}>{weakBody}</ApprovalGuarantee>);

    expect(screen.getByRole('status').textContent).toContain(label);
    expect(screen.getByText(weakBody)).toBeTruthy();
  });
});

describe(ApprovalSourceCheck.name, () => {
  test.each<SourceStatus>(['clear', 'neutral', 'caution', 'blocked'])(
    'shows its title and caption and marks the status when %s',
    status => {
      const { container } = render(
        <ApprovalSourceCheck status={status} title="Source check" caption="From the site" />
      );

      expect(screen.getByText('Source check')).toBeTruthy();
      expect(screen.getByText('From the site')).toBeTruthy();
      expect(container.querySelector(`[data-source-status="${status}"]`)).toBeTruthy();
    }
  );
});
