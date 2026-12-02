import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react';

import { Box, Stack, styled } from 'leather-styles/jsx';

import {
  AddressDisplayer,
  BtcAvatarIcon,
  Button,
  Caption,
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
import { ApprovalCallout, ApprovalNote, ApprovalPermission } from '../pattern/approval-notices';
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
  btcVault,
  ledgerAccount,
  ledgerBitcoinAddress,
  mainnet,
  vaultAccount,
} from '../scenarios/fixtures';
import type { JourneySigner } from './journey-state';
import type { JourneyDefinition, JourneyFeeSpeed, JourneyStep } from './journey-types';
import { isJourneyFeeAffordable, journeyFeeFiat } from './journey-world';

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
  const vault = step.chain === 'bitcoin' ? btcVault.vault : vaultAccount.vault;
  const scopedAccount = definition.category === 'vaults' ? { ...account, vault } : account;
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

function movementLabel(direction: 'in' | 'out' | 'neutral', hasQuote = false) {
  if (hasQuote) return 'Estimated to receive';
  if (direction === 'in') return 'You receive';
  if (direction === 'out') return 'You send';
  return 'Involved';
}

function journeyMovementRows(step: JourneyStep) {
  return step.movements.map((movement, index) => (
    <ApprovalAssetRow
      key={`${movement.symbol}-${movement.direction}-${index}`}
      icon={assetIcon(movement.symbol)}
      label={
        step.kind === 'proposal' || step.kind === 'sign'
          ? 'If broadcast'
          : movementLabel(movement.direction, Boolean(movement.quote))
      }
      amount={<ExactAmount value={movement.amount} symbol={movement.symbol} />}
      fiat={movement.fiat}
      qualifier={
        movement.quote && `Minimum if successful: ${movement.quote.minimum} ${movement.symbol}`
      }
      estimateSource={movement.quote?.source}
      direction={movement.direction}
    />
  ));
}

interface JourneyRequestFactsProps {
  isSwap: boolean;
  step: JourneyStep;
  account: ApprovalAccount;
  accountPicker?: ReactNode;
  onEditFee?(): void;
  feeTriggerRef?: Ref<HTMLButtonElement>;
}

function JourneyRequestFacts({
  isSwap,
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
              value={
                <Caption title={account.address}>{truncateMiddle(account.address, 4)}</Caption>
              }
            />
          )}
        </ApprovalSection>
        <ApprovalSection label="This site will be able to" divided>
          <ApprovalPermission>See your addresses and balances</ApprovalPermission>
          <ApprovalPermission>Request transaction and message approvals</ApprovalPermission>
        </ApprovalSection>
        {step.note && <ApprovalNote>{step.note}</ApprovalNote>}
      </>
    );
  }
  return (
    <>
      {step.callout && <ApprovalCallout title={step.callout} icon={null} />}
      {step.message && (
        <ApprovalSection>
          <ApprovalRow
            label="Message"
            value={<styled.span whiteSpace="pre-wrap">{step.message}</styled.span>}
          />
        </ApprovalSection>
      )}
      {step.recipient && (
        <ApprovalSection>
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
        <ApprovalSection label="What moves" isSwap={isSwap}>
          {journeyMovementRows(step)}
        </ApprovalSection>
      )}
      {step.fee && (
        <ApprovalSection>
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
    </>
  );
}

interface JourneyRequestDetailsProps {
  step: JourneyStep;
  account: ApprovalAccount;
}

function JourneyRequestDetails({ step, account }: JourneyRequestDetailsProps) {
  const isConnect = step.kind === 'connect';
  const network = step.chain === 'bitcoin' ? 'Bitcoin mainnet' : 'Stacks mainnet';
  return (
    <ApprovalSection
      label="Details"
      divided
      collapsible
      summary={step.functionName ? 'Method, contract and function' : 'Method and network'}
    >
      <ApprovalRow label="Method" value={<ApprovalIdentifier>{step.method}</ApprovalIdentifier>} />
      {step.contractName && !step.deployment && (
        <ApprovalRow
          label="Contract"
          value={<ApprovalIdentifier principal>{step.contractName}</ApprovalIdentifier>}
        />
      )}
      {step.functionName && (
        <ApprovalRow
          label="Function"
          value={<ApprovalIdentifier>{step.functionName}</ApprovalIdentifier>}
        />
      )}
      <ApprovalRow label="Network" value={network} />
      {step.kind !== 'broadcast' && (
        <ApprovalRow
          label={isConnect ? 'Shared account address' : 'Signing account address'}
          value={<AddressDisplayer address={account.address} />}
          caption={account.signer === 'ledger' ? 'Ledger account' : 'Software account'}
        />
      )}
      {account.vault && (
        <ApprovalRow
          label="Vault address"
          value={<AddressDisplayer address={account.vault.address} />}
          caption={`${account.vault.threshold} signatures required`}
        />
      )}
    </ApprovalSection>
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
    : movementLabel(footerMovement?.direction ?? 'out');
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
          isSwap={definition.id === 'bitflow-swap' || definition.id === 'internal-swap'}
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
        <JourneyRequestDetails step={step} account={account} />
      </ApprovalShell>
    </JourneyViewProvider>
  );
}

interface JourneyWalletReceiptProps {
  definition: JourneyDefinition;
  step: JourneyStep;
  signer: JourneySigner;
  failed?: boolean;
  feePaid?: boolean;
  onBack(): void;
}

export function JourneyWalletReceipt({
  definition,
  step,
  signer,
  failed = false,
  feePaid = false,
  onBack,
}: JourneyWalletReceiptProps) {
  const account = journeyAccount(definition, step, signer);
  const failureDetail = feePaid
    ? 'Only the network fee was paid.'
    : 'No assets moved and no fee was paid.';
  return (
    <ApprovalOptionsProvider isSolo>
      <ApprovalShell
        footer={
          <Box py="space.05" style={approvalContentInsetStyle}>
            <Button fullWidth size="lg" onClick={onBack}>
              Done
            </Button>
          </Box>
        }
      >
        <Stack gap="space.02" style={approvalContentInsetStyle} pt="space.06" pb="space.03">
          <styled.h1 textStyle="heading.04">
            {failed ? 'Transaction failed' : 'Transaction sent'}
          </styled.h1>
          <styled.p role="status" textStyle="caption.01" color="ink.text-subdued">
            {failed ? failureDetail : 'Submitted to the network.'}
          </styled.p>
        </Stack>
        <ApprovalSection label="Details" divided>
          <ApprovalRow label="Action" value={step.title} />
          {step.recipient && (
            <ApprovalRow label="Recipient" value={<AddressDisplayer address={step.recipient} />} />
          )}
          <ApprovalRow label="Account" value={account.vault?.name ?? account.name} />
        </ApprovalSection>
      </ApprovalShell>
    </ApprovalOptionsProvider>
  );
}
