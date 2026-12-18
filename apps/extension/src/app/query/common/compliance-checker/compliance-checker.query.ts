import { useRef } from 'react';

import { useQueries } from '@tanstack/react-query';

import type { ComplianceScreeningPoint } from '@leather.io/analytics';
import { createAddressComplianceCheckQueryConfig } from '@leather.io/queries';
import type { AddressComplianceCheckWait } from '@leather.io/services';
import { ensureArray, isEmptyString, uniqueArray } from '@leather.io/utils';

import { analytics } from '@shared/utils/analytics';

import { useUserSettings } from '@app/hooks/use-user-settings';
import { useCurrentAccountNativeSegwitIndexZeroPayerNullable } from '@app/store/accounts/blockchain/bitcoin/native-segwit-account.hooks';

export function useCheckAddressComplianceQueries(
  addresses: string[],
  requireAnswerWithin?: AddressComplianceCheckWait
) {
  const settings = useUserSettings();
  const uniqueAddresses = uniqueArray(addresses.filter(address => !isEmptyString(address)));
  const results = useQueries({
    queries: uniqueAddresses.map(address =>
      createAddressComplianceCheckQueryConfig(address, settings, requireAnswerWithin)
    ),
  });
  return results.map((result, index) => ({
    address: uniqueAddresses[index],
    check: result.data,
    isChecking: result.isFetching,
    checkAgain: result.refetch,
  }));
}

export const compliantErrorBody = 'Unable to handle request, errorCode: 1398';

export function useBreakOnNonCompliantEntity(
  screeningPoint: ComplianceScreeningPoint,
  address: string | string[] = ''
) {
  const trackedUnavailableAddresses = useRef(new Set<string>());
  const nativeSegwitSigner = useCurrentAccountNativeSegwitIndexZeroPayerNullable();

  const complianceChecks = useCheckAddressComplianceQueries([
    nativeSegwitSigner?.address ?? '',
    ...ensureArray(address),
  ]);

  complianceChecks.forEach(({ address: checkedAddress, check }) => {
    if (
      check?.status === 'unavailable' &&
      !trackedUnavailableAddresses.current.has(checkedAddress)
    ) {
      trackedUnavailableAddresses.current.add(checkedAddress);
      analytics.track('compliance_check_unavailable', {
        address: checkedAddress,
        reason: check.reason,
        screeningPoint,
      });
    }
  });

  const nonCompliantEntity = complianceChecks.find(
    ({ check }) => check?.status === 'non_compliant'
  );
  if (nonCompliantEntity?.check?.status === 'non_compliant') {
    analytics.track('non_compliant_entity_detected', {
      address: nonCompliantEntity.address,
      reason: nonCompliantEntity.check.reason,
      screeningPoint,
    });
    throw new Error(compliantErrorBody);
  }
}
