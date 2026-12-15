import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { expectedTextOf, rawTextOf, textSegments } from './approval-arbitraries.test-utils';
import { isSignInMessageForAnotherOrigin, toApprovalText } from './approval-text';
import type { ApprovalRequester } from './approval.types';

const noLimit = 1_000_000;
const firstLine = 'Sign in to Leather';

describe(toApprovalText.name, () => {
  test('shows plain text with line breaks as it is', () => {
    expect(toApprovalText('Hello\nWorld \\ 😀', noLimit)).toEqual({
      text: 'Hello\nWorld \\ 😀',
      escaped: false,
      truncated: false,
    });
  });

  test('escapes a hidden character and then every backslash too', () => {
    expect(toApprovalText('pay​ \\ me\ttoday', noLimit)).toEqual({
      text: 'pay\\u{200b} \\\\ me\\u{9}today',
      escaped: true,
      truncated: false,
    });
  });

  test('shows text exactly as built, with each hidden character spelled out', () => {
    fc.assert(
      fc.property(textSegments, segments => {
        expect(toApprovalText(rawTextOf(segments), noLimit)).toEqual(expectedTextOf(segments));
      }),
      { numRuns: 500 }
    );
  });

  test('cuts at the length limit and says so', () => {
    expect(toApprovalText('abcdef', 4)).toEqual({ text: 'abcd', escaped: false, truncated: true });
    expect(toApprovalText('abcd', 4)).toEqual({ text: 'abcd', escaped: false, truncated: false });
  });

  test('never cuts a character in half', () => {
    expect(toApprovalText('abc😀def', 4)).toEqual({ text: 'abc', escaped: false, truncated: true });
    expect(toApprovalText('abc😀def', 5)).toEqual({
      text: 'abc😀',
      escaped: false,
      truncated: true,
    });
  });

  test('keeps the shown text within the limit whenever nothing is escaped', () => {
    fc.assert(
      fc.property(textSegments, fc.integer({ min: 0, max: 40 }), (segments, limit) => {
        const visible = segments.filter(segment => !segment.hidden);
        const raw = rawTextOf(visible);
        const shown = toApprovalText(raw, limit);
        expect(shown.escaped).toEqual(false);
        expect(shown.text.length).toBeLessThanOrEqual(limit);
        expect(raw.startsWith(shown.text)).toEqual(true);
        expect(shown.truncated).toEqual(raw.length > limit);
        expect(raw.length - shown.text.length <= 1 || shown.truncated).toEqual(true);
      }),
      { numRuns: 300 }
    );
  });
});

describe(isSignInMessageForAnotherOrigin.name, () => {
  const origin = 'https://app.example.com';

  test.each([
    ['another message', 'Hello', origin, false],
    ['a sign-in for this origin', `${firstLine}\nDomain: ${origin}\nNonce: 1`, origin, false],
    [
      'a sign-in with CRLF line ends',
      `${firstLine}\r\nDomain: ${origin}\r\nNonce: 1`,
      origin,
      false,
    ],
    ['a sign-in for another origin', `${firstLine}\nDomain: https://evil.example\n`, origin, true],
    ['a sign-in with no domain line', firstLine, origin, true],
    ['a sign-in with no requester origin', `${firstLine}\nDomain: ${origin}`, null, true],
    [
      'a sign-in whose domain only starts the same',
      `${firstLine}\nDomain: ${origin}.evil`,
      origin,
      true,
    ],
  ])('%s', (_name, message, requesterOrigin, expected) => {
    const requester: ApprovalRequester =
      requesterOrigin === null
        ? { source: 'internal' }
        : { source: 'external', origin: requesterOrigin, connection: 'connected' };
    expect(isSignInMessageForAnotherOrigin(message, requester)).toEqual(expected);
  });
});
