import { describe, expect, test } from 'vitest';

import { parseWebOrigin } from './web-origin';

const longLabel = 'a'.repeat(64);
const longHostname = Array.from({ length: 5 }, () => 'a'.repeat(63)).join('.');

describe(parseWebOrigin.name, () => {
  test.each([
    ['https://app.bitflow.finance', 'https://app.bitflow.finance', true],
    ['https://LEATHER.io:443', 'https://leather.io', true],
    ['https://leather.io/', 'https://leather.io', true],
    ['http://leather.io:80/', 'http://leather.io', false],
    ['http://localhost:3000', 'http://localhost:3000', false],
    ['http://127.0.0.1:3000', 'http://127.0.0.1:3000', false],
    ['http://[::1]:3000', 'http://[::1]:3000', false],
    ['https://xn--lather-3of.io', 'https://xn--lather-3of.io', true],
  ])('accepts %s', (input, origin, isSecure) => {
    const parsed = parseWebOrigin(input);
    expect(parsed.ok && parsed.url.origin).toBe(origin);
    expect(parsed.ok && parsed.isSecure).toBe(isSecure);
  });

  test.each([
    'https://app.leather.io.evil.com.',
    'https://.',
    'https://user@evil.com',
    'https://user:pass@evil.com',
    'https://leather.io/path',
    'https://leather.io?',
    'https://leather.io/?q=1',
    'https://leather.io#top',
    'https://l\u{435}ather.io',
    'https://leather.io/..',
    'https://leather.io/%2e',
    'https://leather.io\\',
    'https://leather.io//',
    ' https://leather.io',
    'https://leather.io:0443',
    'https://\u{130}.io',
    `https://${longLabel}.io`,
    `https://${longHostname}`,
  ])('refuses %j because it is not exactly an origin', origin => {
    expect(parseWebOrigin(origin)).toEqual({ ok: false, reason: 'not-an-origin' });
  });

  test.each(['data:text/html,hi', 'javascript:alert(1)', 'file:///etc/passwd'])(
    'refuses the non-web origin %s',
    origin => {
      expect(parseWebOrigin(origin)).toEqual({ ok: false, reason: 'unsupported-scheme' });
    }
  );

  test.each(['', 'not an origin'])('refuses the unparseable origin %j', origin => {
    expect(parseWebOrigin(origin)).toEqual({ ok: false, reason: 'unparseable-origin' });
  });
});
