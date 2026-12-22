import type { ComponentProps } from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import {
  ApprovalCaution,
  ApprovalGuarantee,
  ApprovalInlineAction,
  ApprovalWeakGuarantee,
} from './approval-notices.web';
import { ApprovalSourceCheck } from './approval-source.web';

const cautionTitle = 'Unrestricted';
const cautionBody = 'This contract can move any asset.';
const cautionDetails = 'No post-conditions limit what leaves your account.';
const strongBody = 'Only the amounts above can leave.';
const weakBody = 'Any asset can leave.';

type SourceStatus = ComponentProps<typeof ApprovalSourceCheck>['status'];
type GuaranteeKind = ComponentProps<typeof ApprovalGuarantee>['kind'];
type WeakGuaranteeKind = ComponentProps<typeof ApprovalWeakGuarantee>['kind'];

function renderCautionWithDetails() {
  render(
    <ApprovalCaution title={cautionTitle} explanation={cautionDetails}>
      {cautionBody}
    </ApprovalCaution>
  );
  return screen.getByRole('button', { name: 'Why this matters' });
}

describe(ApprovalCaution.name, () => {
  test('keeps the explanation of a caution behind a footnote', () => {
    const trigger = renderCautionWithDetails();

    expect(screen.getByRole('status').textContent).toContain(cautionTitle);
    expect(screen.getByText(cautionBody)).toBeTruthy();
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.click(trigger);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toBe(cautionDetails);
    expect(trigger.getAttribute('aria-describedby')).toBe(tooltip.id);
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  test('opens on keyboard focus and closes with Escape while retaining focus', () => {
    const trigger = renderCautionWithDetails();
    act(() => trigger.focus());
    expect(screen.getByRole('tooltip').textContent).toBe(cautionDetails);

    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  test('opens on mouse hover and closes when the pointer leaves', async () => {
    const trigger = renderCautionWithDetails();
    fireEvent.pointerMove(trigger, { pointerType: 'mouse' });
    expect((await screen.findByRole('tooltip')).textContent).toBe(cautionDetails);

    fireEvent.pointerOut(trigger, {
      pointerType: 'mouse',
      clientX: 200,
      clientY: 200,
      relatedTarget: document.body,
    });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('opens on a tap and dismisses on a second tap', () => {
    const trigger = renderCautionWithDetails();

    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.pointerUp(trigger, { pointerType: 'touch' });
    fireEvent.click(trigger, { detail: 1 });
    expect(screen.getByRole('tooltip').textContent).toBe(cautionDetails);

    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.pointerUp(trigger, { pointerType: 'touch' });
    fireEvent.click(trigger, { detail: 1 });
    expect(screen.queryByRole('tooltip')).toBeNull();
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
});

describe(ApprovalWeakGuarantee.name, () => {
  test.each<[WeakGuaranteeKind, string]>([
    ['unrestricted', 'Unrestricted'],
    ['open', 'Outputs can change'],
  ])('raises the weak guarantee %s as a caution', (kind, label) => {
    render(<ApprovalWeakGuarantee kind={kind}>{weakBody}</ApprovalWeakGuarantee>);

    expect(screen.getByRole('status').textContent).toContain(label);
    expect(screen.getByText(weakBody)).toBeTruthy();
  });
});

describe(ApprovalSourceCheck.name, () => {
  test.each<[SourceStatus, string]>([
    ['clear', 'checkmark-circle'],
    ['neutral', 'info-circle'],
    ['caution', 'error-triangle'],
    ['blocked', 'error-triangle'],
  ])('shows its title and caption and marks the status when %s', (status, icon) => {
    const { container } = render(
      <ApprovalSourceCheck status={status} title="Source check" caption="From the site" />
    );

    expect(screen.getByText('Source check')).toBeTruthy();
    expect(screen.getByText('From the site')).toBeTruthy();
    expect(container.innerHTML).toContain(icon);
  });
});
