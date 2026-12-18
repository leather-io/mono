import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ApprovalArgumentRow } from './approval-argument-row.web';
import { longUnbroken, shorteningStyles } from './approval.test-utils.web';

const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';

describe(ApprovalArgumentRow.name, () => {
  test('shows the name, the type, the value and the decoded note', () => {
    render(
      <ApprovalArgumentRow
        argument={{ name: 'To', type: 'uint', value: 'u1000000', decoded: '1 STX' }}
      />
    );

    expect(screen.getByText('To')).toBeTruthy();
    expect(screen.getByText('uint')).toBeTruthy();
    expect(screen.getByText('1000000')).toBeTruthy();
    expect(screen.getByText('1 STX')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test.each([
    ['optional', 'none', 'None', false],
    ['optional', 'u5', 'u5', true],
    ['string-ascii', 'none', 'none', true],
    ['uint', 'u12', '12', false],
    ['uint', 'abc', 'abc', true],
    ['uint', 'xu12', 'xu12', true],
    ['uint', 'u12abc', 'u12abc', true],
    ['string-ascii', '  a  ', '  a  ', true],
    ['int', '-12', '-12', false],
    ['principal', `${address}.token`, `${address}.token`, true],
    ['string-ascii', '', '', true],
  ])('shows a %s value of "%s" as "%s"', (type, value, shown, isCode) => {
    const { container } = render(<ApprovalArgumentRow argument={{ name: 'arg', type, value }} />);

    expect(container.textContent).toBe(`arg${type}${shown}`);
    expect(container.querySelector('code')?.textContent).toBe(isCode ? shown : undefined);
  });

  test.each([
    ['principal', 1],
    ['string-ascii', 0],
  ])('offers a break before the contract name only for a %s', (type, breaks) => {
    const { container } = render(
      <ApprovalArgumentRow argument={{ name: 'arg', type, value: `${address}.token` }} />
    );

    expect(container.querySelectorAll('wbr')).toHaveLength(breaks);
  });

  test('shows markup in a value as text', () => {
    const value = '<img src=x onerror=alert(1)>';
    const { container } = render(
      <ApprovalArgumentRow argument={{ name: 'arg', type: 'string-ascii', value }} />
    );

    expect(screen.getByText(value)).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });

  test.each([
    ['a direction override', 'pay \u202Eecila', 'pay \\u{202e}ecila'],
    ['a direction isolate', 'pay \u2067ecila\u2069', 'pay \\u{2067}ecila\\u{2069}'],
    ['a zero-width space', 'ali\u200Bce', 'ali\\u{200b}ce'],
    ['a no-break space', 'a\u00A0b', 'a\\u{a0}b'],
    ['an unassigned code point', 'a\u0378b', 'a\\u{378}b'],
    ['an object replacement character', 'a\uFFFCb', 'a\\u{fffc}b'],
    ['a tag character', 'a\u{E0061}b', 'a\\u{e0061}b'],
    ['a lone surrogate', 'a\uD800b', 'a\\u{d800}b'],
  ])('writes out %s in a value and in a field value', (_, value, shown) => {
    const { container } = render(
      <ApprovalArgumentRow
        argument={{ name: 'memo', type: 'string-utf8', value, fields: [{ key: 'k', value }] }}
      />
    );

    expect(container.textContent).toBe(`memostring-utf8${shown}k${shown}`);
  });

  test('keeps letters of any script, spaces and line breaks as they are', () => {
    const value = 'оплата 支払い\nline 2';
    const { container } = render(
      <ApprovalArgumentRow argument={{ name: 'memo', type: 'string-utf8', value }} />
    );

    expect(container.querySelector('code')?.textContent).toBe(value);
  });

  test('shows every field key and value in full, with repeated keys', () => {
    const { container } = render(
      <ApprovalArgumentRow
        argument={{
          name: longUnbroken,
          type: 'tuple',
          fields: [
            { key: 'a', value: `${address}.token-wstx` },
            { key: 'a', value: 'Pay bob.' },
            { key: 'b', value: '  spaced  ' },
            { key: `key_${longUnbroken}`, value: longUnbroken },
          ],
        }}
      />
    );

    expect(container.textContent).toBe(
      `${longUnbroken}tuplea${address}.token-wstxaPay bob.b  spaced  key_${longUnbroken}${longUnbroken}`
    );
    expect(screen.getByText(`key_${longUnbroken}`).className).toContain('max-w_50%');
    expect(screen.getByText(`key_${longUnbroken}`).className).toContain('ov-wrap_anywhere');
    for (const style of shorteningStyles) expect(container.innerHTML).not.toContain(style);
  });
});
