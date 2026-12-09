import { describe, expect, test } from 'vitest';

import { getRequesterBlockReasons, toApprovalRequesterView } from './approval-requester';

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
});
