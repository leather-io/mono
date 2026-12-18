import { css } from 'leather-styles/css';
import { Box, Flex, Grid, type HTMLStyledProps, Stack, styled } from 'leather-styles/jsx';
import { Balance } from '~/components/balance/balance';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { formatCryptoGlanceable } from '~/utils/currency-formatter';

import { ArrowRotateClockwiseIcon, Button, SkeletonLoader } from '@leather.io/ui';
import { createMoney } from '@leather.io/utils';

import { quantumVaultContent } from '../quantum-vault-content';
import { formatStxAmount } from '../utils/quantum-vault-amount';

export type VaultBalanceAppearance = 'divided' | 'tiles' | 'ledger';

const balanceGrid = {
  divided: css({
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  }),
  tiles: css({
    gridTemplateColumns: ['minmax(0, 1fr)', 'repeat(2, minmax(0, 1fr))'],
  }),
  ledger: css({ gridTemplateColumns: 'minmax(0, 1fr)' }),
};

interface BalanceFigureProps {
  label: string;
  caption: string;
  microStx: bigint | null | undefined;
  isLoading: boolean;
  isError: boolean;
  isSecond?: boolean;
  appearance: VaultBalanceAppearance;
  testId: string;
}

function BalanceFigure({
  label,
  caption,
  microStx,
  isLoading,
  isError,
  isSecond,
  appearance,
  testId,
}: BalanceFigureProps) {
  const isLedger = appearance === 'ledger';
  const isTile = appearance === 'tiles';
  const hasDivider = isSecond && !isTile;
  const isDivided = appearance === 'divided';
  const figureStyle = isLedger ? 'heading.05' : 'heading.04';
  const textStyle: HTMLStyledProps<'span'>['textStyle'] = isDivided
    ? ['heading.05', 'heading.04']
    : figureStyle;

  function renderFigure() {
    if (isError) {
      return (
        <styled.span textStyle={textStyle} color="ink.text-secondary">
          {quantumVaultContent.unavailable}
        </styled.span>
      );
    }
    return (
      <SkeletonLoader
        isLoading={isLoading || microStx === undefined}
        height="28px"
        width="140px"
        maxWidth="100%"
        ml={isLedger ? 'auto' : undefined}
      >
        {microStx !== null && microStx !== undefined && (
          <Balance
            balance={createMoney(microStx, 'STX')}
            formatCurrency={formatCryptoGlanceable}
            textStyle={textStyle}
            display={isDivided ? 'block' : undefined}
            lineHeight={isDivided ? '1.1' : undefined}
            overflowWrap="anywhere"
          />
        )}
      </SkeletonLoader>
    );
  }

  return (
    <Grid
      gridTemplateColumns={isLedger ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)'}
      gridTemplateAreas={
        isLedger ? '"label figure" "caption figure"' : '"label" "figure" "caption"'
      }
      gridTemplateRows={isLedger ? 'auto auto' : 'auto auto 1fr'}
      alignContent="start"
      columnGap="space.03"
      minWidth={0}
      px={isTile ? 'space.05' : ['space.03', 'space.04']}
      py={isTile ? 'space.04' : 'space.03'}
      borderWidth={isTile ? 1 : undefined}
      borderStyle="solid"
      borderColor="ink.border-default"
      borderRadius={isTile ? 'md' : undefined}
      bg={isTile ? 'ink.background-secondary' : undefined}
      borderTopWidth={hasDivider && isLedger ? 1 : undefined}
      borderLeftWidth={hasDivider && isDivided ? 1 : undefined}
      data-testid={testId}
    >
      <styled.span
        gridArea="label"
        textStyle="label.02"
        color="ink.text-secondary"
        mb={isLedger ? undefined : 'space.04'}
      >
        {label}
      </styled.span>
      <Box gridArea="figure" alignSelf="center" textAlign={isLedger ? 'right' : undefined}>
        {renderFigure()}
      </Box>
      <styled.span
        gridArea="caption"
        textStyle="caption.01"
        color={isTile || isLedger ? 'ink.text-secondary' : 'ink.text-subdued'}
        lineHeight={isDivided ? '1.3' : undefined}
      >
        {caption}
      </styled.span>
    </Grid>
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
  appearance: VaultBalanceAppearance;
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
  appearance,
  onRefresh,
}: QuantumVaultBalancesProps) {
  const availableCaption = lockedMicroStx
    ? `In your account (${formatStxAmount(lockedMicroStx)} STX locked)`
    : 'In your account';
  const isTile = appearance === 'tiles';

  return (
    <Stack
      gap={isTile ? 'space.02' : '0'}
      borderWidth={isTile ? undefined : 1}
      borderStyle="solid"
      borderColor="ink.border-default"
      borderRadius="md"
      data-testid="quantum-vault-balances"
    >
      <Grid className={balanceGrid[appearance]} gap={isTile ? 'space.02' : '0'}>
        <BalanceFigure
          label="Available STX"
          caption={availableCaption}
          microStx={availableMicroStx}
          isLoading={isStxBalanceLoading}
          isError={isStxBalanceError}
          appearance={appearance}
          testId="quantum-vault-available-balance"
        />
        <BalanceFigure
          label="Vaulted STX"
          caption="In your post-quantum vault"
          microStx={vaultedMicroStx}
          isLoading={isVaultedLoading}
          isError={isVaultedError}
          appearance={appearance}
          isSecond
          testId="quantum-vault-vaulted-balance"
        />
      </Grid>
      <Flex
        alignItems="center"
        justifyContent="space-between"
        gap="space.02"
        borderTopWidth={isTile ? undefined : 1}
        borderStyle="solid"
        borderColor="ink.border-default"
        pl={isTile ? undefined : 'space.04'}
        pr={isTile ? undefined : 'space.02'}
        py="space.01"
      >
        <styled.p
          textStyle="caption.01"
          color="ink.text-subdued"
          minWidth={0}
          overflowWrap="anywhere"
        >
          {readAt
            ? `Read ${new Date(readAt).toLocaleTimeString()} from ${quantumVaultNetworkConfig.apiHost}`
            : `Reads from ${quantumVaultNetworkConfig.apiHost}`}
        </styled.p>
        <Button
          variant="ghost"
          size="sm"
          iconStart={ArrowRotateClockwiseIcon}
          textStyle="caption.01"
          color="ink.text-secondary"
          flexShrink={0}
          onClick={onRefresh}
        >
          Refresh
        </Button>
      </Flex>
    </Stack>
  );
}
