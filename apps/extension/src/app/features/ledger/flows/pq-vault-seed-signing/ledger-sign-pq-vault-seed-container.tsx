import { useEffect, useState } from 'react';

import { delay } from '@leather.io/utils';

import {
  handleLedgerConnectionError,
  isLedgerDeviceLockedError,
} from '@app/features/ledger/dmk/ledger-dmk-errors';
import { useLedgerDmk } from '@app/features/ledger/dmk/ledger-dmk.context';
import { closeLedgerSession } from '@app/features/ledger/dmk/ledger-session';
import { LedgerFlowSheet } from '@app/features/ledger/flow/ledger-flow-sheet';
import { useLedgerFlow, useLedgerSteps } from '@app/features/ledger/flow/ledger-flow.context';
import type { ActiveLedgerSigningRequest } from '@app/features/ledger/flow/ledger-flow.types';
import { useSignerActionController } from '@app/features/ledger/utils/bitcoin-signer-kit-utils';
import {
  isCancellableConnectionInteraction,
  isUnlockDeviceInteraction,
  useCancelLedgerAction,
} from '@app/features/ledger/utils/generic-ledger-utils';
import {
  getStacksAppVersion,
  prepareLedgerDeviceStacksAppConnection,
} from '@app/features/ledger/utils/stacks-ledger-utils';
import { stacksVersionGate } from '@app/features/ledger/utils/stacks-version-gate';
import { useCurrentStacksAccount } from '@app/store/accounts/blockchain/stacks/stacks-account.hooks';
import { type HardwareStacksAccount } from '@app/store/accounts/blockchain/stacks/stacks-account.models';

import { useLedgerFingerprintMigration } from '../../hooks/use-ledger-fingerprint-migration';
import { useLedgerResponseState } from '../../utils/generic-ledger-utils';
import {
  type LedgerMessageSigningContext,
  LedgerMsgSigningProvider,
} from '../stacks-message-signing/ledger-stacks-sign-msg.context';
import { ConnectLedgerSignMsg } from '../stacks-message-signing/steps/connect-ledger-sign-msg';
import { OutdatedStacksAppWarningMsgSigning } from '../stacks-message-signing/steps/outdated-stacks-app-warning-msg-signing';
import { pqVaultWrongLedgerMessage, signPqVaultSeedsOnLedger } from './pq-vault-seed-signing.utils';
import { SignPqVaultSeedOnLedger } from './steps/sign-pq-vault-seed-on-ledger';

const noLedgerStacksAccountErrorMessage = 'No active Ledger account found for vault signing';

