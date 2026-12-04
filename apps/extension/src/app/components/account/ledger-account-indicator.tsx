import { type ReactElement } from 'react';

import { LedgerIcon } from '@leather.io/ui';

import { type WalletType } from '@app/store/common/wallet-type.selectors';

import { AccountTypeBadge } from './account-type-badge';

const ledgerAccountIndicatorLabel = 'Ledger hardware wallet account';

export function getLedgerAccountIndicator(
  walletType: WalletType | undefined,
  dataTestId: string
): ReactElement | undefined {
  if (walletType !== 'ledger') return undefined;

  return (
    <AccountTypeBadge label={ledgerAccountIndicatorLabel} dataTestId={dataTestId}>
      <LedgerIcon
        variant="small"
        color="ink.background-primary"
        style={{ transform: 'translateX(0.5px)' }}
      />
    </AccountTypeBadge>
  );
}
