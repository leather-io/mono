import { act } from 'react';

import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { approvalReviewTimeMs } from './approval-confirm.shared';
import { useApprovalReviewTime } from './approval-confirm.web';
import { advanceTime, stubReducedMotion } from './approval.test-utils.web';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  stubReducedMotion();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe(useApprovalReviewTime.name, () => {
  test('a handler kept from an earlier round cannot fire after a later approval', () => {
    const action = vi.fn();
    const { result } = renderHook(() => useApprovalReviewTime('review-1', true));
    advanceTime(approvalReviewTimeMs);
    const earlierFire = result.current.fire;
    act(() => {
      earlierFire(action);
    });
    advanceTime(approvalReviewTimeMs);
    act(() => {
      result.current.fire(action);
    });
    expect(action).toHaveBeenCalledTimes(2);
    const outcomes: boolean[] = [];
    act(() => {
      outcomes.push(earlierFire(action));
    });
    expect(outcomes).toEqual([false]);
    expect(action).toHaveBeenCalledTimes(2);
  });
});
