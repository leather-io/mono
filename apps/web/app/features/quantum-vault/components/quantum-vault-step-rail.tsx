import { css } from 'leather-styles/css';
import { Flex, Stack, styled } from 'leather-styles/jsx';

import { CheckmarkIcon, InlineIcon, Tabs } from '@leather.io/ui';

export type VaultStep = 1 | 2 | 3 | 4;
export type VaultStepAppearance = 'underline' | 'numbered' | 'track';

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

export function getVaultStep(value: string) {
  return vaultSteps.find(({ step }) => String(step) === value)?.step;
}

const railStyles = css({
  '& [role="tab"]': {
    minWidth: 0,
    gap: 'space.01',
    py: 'space.04',
    textStyle: 'label.02',
    color: 'ink.text-secondary',
    _disabled: { color: 'ink.text-non-interactive', cursor: 'not-allowed', bg: 'transparent' },
    '&[data-state="active"]': {
      color: 'ink.text-primary',
      _before: { bg: 'ink.action-primary-default' },
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'blue.text-primary',
      outlineOffset: '-2px',
    },
  },
  '&[data-appearance="numbered"] [role="tab"]': {
    gap: 'space.02',
  },
  '&[data-appearance="track"] [role="tab"]': {
    borderTopWidth: '2px',
    borderTopColor: 'ink.border-default',
    '&[data-reached="true"]': { borderTopColor: 'ink.text-secondary' },
    '&[data-state="active"]': { borderTopColor: 'ink.action-primary-default' },
    _before: { display: 'none' },
  },
  '&[data-appearance="track"] [role="tablist"]': {
    borderBottomWidth: 1,
    borderColor: 'ink.border-default',
    _before: { display: 'none' },
  },
});

interface QuantumVaultStepRailProps {
  currentStep: VaultStep;
  reachedSteps: VaultStep[];
  isLocked: boolean;
  appearance: VaultStepAppearance;
}

export function QuantumVaultStepRail({
  currentStep,
  reachedSteps,
  isLocked,
  appearance,
}: QuantumVaultStepRailProps) {
  const activeStep = vaultSteps.find(({ step }) => step === currentStep);

  return (
    <Stack gap="space.02" className={railStyles} data-appearance={appearance}>
      {appearance === 'track' && (
        <Flex
          justifyContent="space-between"
          alignItems="baseline"
          gap="space.02"
          px="space.04"
          pt="space.03"
        >
          <styled.span textStyle="label.01">{activeStep?.name}</styled.span>
          <styled.span textStyle="caption.01" color="ink.text-secondary">
            Step {currentStep} of {vaultSteps.length}
          </styled.span>
        </Flex>
      )}
      <Tabs.List aria-label="Vault steps">
        {vaultSteps.map(({ step, name, shortName }) => {
          const isCurrent = step === currentStep;
          const isReached = reachedSteps.includes(step);
          const isDone = isReached && !isCurrent;
          return (
            <Tabs.Trigger
              key={step}
              value={String(step)}
              aria-label={name}
              disabled={!isCurrent && (!isReached || isLocked)}
              data-reached={isReached}
            >
              {appearance === 'numbered' && (
                <Flex
                  aria-hidden
                  alignItems="center"
                  justifyContent="center"
                  width="18px"
                  height="18px"
                  flexShrink={0}
                  textStyle="caption.02"
                  fontSize="11px"
                  lineHeight="1"
                  borderRadius="round"
                  bg={isCurrent ? 'ink.action-primary-default' : 'ink.component-background-default'}
                  color={isCurrent ? 'ink.background-primary' : 'inherit'}
                >
                  <styled.span css={{ textBox: 'trim-both cap alphabetic' }}>{step}</styled.span>
                </Flex>
              )}
              {appearance === 'underline' && isDone && (
                <InlineIcon aria-hidden icon={CheckmarkIcon} />
              )}
              <styled.span display={step === 3 ? ['none', 'none', 'inline'] : 'inline'}>
                {name}
              </styled.span>
              {step === 3 && (
                <styled.span display={['inline', 'inline', 'none']}>{shortName}</styled.span>
              )}
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>
    </Stack>
  );
}
