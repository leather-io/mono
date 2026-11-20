import type { ReactNode } from 'react';

import { Box, Stack, styled } from 'leather-styles/jsx';

import {
  AddressDisplayer,
  BtcAvatarIcon,
  Button,
  PlaceholderIcon,
  SbtcAvatarIcon,
  StxAvatarIcon,
  UsdcxAvatarIcon,
} from '@leather.io/ui';

import { handshakeDirection } from '../directions/handshake-direction';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { ApprovalFooter } from '../pattern/approval-footer';
import { ApprovalHeader } from '../pattern/approval-header';
import {
  ApprovalHistoryHeader,
  ApprovalHistoryShell,
  ApprovalHistoryStatus,
  historyStatusText,
} from '../pattern/approval-history';
import { ApprovalAccountPicker } from '../pattern/approval-identity';
import { ApprovalNote, ApprovalPermission } from '../pattern/approval-notices';
import { ApprovalOptionsProvider } from '../pattern/approval-options';
import {
  ApprovalAssetRow,
  ApprovalFeeRow,
  ApprovalIdentifier,
  ApprovalRecipientRow,
  ApprovalRow,
  ExactAmount,
} from '../pattern/approval-rows';
import { ApprovalIntent, ApprovalSection, ApprovalShell } from '../pattern/approval-shell';
import { approvalContentInsetStyle } from '../pattern/approval-spacing';
import type { ApprovalAccount, ApprovalRequester } from '../pattern/approval-types';
import { account1, btcAccount1, ledgerAccount, mainnet, vaultAccount } from '../scenarios/fixtures';
import type { JourneyDefinition, JourneyStep } from './journey-types';

interface JourneyViewProviderProps {
  children: ReactNode;
  isConnect?: boolean;
  hasLaunch?: boolean;
}

function JourneyViewProvider({
  children,
  isConnect = false,
  hasLaunch = false,
}: JourneyViewProviderProps) {
  return (
    <ApprovalDirectionProvider direction={handshakeDirection}>
      <ApprovalOptionsProvider
        titleStyle="current"
        containers="interactive"
        isSolo
        isConnect={isConnect}
        hasLaunch={hasLaunch}
      >
        {children}
      </ApprovalOptionsProvider>
    </ApprovalDirectionProvider>
  );
}

function journeyAccount(
  definition: JourneyDefinition,
  step: JourneyStep,
  signer: JourneyApprovalViewProps['signer']
): ApprovalAccount {
  const account = signer === 'ledger' ? ledgerAccount : account1;
  const scopedAccount =
    definition.category === 'vaults' ? { ...account, vault: vaultAccount.vault } : account;
  if (step.chain === 'bitcoin') return { ...scopedAccount, address: btcAccount1.nativeSegwit };
  return scopedAccount;
}

function journeyRequester(definition: JourneyDefinition, isConnect = false): ApprovalRequester {
  return {
    origin: definition.origin,
    connection: isConnect ? 'not-connected' : 'connected',
  };
}

function assetIcon(symbol: string) {
  switch (symbol) {
    case 'BTC':
      return <BtcAvatarIcon size="md" />;
    case 'STX':
      return <StxAvatarIcon size="md" />;
    case 'sBTC':
      return <SbtcAvatarIcon size="md" />;
    case 'USDCx':
      return <UsdcxAvatarIcon size="md" />;
    default:
      return <PlaceholderIcon />;
  }
}

function movementLabel(direction: 'in' | 'out' | 'neutral', isOutcome: boolean) {
  if (direction === 'in') return isOutcome ? 'You received' : 'You receive';
  if (direction === 'out') return isOutcome ? 'You sent' : 'You send';
  return isOutcome ? 'Changed' : 'Involved';
}

function journeyMovementRows(step: JourneyStep, isOutcome = false) {
  return step.movements.map((movement, index) => (
    <ApprovalAssetRow
      key={`${movement.symbol}-${movement.direction}-${index}`}
      icon={assetIcon(movement.symbol)}
      label={
        step.kind === 'proposal' || step.kind === 'sign'
          ? 'If broadcast'
          : movementLabel(movement.direction, isOutcome)
      }
      amount={<ExactAmount value={movement.amount} symbol={movement.symbol} />}
      fiat={movement.fiat}
      direction={movement.direction}
    />
  ));
}

