import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ApprovalFingerprint } from './approval-fingerprint.web';
import { expectNothingShortened } from './approval.test-utils.web';

const mixedCaseHash =
  '9C41e7b2D05aF36e8B17c4290dF5a6E3417bC82e5D9f0A6c3b84E1d27F56a09c0123456789AbCdEf';
const shortTailHash = mixedCaseHash.slice(0, 70);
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
