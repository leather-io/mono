import { describe, expect, test } from 'vitest';

import type { AddressComplianceCheckResult } from '@leather.io/services';

import { selectIsLockedOutByCompliance } from './compliance-lockout';

const compliant: AddressComplianceCheckResult = { status: 'compliant' };
const nonCompliant: AddressComplianceCheckResult = { status: 'non_compliant', reason: 'sanctions' };
const unavailable: AddressComplianceCheckResult = { status: 'unavailable', reason: 'unknown' };

describe(selectIsLockedOutByCompliance.name, () => {
  test('locks out when any wallet address is non-compliant', () => {
    expect(selectIsLockedOutByCompliance([compliant, nonCompliant, compliant])).toBe(true);
  });

  test('stays open while a check is pending or unavailable', () => {
    expect(selectIsLockedOutByCompliance([compliant, undefined, unavailable])).toBe(false);
  });
});
