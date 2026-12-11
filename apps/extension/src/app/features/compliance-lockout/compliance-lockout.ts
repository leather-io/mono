import type { AddressComplianceCheckResult } from '@leather.io/services';

export function selectIsLockedOutByCompliance(
  checks: (AddressComplianceCheckResult | undefined)[]
) {
  return checks.some(check => check?.status === 'non_compliant');
}
