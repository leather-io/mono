import { type ReactNode } from 'react';

import { SettingsSelectors } from '@tests/selectors/settings.selectors';
import { css } from 'leather-styles/css';
import { Box, Grid } from 'leather-styles/jsx';
import { type SpacingToken } from 'leather-styles/tokens';

import type { AccountId } from '@leather.io/models';
import { ItemLayout, Pressable, Spinner } from '@leather.io/ui';

import { useWindowMinWidth } from '@app/common/hooks/use-media-query';

const overlayRowHover = css({
  '&:hover > button:not(:hover)::before': { bg: 'ink.component-background-hover' },
});

interface AccountListItemLayoutProps extends AccountId {
  accountAddresses: ReactNode;
  accountName: ReactNode;
  avatar: ReactNode;
  balanceLabel: ReactNode;
  nonInteractive?: boolean;
  isLoading: boolean;
  isSelected: boolean;
  onSelectAccount(accountId: AccountId): void;
  showChevron?: boolean;
  dataTestId?: string;
  selectionOverlay?: { label: string; contentInset: SpacingToken };
}
export function AccountListItemLayout(props: AccountListItemLayoutProps) {
  const {
    accountAddresses,
    accountName,
    avatar,
    balanceLabel,
    nonInteractive,
    fingerprint,
    accountIndex,
    isLoading,
    isSelected,
    onSelectAccount,
    showChevron,
    dataTestId,
    selectionOverlay,
  } = props;

  const isGreaterThanTinyWidth = useWindowMinWidth(320);

  const itemContent = (
    <ItemLayout
      isSelected={isSelected}
      img={isGreaterThanTinyWidth ? avatar : null}
      titleLeft={accountName}
      titleRight={
        isLoading ? (
          <Spinner color="ink.text-subdued" position="absolute" right={0} top="calc(50% - 8px)" />
        ) : (
          balanceLabel
        )
      }
      captionLeft={accountAddresses}
      showChevron={showChevron}
      chevronDirection="right"
    />
  );

  const testId =
    dataTestId ?? SettingsSelectors.SwitchAccountItemIndex.replace('[index]', `${accountIndex}`);
  const onClick = nonInteractive ? undefined : () => onSelectAccount({ fingerprint, accountIndex });

  if (selectionOverlay) {
    return (
      <Grid
        data-testid={testId}
        aria-disabled={nonInteractive || undefined}
        aria-current={isSelected || undefined}
        minWidth={0}
        className={onClick ? overlayRowHover : undefined}
      >
        <Pressable
          type="button"
          gridArea="1 / 1"
          aria-label={selectionOverlay.label}
          aria-disabled={nonInteractive || undefined}
          aria-current={isSelected || undefined}
          tabIndex={nonInteractive ? -1 : undefined}
          onClick={onClick}
        />
        <Box
          gridArea="1 / 1"
          position="relative"
          minWidth={0}
          pl={selectionOverlay.contentInset}
          pointerEvents="none"
        >
          {itemContent}
        </Box>
      </Grid>
    );
  }

  return (
    <Pressable
      data-testid={testId}
      key={`account-${accountIndex}`}
      aria-disabled={nonInteractive || undefined}
      aria-current={isSelected || undefined}
      onClick={onClick}
    >
      {itemContent}
    </Pressable>
  );
}