interface LedgerSignPqVaultSeedProps {
  account: HardwareStacksAccount;
  request: ActiveLedgerSigningRequest<'sign-pq-vault-seed'>;
}
function LedgerSignPqVaultSeed({ account, request }: LedgerSignPqVaultSeedProps) {
  const { keyIndexes } = request;
  const dmk = useLedgerDmk();
  const signerActions = useSignerActionController();
  const ledgerNavigate = useLedgerSteps();
  const migrateFingerprintIfNeeded = useLedgerFingerprintMigration();

  const [latestDeviceResponse, setLatestDeviceResponse] = useLedgerResponseState();
  const [awaitingDeviceConnection, setAwaitingDeviceConnection] = useState(false);
  const [isConnectionCancellable, setIsConnectionCancellable] = useState(false);
  const [isSigningNextKey, setIsSigningNextKey] = useState(false);

  const chain = 'stacks';

  async function signSeedMessages() {
    const stacksApp = await prepareLedgerDeviceStacksAppConnection(dmk, {
      runAction: signerActions.run,
      onRequiredUserInteraction(interaction) {
        setLatestDeviceResponse({ deviceLocked: isUnlockDeviceInteraction(interaction) });
        setIsConnectionCancellable(isCancellableConnectionInteraction(interaction));
      },
    })({
      setLoadingState: setAwaitingDeviceConnection,
      onError(e) {
        setIsConnectionCancellable(false);
        if (isLedgerDeviceLockedError(e)) {
          setLatestDeviceResponse({ deviceLocked: true });
          return;
        }
        handleLedgerConnectionError(e, { chain, ledgerNavigate, setLatestDeviceResponse });
      },
    }).catch(() => null);
    setIsConnectionCancellable(false);
    if (!stacksApp) return;

    try {
      ledgerNavigate.toCheckingAppVersion();
      await delay(1000);

      const versionInfo = await getStacksAppVersion(stacksApp);
      setLatestDeviceResponse({ deviceLocked: versionInfo.deviceLocked });
      if (versionInfo.deviceLocked) {
        setAwaitingDeviceConnection(false);
        return;
      }

      const passesVersionCheck = await stacksVersionGate(ledgerNavigate)(versionInfo);
      if (!passesVersionCheck) {
        setAwaitingDeviceConnection(false);
        return;
      }

      await migrateFingerprintIfNeeded(stacksApp);

      ledgerNavigate.toConnectionSuccessStep('stacks');
      await delay(1000);

      const result = await signPqVaultSeedsOnLedger(stacksApp, {
        account,
        keyIndexes,
        onAwaitingDevice(keyIndex) {
          setIsSigningNextKey(keyIndex !== keyIndexes[0]);
          ledgerNavigate.toAwaitingDeviceOperation({ hasApprovedOperation: false });
        },
      });

      if (result.status === 'rejected') {
        ledgerNavigate.settleLedgerAction(request, { status: 'cancelled' });
        return;
      }
      if (result.status === 'wrong-device') {
        ledgerNavigate.settleLedgerAction(request, {
          status: 'failed',
          error: pqVaultWrongLedgerMessage,
        });
        return;
      }
      if (result.status === 'failed') {
        ledgerNavigate.settleLedgerAction(request, { status: 'failed', error: result.error });
        return;
      }

      ledgerNavigate.toAwaitingDeviceOperation({ hasApprovedOperation: true });
      await delay(1000);
      ledgerNavigate.settleLedgerAction(request, {
        status: 'signed',
        value: result.seedSignatures,
      });
    } catch (e) {
      handleLedgerConnectionError(e, { chain, ledgerNavigate, setLatestDeviceResponse });
    } finally {
      await closeLedgerSession(dmk, stacksApp.sessionId);
    }
  }

  function closeAction() {
    signerActions.cancelActive();
    ledgerNavigate.cancelLedgerAction();
  }

  const ledgerContextValue: LedgerMessageSigningContext = {
    message: undefined,
    signMessage: signSeedMessages,
    onCancelMessageSigning: closeAction,
    latestDeviceResponse,
    awaitingDeviceConnection,
  };
  const canCancelLedgerAction = useCancelLedgerAction({
    awaitingDeviceConnection,
    isConnectionCancellable,
  });

  return (
    <LedgerMsgSigningProvider value={ledgerContextValue}>
      <LedgerFlowSheet
        onClose={canCancelLedgerAction ? closeAction : undefined}
        renderStep={{
          connect: <ConnectLedgerSignMsg />,
          'awaiting-device-operation': <SignPqVaultSeedOnLedger isNextKey={isSigningNextKey} />,
          'outdated-stacks-app': <OutdatedStacksAppWarningMsgSigning />,
        }}
      />
    </LedgerMsgSigningProvider>
  );
}

interface LedgerSignPqVaultSeedContainerProps {
  request: ActiveLedgerSigningRequest<'sign-pq-vault-seed'>;
}
export function LedgerSignPqVaultSeedContainer({ request }: LedgerSignPqVaultSeedContainerProps) {
  const account = useCurrentStacksAccount();
  const { closeWithError } = useLedgerFlow();
  const ledgerAccount = account?.type === 'ledger' ? account : undefined;

  useEffect(() => {
    if (!ledgerAccount) closeWithError(noLedgerStacksAccountErrorMessage);
  }, [ledgerAccount, closeWithError]);

  if (!ledgerAccount) return null;
  return <LedgerSignPqVaultSeed account={ledgerAccount} request={request} />;
}
