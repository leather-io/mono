import { useMonitorableAddresses } from '@app/features/address-monitor/use-monitorable-addresses';
import { useCheckAddressComplianceQueries } from '@app/query/common/compliance-checker/compliance-checker.query';

import { selectIsLockedOutByCompliance } from './compliance-lockout';

export function useIsLockedOutByCompliance() {
  const walletAddresses = useMonitorableAddresses() ?? [];
  const complianceChecks = useCheckAddressComplianceQueries(
    walletAddresses.map(({ address }) => address)
  );
  return selectIsLockedOutByCompliance(complianceChecks.map(({ check }) => check));
}
