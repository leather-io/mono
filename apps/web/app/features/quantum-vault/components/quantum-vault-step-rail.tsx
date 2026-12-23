import { Flex, styled } from 'leather-styles/jsx';

import { CheckmarkIcon, InlineIcon, Pressable } from '@leather.io/ui';

export type VaultStep = 1 | 2 | 3 | 4;

interface VaultStepDefinition {
  step: VaultStep;
  name: string;
  shortName: string;
}

const vaultSteps: VaultStepDefinition[] = [
  { step: 1, name: 'Vault', shortName: 'Vault' },
  { step: 2, name: 'Amount', shortName: 'Amount' },
  { step: 3, name: 'Review and sign', shortName: 'Sign' },
  { step: 4, name: 'Manage', shortName: 'Manage' },
];

interface QuantumVaultStepRailProps {
  currentStep: VaultStep;
  reachedSteps: VaultStep[];
  isLocked: boolean;
  onSelectStep(step: VaultStep): void;
}

function getTabColor(isCurrent: boolean, isReached: boolean) {
  if (isCurrent) return 'ink.text-primary';
  if (isReached) return 'ink.text-secondary';
  return 'ink.text-non-interactive';
}

export function QuantumVaultStepRail({
  currentStep,
  reachedSteps,
  isLocked,
  onSelectStep,
}: QuantumVaultStepRailProps) {
  return (
    <Flex role="tablist" aria-label="Vault steps" gap="0" alignItems="flex-end">
      {vaultSteps.map(({ step, name, shortName }) => {
        const isCurrent = step === currentStep;
        const isReached = reachedSteps.includes(step);
        const isDone = isReached && !isCurrent;
        const canSelect = isDone && !isLocked;
        return (
          <Pressable
            key={step}
            role="tab"
            id={`quantum-vault-tab-${step}`}
            aria-selected={isCurrent}
            aria-controls="quantum-vault-step-panel"
            disabled={!isCurrent && !canSelect}
            onClick={canSelect ? () => onSelectStep(step) : undefined}
            flex={isCurrent ? '1 1 auto' : '0 1 auto'}
            width="auto"
            minWidth={0}
            px={['space.02', 'space.03']}
            py="space.02"
            gap="space.01"
            alignItems="center"
            borderWidth={1}
            borderColor={isCurrent ? 'ink.border-default' : 'transparent'}
            borderBottomColor={isCurrent ? 'ink.background-primary' : 'transparent'}
            borderTopRadius="md"
            borderBottomRadius="0"
            mb="-1px"
            position="relative"
            zIndex={isCurrent ? 1 : 0}
            color={getTabColor(isCurrent, isReached)}
          >
            <styled.span textStyle="label.02" color="inherit" whiteSpace="nowrap">
              {isDone && <InlineIcon icon={CheckmarkIcon} placement="start" />}
              {step}
            </styled.span>
            <styled.span
              textStyle="label.02"
              color="inherit"
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              <styled.span display={isCurrent ? ['none', 'inline'] : 'inline'}>
                {isCurrent ? name : shortName}
              </styled.span>
              {isCurrent && <styled.span display={['inline', 'none']}>{shortName}</styled.span>}
            </styled.span>
          </Pressable>
        );
      })}
    </Flex>
  );
}
