import { type ReactNode } from 'react';

import { Box, Grid, Stack, styled } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import { type VaultStep } from './quantum-vault-step-rail';

interface QuantumVaultStepCardProps {
  step: VaultStep;
  subtitle: string;
  notices?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}

export function QuantumVaultStepCard({
  step,
  subtitle,
  notices,
  children,
  footer,
}: QuantumVaultStepCardProps) {
  return (
    <Box
      id="quantum-vault-step-panel"
      role="tabpanel"
      aria-labelledby={`quantum-vault-tab-${step}`}
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="md"
      borderTopLeftRadius={step === 1 ? '0' : 'md'}
      bg="ink.background-primary"
      minWidth={0}
      overflow="hidden"
    >
      {notices}
      <Stack p="space.05" gap="space.05">
        <styled.p textStyle="body.02" color="ink.text-secondary">
          {subtitle}
        </styled.p>
        {children}
      </Stack>
      {footer && (
        <Box borderTop="default" p="space.05">
          {footer}
        </Box>
      )}
    </Box>
  );
}

interface QuantumVaultFooterActionsProps {
  backLabel?: string;
  onBack?(): void;
  primaryLabel: string;
  onPrimary(): void;
  isPrimaryDisabled?: boolean;
  isBusy?: boolean;
  primaryTestId?: string;
}

export function QuantumVaultFooterActions({
  backLabel = 'Back',
  onBack,
  primaryLabel,
  onPrimary,
  isPrimaryDisabled,
  isBusy,
  primaryTestId,
}: QuantumVaultFooterActionsProps) {
  return (
    <Grid
      gridTemplateColumns={onBack ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)'}
      gap="space.04"
      minWidth={0}
    >
      {onBack && (
        <Button variant="outline" fullWidth minWidth={0} disabled={isBusy} onClick={onBack}>
          {backLabel}
        </Button>
      )}
      <Button
        fullWidth
        minWidth={0}
        disabled={isPrimaryDisabled}
        aria-busy={isBusy}
        onClick={onPrimary}
        data-testid={primaryTestId}
      >
        {primaryLabel}
      </Button>
    </Grid>
  );
}
