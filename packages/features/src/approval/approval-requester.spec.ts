import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import { requesterArbitrary } from './approval-generators.test-utils';
import {
  getRequesterBlockReasons,
  getRequesterWarningReasons,
  toApprovalRequesterView,
} from './approval-requester';

describe(toApprovalRequesterView.name, () => {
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
      origin: { ok: true, origin: 'app.example.com', webOrigin: 'https://app.example.com' },
      frameOrigin: { ok: false, reason: 'unsupported-scheme' },
      connection: 'connected',
    });
  });
});

describe('properties of generated requesters', () => {
  test('keeps the source and connection and displays each origin it was given', () => {
    fc.assert(
      fc.property(requesterArbitrary, ({ requester, view }) => {
        expect(toApprovalRequesterView(requester)).toEqual(view);
      }),
      { numRuns: 100 }
    );
  });

  test('blocks exactly a broken origin, a broken frame origin and a missing connection', () => {
    fc.assert(
      fc.property(requesterArbitrary, ({ view, blockReasons }) => {
        expect(getRequesterBlockReasons(view)).toEqual(blockReasons);
      }),
      { numRuns: 100 }
    );
  });

  test('warns exactly about a frame from another origin', () => {
    fc.assert(
      fc.property(requesterArbitrary, ({ view, warningReasons }) => {
        expect(getRequesterWarningReasons(view)).toEqual(warningReasons);
      }),
      { numRuns: 100 }
    );
  });
});
