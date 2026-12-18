import { type ComponentType } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';

import {
  ArrowDownIcon,
  ArrowRotateClockwiseIcon,
  ArrowUpIcon,
  BasicTooltip,
  Callout,
  CheckmarkIcon,
  CopyIcon,
  IconButton,
  Pressable,
  useClipboard,
} from '@leather.io/ui';

import { type QuantumVaultFlow } from '../hooks/use-quantum-vault-flow';
import { quantumVaultContent } from '../quantum-vault-content';
import {
  type VaultAction,
  formatRequestCount,
  lastVaultLeaf,
  vaultLeavesPerKey,
} from '../utils/quantum-vault-plan';
import { QuantumVaultFooterActions, QuantumVaultStepCard } from './quantum-vault-step-card';

interface ChoiceCardProps {
  icon: ComponentType;
  title: string;
  requestCount: number;
  line: string;
  disabled: boolean;
  isSecondary?: boolean;
  testId: string;
  onClick(): void;
}

function ChoiceCard({
  icon: Icon,
  title,
  requestCount,
  line,
  disabled,
  isSecondary,
  testId,
  onClick,
}: ChoiceCardProps) {
  const textColor = disabled ? 'ink.text-non-interactive' : 'ink.text-primary';
  const supportColor = disabled ? 'ink.text-non-interactive' : 'ink.text-secondary';
  return (
    <Pressable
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
      bg={isSecondary ? 'ink.background-secondary' : 'ink.background-primary'}
    >
      <styled.span color={supportColor} display="inline-flex">
        <Icon />
      </styled.span>
      <styled.span textStyle="label.01" color={textColor}>
        {title}
      </styled.span>
      <styled.span textStyle="caption.01" color={supportColor}>
        {`${formatRequestCount(requestCount)} in Leather`}
      </styled.span>
      <styled.span textStyle="caption.01" color={supportColor}>
        {line}
      </styled.span>
    </Pressable>
  );
}

function VaultKeyRow({ vaultKey }: { vaultKey: string }) {
  const { onCopy, hasCopied } = useClipboard(vaultKey);
  return (
    <Stack gap="space.01" minWidth={0}>
      <styled.span textStyle="label.02" color="ink.text-secondary">
        Vault key
      </styled.span>
      <Flex alignItems="flex-start" gap="space.02" minWidth={0}>
        <styled.span
          textStyle="code"
          color="ink.text-primary"
          wordBreak="break-all"
          flex={1}
          minWidth={0}
          data-testid="quantum-vault-key"
        >
          {vaultKey}
        </styled.span>
        <BasicTooltip label={hasCopied ? 'Copied!' : 'Copy vault key'} side="bottom" asChild>
          <IconButton
            icon={hasCopied ? <CheckmarkIcon variant="small" /> : <CopyIcon variant="small" />}
            aria-label="Copy vault key"
            onClick={() => void onCopy()}
          />
        </BasicTooltip>
      </Flex>
    </Stack>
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
        <Callout variant="error">
          {`The vault could not be read from ${quantumVaultNetworkConfig.apiHost}. Deposit and Withdraw stay off until it can. Use Refresh to read again.`}
        </Callout>
      )}
      {flow.reads.pendingVaultCall.isError && !unsentSignature && (
        <Callout variant="error" data-testid="quantum-vault-pending-read-failed-note">
          {quantumVaultContent.pendingReadFailedNote}
        </Callout>
      )}
      {flow.isVaultCallPending && !unsentSignature && (
        <Callout variant="info" data-testid="quantum-vault-pending-note">
          {quantumVaultContent.pendingNote}
        </Callout>
      )}
      {vaultState && vaultState.leaf >= lastVaultLeaf && (
        <Callout variant="warning" data-testid="quantum-vault-leaf-note">
          {quantumVaultContent.leafNote}
        </Callout>
      )}
    </>
  );

  if (unsentSignature) {
    return (
      <QuantumVaultStepCard
        step={1}
        subtitle={quantumVaultContent.stepSubtitles.vault}
        notices={
          <Callout variant="warning" data-testid="quantum-vault-unsent-note">
            {quantumVaultContent.unsentSignatureNote}
          </Callout>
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
          <styled.p textStyle="body.02" color="ink.text-secondary">
            Your first deposit creates it. Leather derives a post-quantum vault key from your Secret
            Key and stores it on chain, then the deposit moves STX in. The same account always gets
            the same vault key.
          </styled.p>
        </Stack>
      )}
      {vaultState && (
        <Stack gap="space.03" data-testid="quantum-vault-your-vault">
          <styled.h3 textStyle="label.01">Your vault</styled.h3>
          <VaultKeyRow vaultKey={vaultState.key} />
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
            isSecondary
            testId="quantum-vault-choice-rotate"
            onClick={() => flow.chooseAction('rotate')}
          />
        )}
      </Box>
    </QuantumVaultStepCard>
  );
}
