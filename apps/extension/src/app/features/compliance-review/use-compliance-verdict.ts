import { useEffect, useRef } from 'react';

import type { ComplianceScreeningPoint } from '@leather.io/analytics';

import { analytics } from '@shared/utils/analytics';

import { useFlags } from '@app/features/feature-flags';
import { useCheckAddressComplianceQueries } from '@app/query/common/compliance-checker/compliance-checker.query';

export type ComplianceVerdict = 'screening' | 'refused' | 'clear';

function combineComplianceVerdicts(...verdicts: ComplianceVerdict[]): ComplianceVerdict {
  if (verdicts.includes('refused')) return 'refused';
  if (verdicts.includes('screening')) return 'screening';
  return 'clear';
}

export function useComplianceVerdict(
  addresses: string[],
  screeningPoint: ComplianceScreeningPoint
): ComplianceVerdict {
  const { complianceScreening } = useFlags();
  const trackedChecks = useRef(new Set<string>());
  const checks = useCheckAddressComplianceQueries(complianceScreening ? addresses : []);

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

  return combineComplianceVerdicts(
    ...checks.map(({ check }) => {
      if (!check) return 'screening';
      return check.status === 'non_compliant' ? 'refused' : 'clear';
    })
  );
}
