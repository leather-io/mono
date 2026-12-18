import { describe, expect, test } from 'vitest';

import {
  getRequesterBlockReasons,
  getRequesterWarningReasons,
  toApprovalRequesterView,
} from './approval-requester';

describe(toApprovalRequesterView.name, () => {
  test('keeps an internal requester as it is', () => {
    expect(toApprovalRequesterView({ source: 'internal' })).toEqual({ source: 'internal' });
  });

  test('carries the display result for the origin and frame origin', () => {
    expect(
      toApprovalRequesterView({
        source: 'external',
        origin: 'https://app.example.com',
        frameOrigin: 'javascript:alert(1)',
        connection: 'connected',
      })
    ).toEqual({
      source: 'external',
      origin: { ok: true, origin: 'app.example.com' },
      frameOrigin: { ok: false, reason: 'unsupported-scheme' },
      connection: 'connected',
    });
  });
});

describe(getRequesterBlockReasons.name, () => {
  test('never blocks an internal requester', () => {
    expect(getRequesterBlockReasons({ source: 'internal' })).toEqual([]);
  });

  test('does not block a connected requester with a web origin', () => {
    const requester = toApprovalRequesterView({
      source: 'external',
      origin: 'https://app.example.com',
      connection: 'connected',
    });
    expect(getRequesterBlockReasons(requester)).toEqual([]);
  });

  test('blocks a requester whose origin is not a web origin', () => {
    const requester = toApprovalRequesterView({
      source: 'external',
      origin: 'data:text/html,hi',
      connection: 'connected',
    });
    expect(getRequesterBlockReasons(requester)).toEqual(['invalid-requester-origin']);
  });

  test('blocks a requester whose frame origin is not a web origin', () => {
    const requester = toApprovalRequesterView({
      source: 'external',
      origin: 'https://app.example.com',
      frameOrigin: 'not an origin',
      connection: 'connected',
    });
    expect(getRequesterBlockReasons(requester)).toEqual(['invalid-requester-origin']);
  });

  test('blocks a requester that is not connected', () => {
    const requester = toApprovalRequesterView({
      source: 'external',
      origin: 'https://app.example.com',
      connection: 'not-connected',
    });
    expect(getRequesterBlockReasons(requester)).toEqual(['requester-not-connected']);
  });

  test('lets a request that asks to connect skip only the connection check', () => {
    const requester = toApprovalRequesterView({
      source: 'external',
      origin: 'data:text/html,hi',
      connection: 'not-connected',
      flagged: true,
    });
    expect(getRequesterBlockReasons(requester, false)).toEqual([
      'invalid-requester-origin',
      'flagged-requester',
    ]);
  });
});

describe(getRequesterWarningReasons.name, () => {
  function view(origin: string, frameOrigin?: string) {
    return toApprovalRequesterView({
      source: 'external',
      origin,
      frameOrigin,
      connection: 'connected',
    });
  }

  test('never warns for an internal requester', () => {
    expect(getRequesterWarningReasons({ source: 'internal' })).toEqual([]);
  });

  test('does not warn without a frame', () => {
    expect(getRequesterWarningReasons(view('https://app.example.com'))).toEqual([]);
  });

  test('does not warn for a frame of the same origin', () => {
    expect(
      getRequesterWarningReasons(view('https://app.example.com', 'https://APP.example.com:443'))
    ).toEqual([]);
  });

  test.each([
    ['another site', 'https://other.example.org'],
    ['a subdomain', 'https://widget.app.example.com'],
    ['another port', 'https://app.example.com:8443'],
    ['another scheme', 'http://app.example.com'],
  ])('warns for a frame from %s', (_label, frameOrigin) => {
    expect(getRequesterWarningReasons(view('https://app.example.com', frameOrigin))).toEqual([
      'embedded-requester',
    ]);
  });

  test('leaves an invalid frame origin to the block reasons', () => {
    expect(
      getRequesterWarningReasons(view('https://app.example.com', 'javascript:alert(1)'))
    ).toEqual([]);
  });
});

describe('a flagged requester', () => {
  test('is blocked ahead of the connection check', () => {
    const requester = toApprovalRequesterView({
      source: 'external',
      origin: 'https://app.example.com',
      connection: 'not-connected',
      flagged: true,
    });
    expect(requester).toMatchObject({ flagged: true });
    expect(getRequesterBlockReasons(requester)).toEqual([
      'flagged-requester',
      'requester-not-connected',
    ]);
  });

  test('is not blocked when the wallet says it is not flagged', () => {
    const requester = toApprovalRequesterView({
      source: 'external',
      origin: 'https://app.example.com',
      connection: 'connected',
      flagged: false,
    });
    expect('flagged' in requester).toEqual(false);
    expect(getRequesterBlockReasons(requester)).toEqual([]);
  });
});
