import { PqVaultActionSelectors } from '@tests/selectors/requests.selectors';
import { styled } from 'leather-styles/jsx';

import { type StxSignPqVaultActionRequestParams } from '@leather.io/rpc';
import { pqVaultSeedMessage } from '@leather.io/stacks';
import { AddressDisplayer, Approver, Button, Callout } from '@leather.io/ui';
import { microStxToStx } from '@leather.io/utils';

import { closeWindow } from '@shared/utils';

import { useSwitchAccountSheet } from '@app/common/switch-account/use-switch-account-sheet-context';
import { CrossOriginFrameCallout } from '@app/components/cross-origin-frame-callout';
import { CurrentAccountDisplayer } from '@app/features/current-account/current-account-displayer';
import { useOnOriginTabClose } from '@app/routes/hooks/use-on-tab-closed';

import { useStxSignPqVaultAction } from './use-stx-sign-pq-vault-action';

const titleByAction: Record<StxSignPqVaultActionRequestParams['action'], string> = {
  register: 'Share vault key',
  'withdraw-stx': 'Sign vault withdrawal',
  'rotate-key': 'Replace vault key',
};

const descriptionByAction: Record<StxSignPqVaultActionRequestParams['action'], string> = {
  register: 'Share the public key of your vault with this site so it can open a vault',
  'withdraw-stx': 'Sign a withdrawal of STX from your vault',
  'rotate-key': 'Sign a replacement of your vault key',
};

export function RpcStxSignPqVaultAction() {
  const {
    origin,
    params,
    isLedger,
    isOnVaultNetwork,
    isSigning,
    approve,
    cancel,
    focusInitiatingTab,
  } = useStxSignPqVaultAction();

  useOnOriginTabClose(() => closeWindow());

  const { toggleSwitchAccount } = useSwitchAccountSheet();

  if (!origin) return null;

  function onCancel() {
    cancel();
    closeWindow();
  }

  async function onApprove() {
    await approve();
    closeWindow();
  }

  const needsBlindSigning = isLedger && params.action !== 'register';

  return (
    <Approver requester={origin} width="100%">
      <CrossOriginFrameCallout mb="space.03" width="100%" />
      <Approver.Header
        title={titleByAction[params.action]}
        onPressRequestedByLink={focusInitiatingTab}
      />
      {!isOnVaultNetwork && (
        <Approver.Section>
          <Callout variant="warning" mt="space.03" mb="space.03">
            Vault actions work on Primary Testnet only. Switch Leather to Primary Testnet to
            continue.
          </Callout>
        </Approver.Section>
      )}
      {isLedger && (
        <Approver.Section>
          <Callout variant="info" mt="space.03" mb="space.03">
            Your Ledger will ask you to sign the text {pqVaultSeedMessage}. This derives your vault
            key and moves nothing.
          </Callout>
        </Approver.Section>
      )}
      {needsBlindSigning && (
        <Approver.Section>
          <Callout variant="warning" mt="space.03" mb="space.03">
            The next step needs blind signing turned on in the Stacks app on your Ledger. The device
            shows the vault signature only as the words &quot;is Buffer&quot;. Turn blind signing
            off again afterwards.
            {params.action === 'withdraw-stx' &&
              ' Compare the amount and the recipient on the device with the ones shown here.'}
          </Callout>
        </Approver.Section>
      )}
      <Approver.Section>
        <Approver.Subheader>Action</Approver.Subheader>
        <styled.p textStyle="caption.01" pb="space.03">
          {descriptionByAction[params.action]}
        </styled.p>
      </Approver.Section>
      {params.action === 'withdraw-stx' && (
        <>
          <Approver.Section>
            <Approver.Subheader>Amount</Approver.Subheader>
            <styled.p textStyle="label.02" pb="space.03">
              {microStxToStx(params.amount).toFormat()} STX
            </styled.p>
          </Approver.Section>
          <Approver.Section>
            <Approver.Subheader>Recipient</Approver.Subheader>
            <styled.div pb="space.03">
              <AddressDisplayer address={params.recipient} />
            </styled.div>
          </Approver.Section>
        </>
      )}
      <Approver.Section>
        <Approver.Subheader>With account</Approver.Subheader>
        <styled.div pb="space.03">
          <CurrentAccountDisplayer onSelectAccount={toggleSwitchAccount} />
        </styled.div>
      </Approver.Section>
      <Approver.Actions
        actions={[
          <Button
            key="cancel"
            variant="outline"
            disabled={isSigning}
            onClick={onCancel}
            data-testid={PqVaultActionSelectors.CancelBtn}
          >
            Cancel
          </Button>,
          <Button
            key="approve"
            aria-busy={isSigning}
            disabled={isSigning}
            onClick={() => void onApprove()}
            data-testid={PqVaultActionSelectors.ApproveBtn}
          >
            Approve
          </Button>,
        ]}
      />
    </Approver>
  );
}
