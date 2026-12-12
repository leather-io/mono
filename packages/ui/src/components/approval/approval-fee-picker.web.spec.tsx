import { type ComponentProps, act, createRef } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalFeePicker } from './approval-fee-picker.web';

type PickerProps = ComponentProps<typeof ApprovalFeePicker>;

const armTimeMs = 860;
const longUnbroken = 'x'.repeat(180);
const options: PickerProps['options'] = [
  {
    id: 'slow',
    speed: 'slow',
    label: 'Slow',
    amount: { value: '0.001000', symbol: 'STX' },
    fiat: '< $0.01',
    caption: 'About 30 min',
  },
  {
    id: 'standard',
    speed: 'standard',
    label: 'Standard',
    amount: { value: '0.003000', symbol: 'STX' },
    fiat: '< $0.01',
    caption: 'About 10 min',
  },
  {
    id: 'fast',
    speed: 'fast',
    label: 'Fast',
    amount: { value: '9.000000', symbol: 'STX' },
    fiat: '$7.31',
    caption: 'About 1 min',
    disabledReason: 'Not enough STX',
  },
];

function picker(props: Partial<PickerProps> = {}) {
  return (
    <ApprovalFeePicker
      options={options}
      value="standard"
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

function apply() {
  return screen.getByRole('button', { name: 'Apply fee' });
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

describe(ApprovalFeePicker.name, () => {
  test('is a tray holding one radio group whose checked option follows the value', () => {
    const view = render(picker());
    expect(screen.getByRole('dialog', { name: 'Choose network fee' })).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: 'Fee speed' })).toBeTruthy();
    function checked() {
      return screen.getAllByRole('radio').map(radio => radio.getAttribute('aria-checked'));
    }
    expect(checked()).toEqual(['false', 'true', 'false']);
    view.rerender(picker({ value: 'slow' }));
    expect(checked()).toEqual(['true', 'false', 'false']);
  });

  test('each option is named by its label and described by amount, fiat and time, as given', () => {
    render(picker());
    const slow = screen.getByRole('radio', { name: 'Slow' });
    expect(describedText(slow)).toBe('0.001000 STX< $0.01About 30 min');
  });

  test('choosing reports the id and applies nothing', () => {
    const onValueChange = vi.fn();
    const onApply = vi.fn();
    render(picker({ onValueChange, onApply }));
    advanceTime(armTimeMs);
    fireEvent.click(screen.getByRole('radio', { name: 'Slow' }));
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith('slow');
    expect(onApply).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Standard' }).getAttribute('aria-checked')).toBe(
      'true'
    );
  });

  test('Apply fee passes the id the caller holds, once', () => {
    const onApply = vi.fn();
    const onDismiss = vi.fn();
    render(picker({ value: 'slow', onApply, onDismiss }));
    advanceTime(armTimeMs);
    fireEvent.click(apply());
    fireEvent.click(apply());
    expect(onApply).toHaveBeenCalledOnce();
    expect(onApply).toHaveBeenCalledWith('slow');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test('an unavailable option shows its reason and cannot be chosen', () => {
    const onValueChange = vi.fn();
    render(picker({ onValueChange }));
    advanceTime(armTimeMs);
    const fast = screen.getByRole('radio', { name: 'Fast' });
    expect(fast).toHaveProperty('disabled', true);
    expect(screen.getByText('Not enough STX')).toBeTruthy();
    expect(describedText(fast)).toContain('Not enough STX');
    fireEvent.click(fast);
    fast.click();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('arrow keys skip an unavailable option', () => {
    const onValueChange = vi.fn();
    render(picker({ onValueChange }));
    advanceTime(armTimeMs);
    const standard = screen.getByRole('radio', { name: 'Standard' });
    standard.focus();
    fireEvent.keyDown(standard, { key: 'ArrowDown' });
    advanceTime(0);
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Slow' }));
    expect(onValueChange).not.toHaveBeenCalledWith('fast');
  });

  test.each(['fast', '', 'missing'])('with the value %j nothing can be applied', value => {
    const onApply = vi.fn();
    render(picker({ value, onApply }));
    advanceTime(armTimeMs);
    expect(apply()).toHaveProperty('disabled', true);
    fireEvent.click(apply());
    expect(onApply).not.toHaveBeenCalled();
  });

  test('a blank reason draws the fixed text and still disables the option', () => {
    const blank: PickerProps['options'] = [
      {
        id: 'slow',
        speed: 'slow',
        label: 'Slow',
        amount: { value: '0.001000', symbol: 'STX' },
        disabledReason: ' \u200B',
      },
    ];
    render(picker({ options: blank, value: 'slow' }));
    expect(screen.getByText('Not available')).toBeTruthy();
    expect(screen.getByRole('radio')).toHaveProperty('disabled', true);
    expect(apply()).toHaveProperty('disabled', true);
  });

  test('hostile option text is drawn whole', () => {
    const hostile: PickerProps['options'] = [
      {
        id: 'h',
        speed: 'custom',
        label: `Fast\u202E ${longUnbroken}`,
        amount: { value: longUnbroken, symbol: longUnbroken },
        fiat: longUnbroken,
        caption: longUnbroken,
        disabledReason: longUnbroken,
      },
    ];
    render(picker({ options: hostile, value: 'h' }));
    const html = screen.getByRole('radiogroup').outerHTML;
    expect(html.split(longUnbroken).length - 1).toBe(6);
    ['nowrap', 'trunc_', 'lc_', 'tov_', 'ov_hidden'].forEach(style =>
      expect(html).not.toContain(style)
    );
  });

  test('no options: says so and cannot apply', () => {
    render(picker({ options: [], value: '' }));
    expect(screen.getByText('No fee options')).toBeTruthy();
    expect(apply()).toHaveProperty('disabled', true);
  });

  test('Cancel dismisses and applies nothing', () => {
    const onApply = vi.fn();
    const onDismiss = vi.fn();
    render(picker({ onApply, onDismiss }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onApply).not.toHaveBeenCalled();
  });
});
