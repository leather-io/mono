import { Box, Grid, Stack, styled } from 'leather-styles/jsx';
import { link } from 'leather-styles/recipes';
import { Balance } from '~/components/balance/balance';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { formatCryptoGlanceable } from '~/utils/currency-formatter';

import { Pressable, SkeletonLoader } from '@leather.io/ui';
import { createMoney } from '@leather.io/utils';

import { quantumVaultContent } from '../quantum-vault-content';
import { formatStxAmount } from '../utils/quantum-vault-amount';

interface BalanceFigureProps {
  label: string;
  caption: string;
  microStx: bigint | null | undefined;
  isLoading: boolean;
  isError: boolean;
  testId: string;
}

function BalanceFigure({
  label,
  caption,
  microStx,
  isLoading,
  isError,
  testId,
}: BalanceFigureProps) {
  function renderFigure() {
    if (isError) {
      return (
        <styled.span textStyle="heading.04" color="ink.text-secondary">
          {quantumVaultContent.unavailable}
        </styled.span>
      );
    }
    return (
      <SkeletonLoader isLoading={isLoading || microStx === undefined} height="28px" width="140px">
        {microStx !== null && microStx !== undefined && (
          <Balance
            balance={createMoney(microStx, 'STX')}
            formatCurrency={formatCryptoGlanceable}
            textStyle="heading.04"
          />
        )}
      </SkeletonLoader>
    );
  }

  return (
    <Stack gap="space.01" minWidth={0} data-testid={testId}>
      <styled.span textStyle="label.02" color="ink.text-secondary">
        {label}
      </styled.span>
      {renderFigure()}
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        {caption}
      </styled.span>
    </Stack>
  );
}

interface QuantumVaultBalancesProps {
  availableMicroStx: bigint | undefined;
  lockedMicroStx: bigint | null | undefined;
  isStxBalanceLoading: boolean;
  isStxBalanceError: boolean;
  vaultedMicroStx: bigint | undefined;
  isVaultedLoading: boolean;
  isVaultedError: boolean;
  readAt: number | null;
  onRefresh(): void;
}

export function QuantumVaultBalances({
  availableMicroStx,
  lockedMicroStx,
  isStxBalanceLoading,
  isStxBalanceError,
  vaultedMicroStx,
  isVaultedLoading,
  isVaultedError,
  readAt,
  onRefresh,
}: QuantumVaultBalancesProps) {
  const availableCaption = lockedMicroStx
    ? `In your account (${formatStxAmount(lockedMicroStx)} STX locked)`
    : 'In your account';

  return (
    <Box
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="md"
      p="space.05"
      data-testid="quantum-vault-balances"
    >
      <Grid gridTemplateColumns={['minmax(0, 1fr)', 'repeat(2, minmax(0, 1fr))']} gap="space.05">
        <BalanceFigure
          label="Available STX"
          caption={availableCaption}
          microStx={availableMicroStx}
          isLoading={isStxBalanceLoading}
          isError={isStxBalanceError}
          testId="quantum-vault-available-balance"
        />
        <BalanceFigure
          label="Vaulted STX"
          caption="In your post-quantum vault"
          microStx={vaultedMicroStx}
          isLoading={isVaultedLoading}
          isError={isVaultedError}
          testId="quantum-vault-vaulted-balance"
        />
      </Grid>
      <styled.p textStyle="caption.01" color="ink.text-subdued" mt="space.04">
        {readAt
          ? `Read ${new Date(readAt).toLocaleTimeString()} from ${quantumVaultNetworkConfig.apiHost}`
          : `Reads from ${quantumVaultNetworkConfig.apiHost}`}{' '}
        <Pressable
          display="inline"
          width="auto"
          bg="transparent"
          color="ink.text-primary"
          className={link({ variant: 'underlined' })}
          onClick={onRefresh}
        >
          Refresh
        </Pressable>
      </styled.p>
    </Box>
  );
}
