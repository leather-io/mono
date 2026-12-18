import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';

import { LoadingSpinner } from '@leather.io/ui';

import { RouteUrls } from '@shared/route-urls';
import { persistDirtyTracker } from '@shared/storage/dirty-slice-tracker';
import { analytics } from '@shared/utils/analytics';

import { initalizeAnalytics, useHandleQueuedBackgroundAnalytics } from '@app/common/app-analytics';
import { useProbeNextAccountForActivity } from '@app/common/hooks/account/use-probe-next-account-for-activity';
import type { ReceiveView } from '@app/common/receive/receive';
import { ContainerLayout } from '@app/components/layout';
import { ComplianceLockout } from '@app/features/compliance-lockout/compliance-lockout-screens';
import { useIsLockedOutByCompliance } from '@app/features/compliance-lockout/use-compliance-lockout';
import { SwitchAccountSheet } from '@app/features/dialogs/switch-account-sheet/switch-account-sheet';
import { LedgerFlowHost } from '@app/features/ledger/flow/ledger-flow-host';
import { UpdateAvailableCallout } from '@app/features/update-available/update-available-callout';
import { useUpdateAppliedToast } from '@app/features/update-available/use-update-applied-toast';
import { ReceiveDialog } from '@app/pages/receive/receive-dialog';
import { useAccountGateDestination } from '@app/routes/account-gate';
import { useOnSignOut } from '@app/routes/hooks/use-on-sign-out';
import { useOnWalletListChanged } from '@app/routes/hooks/use-on-wallet-list-changed';
import { useOnWalletLock } from '@app/routes/hooks/use-on-wallet-lock';
import { persistor, useAppDispatch, useHasStateRehydrated } from '@app/store';
import { applyRemoteWalletRemoval } from '@app/store/active/active.actions';
import * as inMemoryStore from '@app/store/in-memory-key/in-memory-storage';
import { clearKeychainSelectorCaches } from '@app/store/in-memory-key/keychain-selector-cache';

import { useSyncAddressMonitor } from '../address-monitor/use-sync-address-monitor';
import { useRestoreFormState } from '../popup-send-form-restoration/use-restore-form-state';

initalizeAnalytics();

export function Container() {
  const { pathname } = useLocation();
  const [isShowingSwitchAccount, setIsShowingSwitchAccount] = useState(false);
  const [allowPolicyAccounts, setAllowPolicyAccounts] = useState(true);
  const [receiveView, setReceiveView] = useState<ReceiveView | null>(null);

  const dispatch = useAppDispatch();
  const hasStateRehydrated = useHasStateRehydrated();
  useProbeNextAccountForActivity(hasStateRehydrated);
  useSyncAddressMonitor();
  useOnWalletLock(() => {
    inMemoryStore.clearAll();
    clearKeychainSelectorCaches();
    window.location.reload();
  });
  useOnSignOut(() => {
    persistor.pause();
    persistDirtyTracker.suspendWrites();
    inMemoryStore.clearAll();
    clearKeychainSelectorCaches();
    window.location.reload();
  });
  useOnWalletListChanged(({ removedFingerprint }) => {
    if (removedFingerprint) {
      inMemoryStore.removeKey(removedFingerprint);
      clearKeychainSelectorCaches();
      void dispatch(applyRemoteWalletRemoval(removedFingerprint));
      return;
    }
    persistor.pause();
    persistDirtyTracker.suspendWrites();
    window.location.reload();
  });
  useRestoreFormState();
  useHandleQueuedBackgroundAnalytics();
  const isWalletReady = useAccountGateDestination() === null;
  useUpdateAppliedToast(isWalletReady);
  const isLockedOutByCompliance = useIsLockedOutByCompliance();

  useEffect(() => {
    analytics.page('view', `${pathname}`);
  }, [pathname]);

  if (!hasStateRehydrated) return <LoadingSpinner />;

  if (isLockedOutByCompliance && pathname !== RouteUrls.ViewSecretKey) {
    return (
      <ContainerLayout>
        <ComplianceLockout />
      </ContainerLayout>
    );
  }

  return (
    <>
      {isShowingSwitchAccount && (
        <SwitchAccountSheet
          isShowing={isShowingSwitchAccount}
          onClose={() => setIsShowingSwitchAccount(false)}
          allowPolicyAccounts={allowPolicyAccounts}
        />
      )}
      {receiveView && (
        <ReceiveDialog
          view={receiveView}
          onChangeView={setReceiveView}
          onClose={() => setReceiveView(null)}
        />
      )}
      <LedgerFlowHost />
      <ContainerLayout>
        <UpdateAvailableCallout />
        <Outlet
          context={{
            isShowingSwitchAccount,
            setIsShowingSwitchAccount,
            allowPolicyAccounts,
            setAllowPolicyAccounts,
            receiveView,
            setReceiveView,
          }}
        />
      </ContainerLayout>
    </>
  );
}
