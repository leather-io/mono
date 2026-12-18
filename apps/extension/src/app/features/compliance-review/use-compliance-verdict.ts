import { useEffect, useRef, useState } from 'react';

import type { ComplianceScreeningPoint } from '@leather.io/analytics';

import { analytics } from '@shared/utils/analytics';

import { useFlags } from '@app/features/feature-flags';
import { useCheckAddressComplianceQueries } from '@app/query/common/compliance-checker/compliance-checker.query';

export type ComplianceVerdict = 'screening' | 'refused' | 'unavailable' | 'clear';

const reviewCheckWait = { timeoutMs: 8000, retries: 1 };
const minimumScreeningMs = 500;

function combineComplianceVerdicts(...verdicts: ComplianceVerdict[]): ComplianceVerdict {
  if (verdicts.includes('refused')) return 'refused';
  if (verdicts.includes('screening')) return 'screening';
  if (verdicts.includes('unavailable')) return 'unavailable';
  return 'clear';
}

function useMinimumScreeningTime(isScreening: boolean) {
  const [wasScreening, setWasScreening] = useState(false);
  const [isHolding, setIsHolding] = useState(false);

  if (isScreening !== wasScreening) {
    setWasScreening(isScreening);
    if (isScreening) setIsHolding(true);
  }

  useEffect(() => {
    if (!isHolding) return;
    const timeout = setTimeout(() => setIsHolding(false), minimumScreeningMs);
    return () => clearTimeout(timeout);
  }, [isHolding]);

  return isScreening || isHolding;
}

export function useComplianceVerdict(
  addresses: string[],
  screeningPoint: ComplianceScreeningPoint
) {
  const { complianceScreening } = useFlags();
  const trackedChecks = useRef(new Set<string>());
  const checks = useCheckAddressComplianceQueries(
    complianceScreening ? addresses : [],
    reviewCheckWait
  );

  useEffect(() => {
    checks.forEach(({ address, check }) => {
      if (!check || check.status === 'compliant') return;
      const trackingKey = `${address}:${check.status}`;
      if (trackedChecks.current.has(trackingKey)) return;
      trackedChecks.current.add(trackingKey);
      const properties = { address, reason: check.reason, screeningPoint };
      if (check.status === 'non_compliant') {
        analytics.track('non_compliant_entity_detected', properties);
        return;
      }
      analytics.track('compliance_check_unavailable', properties);
    });
  });

  const checkedVerdict = combineComplianceVerdicts(
    ...checks.map(({ check, isChecking }) => {
      if (!check) return 'screening';
      if (check.status === 'non_compliant') return 'refused';
      if (check.status === 'compliant') return 'clear';
      return isChecking ? 'screening' : 'unavailable';
    })
  );

  const isScreening = useMinimumScreeningTime(checkedVerdict === 'screening');
  const verdict: ComplianceVerdict = isScreening ? 'screening' : checkedVerdict;

  return {
    verdict,
    checkAgain() {
      checks
        .filter(({ check }) => check?.status === 'unavailable')
        .forEach(({ checkAgain }) => void checkAgain());
    },
  };
}