interface JourneyRequestFactsProps {
  step: JourneyStep;
  account: ApprovalAccount;
}

function JourneyRequestFacts({ step, account }: JourneyRequestFactsProps) {
  if (step.kind === 'connect') {
    return (
      <>
        <ApprovalSection label="Account">
          <ApprovalAccountPicker account={account} bitcoinAddress={btcAccount1.nativeSegwit} />
        </ApprovalSection>
        <ApprovalSection label="This site will be able to" divided>
          <ApprovalPermission>See your addresses and balances</ApprovalPermission>
          <ApprovalPermission>Request transaction and message approvals</ApprovalPermission>
        </ApprovalSection>
      </>
    );
  }
  return (
    <>
      {step.message && (
        <ApprovalSection label="Message">
          <ApprovalRow label="Message" value={step.message} />
        </ApprovalSection>
      )}
      {step.recipient && (
        <ApprovalSection label="Recipient">
          <ApprovalRecipientRow address={<AddressDisplayer address={step.recipient} />} />
        </ApprovalSection>
      )}
      {step.name && (
        <ApprovalSection label="Name">
          <ApprovalRow label="Register to your account" value={step.name} />
        </ApprovalSection>
      )}
      {step.movements.length > 0 && (
        <ApprovalSection label="What moves">{journeyMovementRows(step)}</ApprovalSection>
      )}
      {step.fee && (
        <ApprovalSection label="Fee">
          <ApprovalFeeRow
            label={step.kind === 'proposal' || step.kind === 'sign' ? 'Fee if broadcast' : 'Fee'}
            amount={<ExactAmount value={step.fee.amount} symbol={step.fee.symbol} />}
            speed={step.fee.speed}
          />
        </ApprovalSection>
      )}
      {(step.protection || step.note) && (
        <ApprovalNote>
          {step.protection}
          {step.protection && step.note ? ' ' : undefined}
          {step.note}
        </ApprovalNote>
      )}
      <ApprovalSection label="Details" divided collapsible summary="Method and contract">
        <ApprovalRow
          label="Method"
          value={<ApprovalIdentifier>{step.method}</ApprovalIdentifier>}
        />
        {step.functionName && (
          <ApprovalRow
            label="Function"
            value={<ApprovalIdentifier>{step.functionName}</ApprovalIdentifier>}
          />
        )}
        {step.contractName && <ApprovalRow label="Contract" value={step.contractName} />}
      </ApprovalSection>
    </>
  );
}

interface JourneyApprovalViewProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  signer: 'software' | 'ledger';
  onApprove?(): void;
  onReject?(): void;
}

export function JourneyApprovalView({
  definition,
  step,
  signer,
  onApprove,
  onReject,
}: JourneyApprovalViewProps) {
  const account = journeyAccount(definition, step, signer);
  const isConnect = step.kind === 'connect';
  const footerMovement =
    step.movements.find(movement => movement.direction === 'out') ??
    step.movements.find(movement => movement.direction === 'in');
  const isDeferredTransfer = step.kind === 'proposal' || step.kind === 'sign';
  const footerLabel = isDeferredTransfer
    ? 'If broadcast'
    : movementLabel(footerMovement?.direction ?? 'out', false);
  const isSignature = step.kind !== 'connect' && step.kind !== 'broadcast';
  const primaryLabel = signer === 'ledger' && isSignature ? 'Sign on Ledger' : step.primaryLabel;
  return (
    <JourneyViewProvider isConnect={isConnect} hasLaunch={onApprove !== undefined}>
      <ApprovalShell
        footer={
          <ApprovalFooter
            primaryLabel={primaryLabel}
            primaryIntent={definition.id === 'generic-unrestricted' ? 'danger' : 'default'}
            confirmation={
              definition.id === 'generic-unrestricted'
                ? {
                    mode: 'acknowledge',
                    statement: 'I understand there is no enforced spending limit',
                  }
                : undefined
            }
            total={
              footerMovement
                ? {
                    label: footerLabel,
                    amount: (
                      <ExactAmount value={footerMovement.amount} symbol={footerMovement.symbol} />
                    ),
                    fiat: footerMovement.fiat,
                  }
                : undefined
            }
            secondaryTotal={
              step.fee
                ? {
                    label: isDeferredTransfer ? 'Fee if broadcast' : 'Fee',
                    amount: <ExactAmount value={step.fee.amount} symbol={step.fee.symbol} />,
                  }
                : undefined
            }
            onPrimaryClick={onApprove}
            onSecondaryClick={onReject}
          />
        }
      >
        <ApprovalHeader
          requester={journeyRequester(definition, isConnect)}
          account={isConnect ? undefined : account}
          connecting={isConnect ? account : undefined}
          network={mainnet}
        />
        <ApprovalIntent title={step.title} />
        <JourneyRequestFacts step={step} account={account} />
      </ApprovalShell>
    </JourneyViewProvider>
  );
}

