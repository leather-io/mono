import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react';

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
import {
  ApprovalAccountPickerButton,
  ApprovalAccountPickerSheet,
} from '../pattern/approval-account-picker-sheet';
import { ApprovalDirectionProvider } from '../pattern/approval-direction';
import { ApprovalFeePicker } from '../pattern/approval-fee-picker';
import { ApprovalFooter } from '../pattern/approval-footer';
import { truncateMiddle } from '../pattern/approval-format';
import { ApprovalHeader } from '../pattern/approval-header';
import {
  ApprovalHistoryHeader,
  ApprovalHistoryShell,
  ApprovalHistoryStatus,
  historyStatusText,
} from '../pattern/approval-history';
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
import { ApprovalPanel } from '../pattern/approval-tray';
import type { ApprovalAccount, ApprovalRequester } from '../pattern/approval-types';
import {
  account1,
  btcAccount1,
  ledgerAccount,
  ledgerBitcoinAddress,
  mainnet,
  vaultAccount,
} from '../scenarios/fixtures';
import { JourneyBridgeProgress, type JourneyBridgeProgressProps } from './journey-bridge-progress';
import type { JourneySigner } from './journey-state';
import type { JourneyDefinition, JourneyFeeSpeed, JourneyStep } from './journey-types';
import { isJourneyFeeAffordable, journeyFeeFiat, journeyOutcomeMovements } from './journey-world';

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

export function journeyAccount(
  definition: JourneyDefinition,
  step: JourneyStep,
  signer: JourneySigner
): ApprovalAccount {
  const account = signer === 'ledger' ? ledgerAccount : account1;
  const scopedAccount =
    definition.category === 'vaults' ? { ...account, vault: vaultAccount.vault } : account;
  if (step.chain === 'bitcoin') {
    const address = signer === 'ledger' ? ledgerBitcoinAddress : btcAccount1.nativeSegwit;
    return { ...scopedAccount, address };
  }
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
  accountPicker?: ReactNode;
  onEditFee?(): void;
  feeTriggerRef?: Ref<HTMLButtonElement>;
}

