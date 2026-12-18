import { useState } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';
import { link } from 'leather-styles/recipes';
import { ErrorLabel } from '~/components/error-label';

import { Button, Input, Pressable } from '@leather.io/ui';

import { type QuantumVaultFlow } from '../hooks/use-quantum-vault-flow';
import { quantumVaultContent } from '../quantum-vault-content';
import {
  formatStxAmount,
  getMaxDepositMicroStx,
  microStxToStxInput,
} from '../utils/quantum-vault-amount';
import { vaultLeavesPerKey } from '../utils/quantum-vault-plan';
import { QuantumVaultFooterActions, QuantumVaultStepCard } from './quantum-vault-step-card';

interface ReadOnlyFieldProps {
  label: string;
  children: React.ReactNode;
}

function ReadOnlyField({ label, children }: ReadOnlyFieldProps) {
  return (
    <Stack gap="space.01" minWidth={0}>
      <styled.span textStyle="label.02" color="ink.text-secondary">
        {label}
      </styled.span>
      {children}
    </Stack>
  );
}

interface QuantumVaultAmountStepProps {
  flow: QuantumVaultFlow;
}

export function QuantumVaultAmountStep({ flow }: QuantumVaultAmountStepProps) {
  const [isAmountTouched, setIsAmountTouched] = useState(false);
  const [isRecipientTouched, setIsRecipientTouched] = useState(false);
  const { action, unsentSignature, amountCheck, vaultState } = flow;

  if (!action) return null;

  const footer = (
    <QuantumVaultFooterActions
      onBack={() => flow.selectStep(1)}
      primaryLabel={action === 'rotate' ? 'Continue' : 'Review'}
      isPrimaryDisabled={!flow.canReview}
      onPrimary={() => {
        setIsAmountTouched(true);
        setIsRecipientTouched(true);
        flow.review();
      }}
      primaryTestId="quantum-vault-review"
    />
  );

  if (unsentSignature) {
    return (
      <QuantumVaultStepCard
        step={2}
        subtitle={quantumVaultContent.unsentSignatureNote}
        footer={footer}
      >
        {unsentSignature.action === 'withdraw-stx' && (
          <>
            <ReadOnlyField label="Amount (STX)">
              <styled.span textStyle="label.02" color="ink.text-primary">
                {formatStxAmount(BigInt(unsentSignature.amount))}
              </styled.span>
            </ReadOnlyField>
            <ReadOnlyField label="Recipient">
              <styled.span textStyle="address" color="ink.text-primary" wordBreak="break-all">
                {unsentSignature.recipient}
              </styled.span>
            </ReadOnlyField>
          </>
        )}
      </QuantumVaultStepCard>
    );
  }

  const subtitle = quantumVaultContent.stepSubtitles.amount[action];

  if (action === 'rotate') {
    return <QuantumVaultStepCard step={2} subtitle={subtitle} footer={footer} />;
  }

  const isDeposit = action === 'create' || action === 'deposit';
  const showAmountError = isAmountTouched && amountCheck?.status === 'invalid';
  const showRecipientError = isRecipientTouched && !flow.isRecipientValid;

  function selectMax() {
    setIsAmountTouched(true);
    if (isDeposit) {
      if (flow.availableMicroStx === null) return;
      flow.setAmountInput(microStxToStxInput(getMaxDepositMicroStx(flow.availableMicroStx)));
      return;
    }
    if (flow.vaultedMicroStx === null) return;
    flow.setAmountInput(microStxToStxInput(flow.vaultedMicroStx));
  }

  function renderAmountNote() {
    if (showAmountError && amountCheck?.status === 'invalid') {
      return (
        <ErrorLabel data-testid="quantum-vault-amount-error">{amountCheck.message}</ErrorLabel>
      );
    }
    if (flow.amountMicroStx !== null) {
      return (
        <styled.span textStyle="caption.01" color="ink.text-subdued">
          {`${flow.amountMicroStx.toString()} micro-STX`}
        </styled.span>
      );
    }
    return null;
  }

  const signaturesLeft = vaultState ? vaultLeavesPerKey - vaultState.leaf : null;

  return (
    <QuantumVaultStepCard step={2} subtitle={subtitle} footer={footer}>
      <Stack gap="space.02">
        <Input.Root hasError={showAmountError} shrink={flow.amountInput.length > 0}>
          <Input.Label htmlFor="quantum-vault-amount">Amount (STX)</Input.Label>
          <Input.Field
            id="quantum-vault-amount"
            inputMode="decimal"
            autoComplete="off"
            value={flow.amountInput}
            onChange={event => flow.setAmountInput(event.target.value)}
            onBlur={() => setIsAmountTouched(true)}
          />
        </Input.Root>
        <Flex justifyContent="space-between" alignItems="flex-start" gap="space.03">
          <Box minWidth={0}>{renderAmountNote()}</Box>
          <Pressable
            width="auto"
            flexShrink={0}
            bg="transparent"
            color="ink.text-primary"
            textStyle="label.02"
            className={link({ variant: 'underlined' })}
            onClick={selectMax}
          >
            Max
          </Pressable>
        </Flex>
        <styled.p maxWidth="60ch" textStyle="caption.01" color="ink.text-secondary">
          {isDeposit
            ? 'Max leaves 0.5 STX in your account for fees.'
            : `This vault key has ${signaturesLeft ?? 0} vault signatures left. Leather replaces the vault key before it runs out.`}
        </styled.p>
      </Stack>
      {action === 'withdraw' && (
        <Stack gap="space.02">
          <Input.Root hasError={showRecipientError} shrink>
            <Input.Label htmlFor="quantum-vault-recipient">Recipient</Input.Label>
            <Input.Field
              id="quantum-vault-recipient"
              placeholder="Testnet address"
              autoComplete="off"
              value={flow.recipientInput}
              onChange={event => flow.setRecipientInput(event.target.value)}
              onBlur={() => setIsRecipientTouched(true)}
            />
          </Input.Root>
          {showRecipientError && (
            <ErrorLabel data-testid="quantum-vault-recipient-error">
              Enter a testnet address that starts with ST or SN.
            </ErrorLabel>
          )}
          <Box>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsRecipientTouched(true);
                flow.setRecipientInput(flow.owner);
              }}
            >
              Use connected address
            </Button>
          </Box>
        </Stack>
      )}
    </QuantumVaultStepCard>
  );
}