interface JourneyOutcomeViewProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  state: 'pending' | 'confirmed' | 'failed' | 'signed';
  entry?: 'app' | 'activity' | 'wallet';
  onBack?(): void;
  signer?: 'software' | 'ledger';
  feePaid?: boolean;
  receiptId?: string;
}

function outcomeTitle(state: JourneyOutcomeViewProps['state']) {
  if (state === 'signed') return 'Signed · not broadcast';
  if (state === 'pending') return 'Transaction sent';
  if (state === 'failed') return 'Transaction failed';
  return 'Transaction confirmed';
}

function outcomeNote(step: JourneyStep, state: JourneyOutcomeViewProps['state'], feePaid: boolean) {
  if (state === 'signed')
    return (
      step.waits ?? 'The signature is ready. Nothing has been broadcast and no fee has been paid.'
    );
  if (state === 'pending') return 'Waiting for confirmation.';
  if (state === 'failed') {
    if (!feePaid)
      return 'The request stopped before broadcast. No assets moved and no fee was paid.';
    return 'Only the network fee was paid.';
  }
  return undefined;
}

interface JourneyWalletResultProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  account: ApprovalAccount;
  receiptId?: string;
  state: JourneyOutcomeViewProps['state'];
  entry: 'activity' | 'wallet';
  feePaid: boolean;
  onBack?(): void;
}

const walletStatusLabels = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  failed: 'Failed',
  signed: 'Signed · not broadcast',
};

function JourneyWalletResult({
  definition,
  step,
  account,
  receiptId,
  state,
  entry,
  feePaid,
  onBack,
}: JourneyWalletResultProps) {
  const isActivity = entry === 'activity';
  const note = outcomeNote(step, state, feePaid);
  const status = state === 'signed' ? 'pending' : state;
  const movements = step.outcomeMovements ?? step.movements;
  const paidFee = state === 'confirmed' || (state === 'failed' && feePaid) ? step.fee : undefined;
  return (
    <ApprovalOptionsProvider titleStyle="current" isSolo>
      <ApprovalShell
        footer={
          !isActivity && onBack ? (
            <Box p="space.05">
              <Button fullWidth size="lg" onClick={onBack}>
                View activity
              </Button>
            </Box>
          ) : null
        }
      >
        {isActivity && <ApprovalHistoryHeader account={account} onBack={onBack} />}
        <Stack
          gap="space.02"
          style={approvalContentInsetStyle}
          pt={isActivity ? 'space.01' : 'space.06'}
          pb="space.03"
        >
          <styled.h1 textStyle={isActivity ? 'label.02' : 'heading.04'}>
            {isActivity ? 'Transaction details' : outcomeTitle(state)}
          </styled.h1>
          {isActivity && (
            <styled.p role="status" textStyle="caption.01" color="ink.text-subdued">
              <styled.span className={historyStatusText[status]}>
                {walletStatusLabels[state]}
              </styled.span>
              {' · Just now · demo'}
            </styled.p>
          )}
          {note && (
            <styled.p textStyle="caption.01" color="ink.text-subdued">
              {note}
            </styled.p>
          )}
        </Stack>
        {state === 'confirmed' && step.kind !== 'connect' && movements.length > 0 && (
          <ApprovalSection label="What moved">
            {journeyMovementRows({ ...step, movements }, true)}
          </ApprovalSection>
        )}
        {step.recipient && (
          <ApprovalSection>
            <ApprovalRow label="Recipient" value={<AddressDisplayer address={step.recipient} />} />
          </ApprovalSection>
        )}
        <ApprovalSection label="Details" divided>
          {paidFee && (
            <ApprovalFeeRow
              label="Fee paid"
              amount={<ExactAmount value={paidFee.amount} symbol={paidFee.symbol} />}
              speed={paidFee.speed}
            />
          )}
          <ApprovalRow label="Account" value={account.vault?.name ?? account.name} />
          {account.vault && <ApprovalRow label="Signed by" value={account.name} />}
          {step.name && <ApprovalRow label="Name" value={step.name} />}
          <ApprovalRow label="Action" value={step.title} />
          <ApprovalRow label="App" value={definition.appName} />
          {receiptId && (step.kind === 'transaction' || step.kind === 'broadcast') && (
            <ApprovalRow
              label="Demo receipt"
              value={<ApprovalIdentifier>{receiptId}</ApprovalIdentifier>}
            />
          )}
        </ApprovalSection>
      </ApprovalShell>
    </ApprovalOptionsProvider>
  );
}

