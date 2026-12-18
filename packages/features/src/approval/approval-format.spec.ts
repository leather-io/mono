import { describe, expect, test } from 'vitest';

import { displayOrigin, splitTrailingZeros } from './approval-format';

describe(displayOrigin.name, () => {
  test('drops the https scheme', () => {
    expect(displayOrigin('https://app.bitflow.finance')).toEqual({
      ok: true,
      origin: 'app.bitflow.finance',
      webOrigin: 'https://app.bitflow.finance',
    });
  });

  test('keeps the http scheme and the port', () => {
    expect(displayOrigin('http://localhost:3000')).toEqual({
      ok: true,
      origin: 'http://localhost:3000',
      webOrigin: 'http://localhost:3000',
    });
  });

  test('drops a default port and lowercases the host', () => {
    expect(displayOrigin('https://LEATHER.io:443')).toEqual({
      ok: true,
      origin: 'leather.io',
      webOrigin: 'https://leather.io',
    });
  });

  test('accepts a single root slash', () => {
    expect(displayOrigin('https://leather.io/')).toEqual({
      ok: true,
      origin: 'leather.io',
      webOrigin: 'https://leather.io',
    });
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
  ])('refuses %s because it is not a pure origin', origin => {
    expect(displayOrigin(origin)).toEqual({ ok: false, reason: 'not-an-origin' });
  });

  test('keeps a punycode host as punycode', () => {
    expect(displayOrigin('https://xn--lather-3of.io')).toEqual({
      ok: true,
      origin: 'xn--lather-3of.io',
      webOrigin: 'https://xn--lather-3of.io',
    });
  });

  test('accepts an explicit default port', () => {
    expect(displayOrigin('http://leather.io:80/')).toEqual({
      ok: true,
      origin: 'http://leather.io',
      webOrigin: 'http://leather.io',
    });
  });

  test.each([
    'https://l\u{435}ather.io',
    'https://leather.io/..',
    'https://leather.io/.',
    'https://leather.io/%2e',
    'https://leather.io\\',
    'https://leather.io//',
    ' https://leather.io',
    'https://leather.io:0443',
  ])('refuses %j because the raw input is not the origin', origin => {
    expect(displayOrigin(origin)).toEqual({ ok: false, reason: 'not-an-origin' });
  });

  test('keeps an IPv4 host and port', () => {
    expect(displayOrigin('http://127.0.0.1:3000')).toEqual({
      ok: true,
      origin: 'http://127.0.0.1:3000',
      webOrigin: 'http://127.0.0.1:3000',
    });
  });

  test('keeps an IPv6 host and port', () => {
    expect(displayOrigin('http://[::1]:3000')).toEqual({
      ok: true,
      origin: 'http://[::1]:3000',
      webOrigin: 'http://[::1]:3000',
    });
  });

  test.each(['data:text/html,hi', 'javascript:alert(1)', 'file:///etc/passwd'])(
    'refuses the non-web origin %s',
    origin => {
      expect(displayOrigin(origin)).toEqual({ ok: false, reason: 'unsupported-scheme' });
    }
  );

  test.each(['', 'not an origin'])('refuses the unparseable origin %j', origin => {
    expect(displayOrigin(origin)).toEqual({ ok: false, reason: 'unparseable-origin' });
  });
});

describe(splitTrailingZeros.name, () => {
  test('splits trailing zeros after significant decimals', () => {
    expect(splitTrailingZeros('1,000.003000')).toEqual({
      significant: '1,000.003',
      trailing: '000',
    });
  });

  test('moves the decimal point into the trailing part when all decimals are zero', () => {
    expect(splitTrailingZeros('250.000000')).toEqual({ significant: '250', trailing: '.000000' });
  });

  test('leaves a whole number alone', () => {
    expect(splitTrailingZeros('1000')).toEqual({ significant: '1000', trailing: '' });
  });

  test('leaves an amount without trailing zeros alone', () => {
    expect(splitTrailingZeros('0.00735')).toEqual({ significant: '0.00735', trailing: '' });
  });

  test('never leaves the significant part empty', () => {
    expect(splitTrailingZeros('.000')).toEqual({ significant: '.000', trailing: '' });
  });
});
