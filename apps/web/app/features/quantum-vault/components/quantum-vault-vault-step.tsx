import { type ComponentType } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';
import { CopyAddress } from '~/components/copy-address';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';

import { ArrowDownIcon, ArrowRotateClockwiseIcon, ArrowUpIcon, Pressable } from '@leather.io/ui';

import { type QuantumVaultFlow } from '../hooks/use-quantum-vault-flow';
import { quantumVaultContent } from '../quantum-vault-content';
import {
  type VaultAction,
  formatRequestCount,
  lastVaultLeaf,
  vaultLeavesPerKey,
} from '../utils/quantum-vault-plan';
import { QuantumVaultCallout } from './quantum-vault-callout';
import { QuantumVaultFooterActions, QuantumVaultStepCard } from './quantum-vault-step-card';

interface ChoiceCardProps {
  icon: ComponentType<{ variant: 'small'; color: 'current' }>;
  title: string;
  requestCount: number;
  line: string;
  disabled: boolean;
  testId: string;
  onClick(): void;
}

function ChoiceCard({
  icon: Icon,
  title,
  requestCount,
  line,
  disabled,
  testId,
  onClick,
}: ChoiceCardProps) {
  const textColor = disabled ? 'ink.text-non-interactive' : 'ink.text-primary';
  const supportColor = disabled ? 'ink.text-non-interactive' : 'ink.text-secondary';
  const requestInteractionStyle = disabled ? undefined : { color: 'ink.text-secondary' };
  return (
    <Pressable
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      flexDirection="column"
      alignItems="flex-start"
      textAlign="left"
      gap="space.02"
      p="space.04"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="md"
      minWidth={0}
      height="100%"
      bg="ink.background-primary"
      _before={{ display: 'none' }}
      _hover={disabled ? undefined : { bg: 'ink.component-background-hover' }}
      _active={disabled ? undefined : { bg: 'ink.component-background-pressed' }}
      _focusVisible={{ boxShadow: 'inset 0 0 0 2px {colors.blue.text-primary}' }}
    >
      <Flex
        color={supportColor}
        width="32px"
        height="32px"
        alignItems="center"
        justifyContent="center"
        bg="ink.component-background-default"
        borderRadius="sm"
        aria-hidden
      >
        <Icon variant="small" color="current" />
      </Flex>
      <Stack gap="0">
        <styled.span textStyle="label.01" color={textColor}>
          {title}
        </styled.span>
        <styled.span maxWidth="60ch" textStyle="caption.01" color={supportColor}>
          {line}
        </styled.span>
      </Stack>
      <styled.span
        textStyle="caption.02"
        color={disabled ? 'ink.text-non-interactive' : 'ink.text-subdued'}
        mt="auto"
        pt="space.02"
        _groupHover={requestInteractionStyle}
        _groupActive={requestInteractionStyle}
      >
        {`${formatRequestCount(requestCount)} in Leather`}
      </styled.span>
    </Pressable>
  );
}

interface QuantumVaultVaultStepProps {
  flow: QuantumVaultFlow;
}

