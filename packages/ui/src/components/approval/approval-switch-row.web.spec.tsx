import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { ApprovalSwitchRow } from './approval-switch-row.web';
import { expectNothingShortened, longUnbroken } from './approval.test-utils.web';

const isolate = 'unicode-bidi_isolate';
const wraps = 'ov-wrap_anywhere';
function describedText(element: HTMLElement) {
  return element.ownerDocument.getElementById(String(element.getAttribute('aria-describedby')))
    ?.textContent;
}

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
