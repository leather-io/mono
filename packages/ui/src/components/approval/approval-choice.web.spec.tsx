import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { ApprovalChoice, ApprovalChoiceList } from './approval-choice.web';
import { expectNothingShortened, longUnbroken } from './approval.test-utils.web';

const reversedName = 'Member\u202E dengiS';
const isolate = 'unicode-bidi_isolate';
const wraps = 'ov-wrap_anywhere';
const focusRing = 'focusVisible:leather-ring_2px';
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