export function QuantumVaultVaultStep({ flow }: QuantumVaultVaultStepProps) {
  const { vaultState, hasVault, availability, unsentSignature } = flow;
  const isVaultReadFailed = flow.reads.vault.isError;
  const hasVaultOrRegister = hasVault === true || flow.hasRegisterSubmitted;
  const depositAction: VaultAction = hasVaultOrRegister ? 'deposit' : 'create';

  function countRequests(action: VaultAction) {
    return flow.getPlanFor(action).length;
  }

  const notes = (
    <>
      {isVaultReadFailed && (
        <QuantumVaultCallout variant="error">
          {`The vault could not be read from ${quantumVaultNetworkConfig.apiHost}. Deposit and Withdraw stay off until it can. Use Refresh to read again.`}
        </QuantumVaultCallout>
      )}
      {flow.reads.pendingVaultCall.isError && !unsentSignature && (
        <QuantumVaultCallout variant="error" data-testid="quantum-vault-pending-read-failed-note">
          {quantumVaultContent.pendingReadFailedNote}
        </QuantumVaultCallout>
      )}
      {flow.isVaultCallPending && !unsentSignature && (
        <QuantumVaultCallout variant="info" data-testid="quantum-vault-pending-note">
          {quantumVaultContent.pendingNote}
        </QuantumVaultCallout>
      )}
      {vaultState && vaultState.leaf >= lastVaultLeaf && (
        <QuantumVaultCallout variant="warning" data-testid="quantum-vault-leaf-note">
          {quantumVaultContent.leafNote}
        </QuantumVaultCallout>
      )}
    </>
  );

  if (unsentSignature) {
    return (
      <QuantumVaultStepCard
        step={1}
        subtitle={quantumVaultContent.stepSubtitles.vault}
        notices={
          <QuantumVaultCallout variant="warning" data-testid="quantum-vault-unsent-note">
            {quantumVaultContent.unsentSignatureNote}
          </QuantumVaultCallout>
        }
        footer={
          <QuantumVaultFooterActions
            primaryLabel="Continue"
            onPrimary={flow.continueWithStoredSignature}
            primaryTestId="quantum-vault-continue-stored"
          />
        }
      />
    );
  }

  const showEmptyState = hasVault === false && !flow.hasRegisterSubmitted;

  return (
    <QuantumVaultStepCard
      step={1}
      subtitle={quantumVaultContent.stepSubtitles.vault}
      notices={notes}
      footer={
        showEmptyState ? (
          <QuantumVaultFooterActions
            primaryLabel="Create vault and deposit"
            isPrimaryDisabled={!availability.deposit}
            onPrimary={() => flow.chooseAction('create')}
            primaryTestId="quantum-vault-create"
          />
        ) : undefined
      }
    >
      {showEmptyState && (
        <Stack gap="space.02" data-testid="quantum-vault-empty-state">
          <styled.h3 textStyle="label.01">This account has no vault yet</styled.h3>
          <styled.p maxWidth="60ch" textStyle="body.02" color="ink.text-secondary">
            Your first deposit creates it. Leather derives a post-quantum vault key from your Secret
            Key and stores it on chain, then the deposit moves STX in. The same account always gets
            the same vault key.
          </styled.p>
        </Stack>
      )}
      {vaultState && (
        <Stack gap="space.03" data-testid="quantum-vault-your-vault">
          <styled.h3 textStyle="label.01">Your vault</styled.h3>
          <CopyAddress
            addr={vaultState.key}
            row={{
              label: 'Vault key',
              copyLabel: 'Copy vault key',
              valueTestId: 'quantum-vault-key',
            }}
          />
          <Stack gap="space.01">
            <styled.span textStyle="label.02" color="ink.text-secondary">
              Vault signatures left
            </styled.span>
            <styled.span textStyle="label.02" data-testid="quantum-vault-signatures-left">
              {`${vaultLeavesPerKey - vaultState.leaf} of ${vaultLeavesPerKey}`}
            </styled.span>
          </Stack>
        </Stack>
      )}
      <Box
        display="grid"
        gridTemplateColumns={['minmax(0, 1fr)', 'minmax(0, 1fr)', 'repeat(3, minmax(0, 1fr))']}
        gap="space.04"
      >
        <ChoiceCard
          icon={ArrowDownIcon}
          title="Deposit"
          requestCount={countRequests(depositAction)}
          line={
            hasVaultOrRegister
              ? 'Move available STX from your account into your vault.'
              : 'Create your vault and move available STX into it.'
          }
          disabled={!availability.deposit}
          testId="quantum-vault-choice-deposit"
          onClick={() => flow.chooseAction(depositAction)}
        />
        <ChoiceCard
          icon={ArrowUpIcon}
          title="Withdraw"
          requestCount={countRequests('withdraw')}
          line="Send vaulted STX to an address you choose."
          disabled={!availability.withdraw}
          testId="quantum-vault-choice-withdraw"
          onClick={() => flow.chooseAction('withdraw')}
        />
        {hasVault && (
          <ChoiceCard
            icon={ArrowRotateClockwiseIcon}
            title="Replace vault key"
            requestCount={countRequests('rotate')}
            line="Replace your vault key with the next one. Your vaulted STX stays in the vault."
            disabled={!availability.rotate}
            testId="quantum-vault-choice-rotate"
            onClick={() => flow.chooseAction('rotate')}
          />
        )}
      </Box>
    </QuantumVaultStepCard>
  );
}