function JourneyRequestFacts({
  step,
  account,
  accountPicker,
  onEditFee,
  feeTriggerRef,
}: JourneyRequestFactsProps) {
  if (step.kind === 'connect') {
    return (
      <>
        <ApprovalSection label="Account">
          {accountPicker ?? (
            <ApprovalRow
              label={account.name}
              value={<ApprovalIdentifier>{truncateMiddle(account.address, 4)}</ApprovalIdentifier>}
            />
          )}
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
          <ApprovalRecipientRow
            address={<AddressDisplayer address={step.recipient} />}
            caption={step.memo ? `Memo: ${step.memo}` : undefined}
          />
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
            fiat={journeyFeeFiat(step.fee)}
            speed={step.fee.speed}
            onEdit={onEditFee}
            editTriggerRef={feeTriggerRef}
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
      {step.deployment && step.contractName && (
        <ApprovalSection label="Contract">
          <ApprovalRow
            label="Contract ID"
            value={
              <ApprovalIdentifier principal>
                {`${account.address}.${step.contractName}`}
              </ApprovalIdentifier>
            }
          />
          <ApprovalRow
            label="Clarity version"
            value={`Clarity ${step.deployment.clarityVersion}`}
          />
          <ApprovalRow
            label="Code"
            value={<ApprovalPanel mono>{step.deployment.code}</ApprovalPanel>}
          />
        </ApprovalSection>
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
        {step.contractName && !step.deployment && (
          <ApprovalRow label="Contract" value={step.contractName} />
        )}
      </ApprovalSection>
    </>
  );
}

interface JourneyApprovalViewProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  signer: JourneySigner;
  onAccountChange?(signer: JourneySigner): void;
  onApprove?(): void;
  onReject?(): void;
  onFeeChange?(speed: JourneyFeeSpeed): void;
  feeBalances?: { symbol: string; amount: string }[];
}

const feeSpeedLabels: Record<JourneyFeeSpeed, string> = {
  slow: 'Slow',
  standard: 'Standard',
  fast: 'Fast',
};

export function JourneyApprovalView({
  definition,
  step,
  signer,
  onAccountChange,
  onApprove,
  onReject,
  onFeeChange,
  feeBalances,
}: JourneyApprovalViewProps) {
  const [isAccountPickerRequested, setAccountPickerRequested] = useState(false);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreAccountFocus = useRef(false);
  const isConnect = step.kind === 'connect';
  const canChangeAccount = isConnect && Boolean(onAccountChange);
  const isAccountPickerOpen = isAccountPickerRequested && canChangeAccount;

  useEffect(() => {
    if (isAccountPickerOpen || !restoreAccountFocus.current) return;
    restoreAccountFocus.current = false;
    accountTriggerRef.current?.focus();
  }, [isAccountPickerOpen]);

  function dismissAccountPicker() {
    restoreAccountFocus.current = true;
    setAccountPickerRequested(false);
  }

  const [isFeePickerRequested, setFeePickerRequested] = useState(false);
  const feeTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreFeeFocus = useRef(false);
  const fee = step.fee;
  const feeChoices = step.feeChoices ?? [];
  const canEditFee = Boolean(
    onFeeChange && step.kind === 'transaction' && fee && feeChoices.length > 1
  );
  const isFeePickerOpen = isFeePickerRequested && canEditFee;

  useEffect(() => {
    if (isFeePickerOpen || !restoreFeeFocus.current) return;
    restoreFeeFocus.current = false;
    feeTriggerRef.current?.focus();
  }, [isFeePickerOpen]);

  function dismissFeePicker() {
    restoreFeeFocus.current = true;
    setFeePickerRequested(false);
  }

  const account = journeyAccount(definition, step, signer);
  const footerMovement =
    step.movements.find(movement => movement.direction === 'out') ??
    step.movements.find(movement => movement.direction === 'in');
  const isDeferredTransfer = step.kind === 'proposal' || step.kind === 'sign';
  const footerLabel = isDeferredTransfer
    ? 'If broadcast'
    : movementLabel(footerMovement?.direction ?? 'out', false);
  const isSignature = step.kind !== 'connect' && step.kind !== 'broadcast';
  const primaryLabel = signer === 'ledger' && isSignature ? 'Sign on Ledger' : step.primaryLabel;
  const accountPicker = isAccountPickerOpen ? (
    <ApprovalAccountPickerSheet
      accounts={[
        journeyAccount(definition, step, 'software'),
        journeyAccount(definition, step, 'ledger'),
      ]}
      account={account}
      onSelect={selected => {
        if (selected.signer === 'software' || selected.signer === 'ledger') {
          onAccountChange?.(selected.signer);
        }
        dismissAccountPicker();
      }}
      onDismiss={dismissAccountPicker}
    />
  ) : undefined;
  return (
    <JourneyViewProvider isConnect={isConnect} hasLaunch={onApprove !== undefined}>
      <ApprovalShell
        isBackgroundInert={isFeePickerOpen || isAccountPickerOpen}
        overlay={
          fee && isFeePickerOpen ? (
            <ApprovalFeePicker
              options={feeChoices.map(choice => {
                const option = { ...fee, ...choice };
                return {
                  speed: choice.speed,
                  label: feeSpeedLabels[choice.speed],
                  amount: <ExactAmount value={choice.amount} symbol={fee.symbol} />,
                  fiat: journeyFeeFiat(option),
                  isDisabled: feeBalances && !isJourneyFeeAffordable(step, option, feeBalances),
                };
              })}
              selectedSpeed={fee.speed ?? 'standard'}
              onSelect={speed => {
                const choice = feeChoices.find(item => item.speed === speed);
                if (choice) onFeeChange?.(choice.speed);
                dismissFeePicker();
              }}
              onDismiss={dismissFeePicker}
            />
          ) : (
            accountPicker
          )
        }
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
              fee
                ? {
                    label: isDeferredTransfer ? 'Fee if broadcast' : 'Fee',
                    amount: <ExactAmount value={fee.amount} symbol={fee.symbol} />,
                    caption: journeyFeeFiat(fee),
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
        <JourneyRequestFacts
          step={step}
          account={account}
          accountPicker={
            canChangeAccount ? (
              <ApprovalAccountPickerButton
                account={account}
                isOpen={isAccountPickerOpen}
                onClick={() => setAccountPickerRequested(true)}
                triggerRef={accountTriggerRef}
              />
            ) : undefined
          }
          onEditFee={canEditFee ? () => setFeePickerRequested(true) : undefined}
          feeTriggerRef={feeTriggerRef}
        />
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
  signer?: JourneySigner | null;
  feePaid?: boolean;
  receiptId?: string;
  bridge?: JourneyBridgeProgressProps;
}

function outcomeTitle(state: JourneyOutcomeViewProps['state']) {
  if (state === 'signed') return 'Signed · not broadcast';
  if (state === 'pending') return 'Transaction sent';
  if (state === 'failed') return 'Transaction failed';
  return 'Transaction confirmed';
}

function journeyAppOutcomeTitle(
  definition: JourneyDefinition,
  step: JourneyStep,
  state: JourneyOutcomeViewProps['state']
) {
  if (step.kind === 'connect') return `Connected to ${definition.appName}`;
  return outcomeTitle(state);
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
  account?: ApprovalAccount;
  receiptId?: string;
  state: JourneyOutcomeViewProps['state'];
  entry: 'activity' | 'wallet';
  feePaid: boolean;
  bridge?: JourneyBridgeProgressProps;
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
  bridge,
  onBack,
}: JourneyWalletResultProps) {
  const isActivity = entry === 'activity';
  const note = bridge ? undefined : outcomeNote(step, state, feePaid);
  const status = state === 'signed' ? 'pending' : state;
  const movements = journeyOutcomeMovements(step, bridge?.receipt.bridgeStatus);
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
                {bridge ? 'Bridge deposit' : walletStatusLabels[state]}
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
        {bridge && (
          <ApprovalSection label="Bridge progress">
            <JourneyBridgeProgress {...bridge} />
          </ApprovalSection>
        )}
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
              fiat={journeyFeeFiat(paidFee)}
              speed={paidFee.speed}
            />
          )}
          <ApprovalRow
            label="Account"
            value={account?.vault?.name ?? account?.name ?? 'Original account unavailable'}
          />
          {account?.vault && <ApprovalRow label="Signed by" value={account.name} />}
          {step.name && <ApprovalRow label="Name" value={step.name} />}
          {step.kind === 'connect' && account && (
            <ApprovalRow
              label="Shared address"
              value={<AddressDisplayer address={account.address} />}
            />
          )}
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
  bridge,
}: JourneyOutcomeViewProps) {
  const account = signer === null ? undefined : journeyAccount(definition, step, signer);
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
        bridge={bridge}
        onBack={onBack}
      />
    );
  }
  const historyState = state === 'signed' ? 'pending' : state;
  const signatureLabel = state === 'signed' ? 'Signed · not broadcast' : undefined;
  const outcomeDetail = bridge ? undefined : outcomeNote(step, state, feePaid);
  const movements = journeyOutcomeMovements(step, bridge?.receipt.bridgeStatus);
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
            bridge ? 'Bitcoin bridge deposit' : journeyAppOutcomeTitle(definition, step, state)
          }
          date="Just now · demo"
          requester={journeyRequester(definition)}
          statusLabel={step.kind === 'connect' ? 'Connected' : signatureLabel}
          note={step.kind === 'connect' ? 'Public account shared. No funds moved.' : outcomeDetail}
        />
        {bridge && (
          <ApprovalSection label="Bridge progress">
            <JourneyBridgeProgress {...bridge} />
          </ApprovalSection>
        )}
        {state === 'confirmed' && step.kind !== 'connect' && movements.length > 0 && (
          <ApprovalSection label="What moved">
            {journeyMovementRows({ ...step, movements }, true)}
          </ApprovalSection>
        )}
        {(state === 'confirmed' || (state === 'failed' && feePaid)) && step.fee && (
          <ApprovalSection label="Fee paid">
            <ApprovalFeeRow
              label="Fee paid"
              amount={<ExactAmount value={step.fee.amount} symbol={step.fee.symbol} />}
              fiat={journeyFeeFiat(step.fee)}
              speed={step.fee.speed}
            />
          </ApprovalSection>
        )}
        <ApprovalSection label="Details" divided>
          <ApprovalRow
            label="Account"
            value={account?.vault?.name ?? account?.name ?? 'Original account unavailable'}
          />
          {account?.vault && <ApprovalRow label="Signed by" value={account.name} />}
          {step.recipient && (
            <ApprovalRecipientRow address={<AddressDisplayer address={step.recipient} />} />
          )}
          {step.name && <ApprovalRow label="Name" value={step.name} />}
          {step.kind === 'connect' && account && (
            <ApprovalRow
              label="Shared address"
              value={<AddressDisplayer address={account.address} />}
            />
          )}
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
