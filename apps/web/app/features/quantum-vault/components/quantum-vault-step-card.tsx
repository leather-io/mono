import { type ReactNode } from 'react';

import { Box, Grid, Stack, styled } from 'leather-styles/jsx';

import { Button, Tabs } from '@leather.io/ui';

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
    <Tabs.Content value={String(step)} asChild>
      <Box minWidth={0} overflow="hidden" borderBottomRadius="md">
        {notices}
        <Stack p="space.05" gap="space.05">
          <styled.p maxWidth="60ch" textStyle="body.02" color="ink.text-secondary">
            {subtitle}
          </styled.p>
          {children}
        </Stack>
        {footer && (
          <Box px="space.05" pb="space.05">
            {footer}
          </Box>
        )}
      </Box>
    </Tabs.Content>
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