export function JourneyOutcomeView({
  definition,
  step,
  state,
  onBack,
  signer = 'software',
  feePaid = true,
  receiptId,
  entry = 'app',
}: JourneyOutcomeViewProps) {
  const account = journeyAccount(definition, step, signer);
  if (entry !== 'app') {
    return (
      <JourneyWalletResult
        definition={definition}
        step={step}
        account={account}
        receiptId={receiptId}
        state={state}
        entry={entry}
        feePaid={feePaid}
        onBack={onBack}
      />
    );
  }
  const historyState = state === 'signed' ? 'pending' : state;
  const signatureLabel = state === 'signed' ? 'Signed · not broadcast' : undefined;
  return (
    <JourneyViewProvider>
      <ApprovalHistoryShell
        state={historyState}
        footer={
          <Box p="space.05">
            <Button fullWidth size="lg" onClick={onBack}>
              Back to app
            </Button>
          </Box>
        }
      >
        <ApprovalHistoryHeader account={account} onBack={onBack} />
        <ApprovalHistoryStatus
          title={
            step.kind === 'connect' ? `Connected to ${definition.appName}` : outcomeTitle(state)
          }
          date="Just now · demo"
          requester={journeyRequester(definition)}
          statusLabel={step.kind === 'connect' ? 'Connected' : signatureLabel}
          note={
            step.kind === 'connect'
              ? 'Public account shared. No funds moved.'
              : outcomeNote(step, state, feePaid)
          }
        />
        {state === 'confirmed' && step.kind !== 'connect' && (
          <ApprovalSection label="What moved">
            {journeyMovementRows(
              { ...step, movements: step.outcomeMovements ?? step.movements },
              true
            )}
          </ApprovalSection>
        )}
        {(state === 'confirmed' || (state === 'failed' && feePaid)) && step.fee && (
          <ApprovalSection label="Fee paid">
            <ApprovalFeeRow
              label="Fee paid"
              amount={<ExactAmount value={step.fee.amount} symbol={step.fee.symbol} />}
              speed={step.fee.speed}
            />
          </ApprovalSection>
        )}
        <ApprovalSection label="Details" divided>
          <ApprovalRow label="Account" value={account.vault?.name ?? account.name} />
          {account.vault && <ApprovalRow label="Signed by" value={account.name} />}
          {step.recipient && (
            <ApprovalRecipientRow address={<AddressDisplayer address={step.recipient} />} />
          )}
          {step.name && <ApprovalRow label="Name" value={step.name} />}
          <ApprovalRow label="Action" value={step.title} />
          <ApprovalRow label="App" value={definition.appName} />
          {receiptId && (step.kind === 'transaction' || step.kind === 'broadcast') && (
            <ApprovalRow
              label="Demo receipt"
              value={<ApprovalIdentifier>{receiptId}</ApprovalIdentifier>}
            />
          )}
        </ApprovalSection>
      </ApprovalHistoryShell>
    </JourneyViewProvider>
  );
}
