import { useMonitorableAddresses } from '@app/features/address-monitor/use-monitorable-addresses';
import { useFlags } from '@app/features/feature-flags';
import { useCheckAddressComplianceQueries } from '@app/query/common/compliance-checker/compliance-checker.query';

import { selectIsLockedOutByCompliance } from './compliance-lockout';

export function useIsLockedOutByCompliance() {
  const { complianceScreening } = useFlags();
  const walletAddresses = useMonitorableAddresses() ?? [];
  const complianceChecks = useCheckAddressComplianceQueries(
    complianceScreening ? walletAddresses.map(({ address }) => address) : []
  );
  return selectIsLockedOutByCompliance(complianceChecks.map(({ check }) => check));
}
