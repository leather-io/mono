import { type ComponentProps, createRef } from 'react';

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalFeePicker } from './approval-fee-picker.web';
import {
  advanceTime,
  describedText,
  longUnbroken,
  renderInTrayHost,
} from './approval.test-utils.web';

type PickerProps = ComponentProps<typeof ApprovalFeePicker>;

const armTimeMs = 860;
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

const rateLabel = 'Rate in sat/vB';

type CustomRate = NonNullable<PickerProps['options'][number]['customRate']>;

function customOptions(
  rate: Pick<CustomRate, 'value' | 'isValid' | 'hint'>
): PickerProps['options'] {
  return [
    {
      id: 'custom',
      speed: 'custom',
      label: 'Custom',
      customRate: { label: rateLabel, onChange: vi.fn(), ...rate },
    },
  ];
}

function apply() {
  return screen.getByRole('button', { name: 'Apply fee' });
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
    const view = renderInTrayHost(picker());
    expect(screen.getByRole('dialog', { name: 'Network fee' })).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: 'How fast' })).toBeTruthy();
    function checked() {
      return screen.getAllByRole('radio').map(radio => radio.getAttribute('aria-checked'));
    }
    expect(checked()).toEqual(['false', 'true', 'false']);
    view.rerender(picker({ value: 'slow' }));
    expect(checked()).toEqual(['true', 'false', 'false']);
  });

  test('each option is named by its label and described by amount, fiat and time, as given', () => {
    renderInTrayHost(picker());
    const slow = screen.getByRole('radio', { name: 'Slow' });
    expect(describedText(slow)).toBe('0.001000 STX< $0.01About 30 min');
  });

  test('choosing reports the id and applies nothing', () => {
    const onValueChange = vi.fn();
    const onApply = vi.fn();
    renderInTrayHost(picker({ onValueChange, onApply }));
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
    renderInTrayHost(picker({ value: 'slow', onApply, onDismiss }));
    advanceTime(armTimeMs);
    fireEvent.click(apply());
    fireEvent.click(apply());
    expect(onApply).toHaveBeenCalledOnce();
    expect(onApply).toHaveBeenCalledWith('slow');
    expect(onDismiss).not.toHaveBeenCalled();
  });

  test('an unavailable option shows its reason and cannot be chosen', () => {
    const onValueChange = vi.fn();
    renderInTrayHost(picker({ onValueChange }));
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
    renderInTrayHost(picker({ onValueChange }));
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
    renderInTrayHost(picker({ value, onApply }));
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
    renderInTrayHost(picker({ options: blank, value: 'slow' }));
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
    renderInTrayHost(picker({ options: hostile, value: 'h' }));
    const html = screen.getByRole('radiogroup').outerHTML;
    expect(html.split(longUnbroken).length - 1).toBe(6);
    ['nowrap', 'trunc_', 'lc_', 'tov_', 'ov_hidden'].forEach(style =>
      expect(html).not.toContain(style)
    );
  });

  test('the chosen option is summed up above the buttons with its rate, amount and fiat', () => {
    const withRate = options.map(option =>
      option.id === 'standard' ? { ...option, rate: '153 vB × 5 sat/vB' } : option
    );
    renderInTrayHost(picker({ options: withRate }));
    const summary = screen.getByText('153 vB × 5 sat/vB').parentElement?.parentElement;
    expect(summary?.textContent).toBe('Standard153 vB × 5 sat/vB0.003000 STX< $0.01');
    const apply = screen.getByRole('button', { name: 'Apply fee' });
    expect(
      summary && summary.compareDocumentPosition(apply) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  test('an unavailable chosen option draws no summary', () => {
    const withRate = options.map(option => ({ ...option, rate: 'rate line' }));
    renderInTrayHost(picker({ options: withRate, value: 'fast' }));
    expect(screen.queryByText('rate line')).toBeNull();
  });

  test('an option without an amount draws no amount', () => {
    const custom: PickerProps['options'] = [
      { id: 'custom', speed: 'custom', label: 'Custom', caption: 'Set your own rate' },
    ];
    renderInTrayHost(picker({ options: custom, value: 'custom' }));
    expect(screen.getByRole('radio', { name: 'Custom' }).textContent).toBe(
      'CustomSet your own rate'
    );
  });

  test('a chosen option with a custom rate shows its field, hint and reports typing', () => {
    const onChange = vi.fn();
    const custom: PickerProps['options'] = [
      ...options,
      {
        id: 'custom',
        speed: 'custom',
        label: 'Custom',
        caption: 'Set your own rate',
        customRate: {
          label: 'Rate in sat/vB',
          value: '7',
          hint: 'Checked against recent blocks.',
          isValid: true,
          onChange,
        },
      },
    ];
    const view = renderInTrayHost(picker({ options: custom }));
    expect(screen.queryByLabelText('Rate in sat/vB')).toBeNull();
    view.rerender(picker({ options: custom, value: 'custom' }));
    const field = screen.getByLabelText('Rate in sat/vB');
    expect(field).toHaveProperty('value', '7');
    expect(screen.getByText('Checked against recent blocks.')).toBeTruthy();
    fireEvent.change(field, { target: { value: '12' } });
    expect(onChange).toHaveBeenCalledWith('12');
  });

  test('an invalid custom rate cannot be applied', () => {
    const onApply = vi.fn();
    renderInTrayHost(
      picker({ options: customOptions({ value: '', isValid: false }), value: 'custom', onApply })
    );
    advanceTime(armTimeMs);
    expect(apply()).toHaveProperty('disabled', true);
    fireEvent.click(apply());
    expect(onApply).not.toHaveBeenCalled();
  });

  test('a valid custom rate can be applied', () => {
    const onApply = vi.fn();
    renderInTrayHost(
      picker({ options: customOptions({ value: '7', isValid: true }), value: 'custom', onApply })
    );
    advanceTime(armTimeMs);
    expect(apply()).toHaveProperty('disabled', false);
    fireEvent.click(apply());
    expect(onApply).toHaveBeenCalledWith('custom');
  });

  test.each(['-5', '0', '1e9', '1,5', ''])(
    'a custom rate of %j that the caller has not marked valid cannot be applied',
    value => {
      const onApply = vi.fn();
      const rate = { label: rateLabel, value, isValid: true, onChange: vi.fn() };
      Reflect.deleteProperty(rate, 'isValid');
      const custom: PickerProps['options'] = [
        { id: 'custom', speed: 'custom', label: 'Custom', customRate: rate },
      ];
      renderInTrayHost(picker({ options: custom, value: 'custom', onApply }));
      advanceTime(armTimeMs);
      expect(apply()).toHaveProperty('disabled', true);
      fireEvent.click(apply());
      expect(onApply).not.toHaveBeenCalled();
    }
  );

  test('an invalid custom rate marks the field and shows the hint as its error', () => {
    renderInTrayHost(
      picker({
        options: customOptions({ value: 'abc', isValid: false, hint: 'Enter a number.' }),
        value: 'custom',
      })
    );
    const field = screen.getByLabelText(rateLabel);
    const hint = screen.getByText('Enter a number.');
    expect(field.closest('[data-has-error="true"]')).not.toBeNull();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe(hint.id);
    expect(hint.className).toContain('red.text-primary');
  });

  test.each([
    ['a valid rate', { value: '7', isValid: true }],
    ['an empty field', { value: '', isValid: false }],
  ])('%s shows no error', (_, rate) => {
    renderInTrayHost(
      picker({ options: customOptions({ ...rate, hint: 'Enter a number.' }), value: 'custom' })
    );
    const field = screen.getByLabelText(rateLabel);
    expect(document.querySelector('[data-has-error="true"]')).toBeNull();
    expect(field.getAttribute('aria-invalid')).toBeNull();
    expect(screen.getByText('Enter a number.').className).not.toContain('red.text-primary');
  });

  test('the note is drawn under the choices, and a blank one is not', () => {
    const view = renderInTrayHost(picker({ note: 'Fees are priced per unit of size.' }));
    const note = screen.getByText('Fees are priced per unit of size.');
    const group = screen.getByRole('radiogroup');
    expect(group.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    view.rerender(picker({ note: ' ' }));
    expect(screen.queryByText('Fees are priced per unit of size.')).toBeNull();
  });

  test('no options: says so and cannot apply', () => {
    renderInTrayHost(picker({ options: [], value: '' }));
    expect(screen.getByText('No fee options')).toBeTruthy();
    expect(apply()).toHaveProperty('disabled', true);
  });

  test('Cancel dismisses and applies nothing', () => {
    const onApply = vi.fn();
    const onDismiss = vi.fn();
    renderInTrayHost(picker({ onApply, onDismiss }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onApply).not.toHaveBeenCalled();
  });
});
