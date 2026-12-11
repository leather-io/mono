import { useQuery } from '@tanstack/react-query';
import { HomePageSelectors } from '@tests/selectors/home.selectors';

import { createBitcoinDescriptorTransactionsQueryConfig } from '@leather.io/queries';

import { useUserSettings } from '@app/hooks/use-user-settings';
import { useCurrentUtxos } from '@app/query/bitcoin/utxos/utxos.hooks';
import { useCurrentAccountAddresses } from '@app/services/accounts/use-account-addresses';
import { useActiveWalletType } from '@app/store/common/wallet-type.selectors';
import { useCurrentNetwork } from '@app/store/networks/networks.selectors';

import { DismissibleCallout } from './dismissible-callout';
import {
  findLedgerTaprootExposure,
  makeLedgerTaprootExposureMessageId,
} from './ledger-taproot-exposure.utils';

function useLedgerTaprootExposure() {
  const walletType = useActiveWalletType();
  const account = useCurrentAccountAddresses();
  const bitcoinNetworkMode = useCurrentNetwork().chain.bitcoin.mode;
  const settings = useUserSettings();
  const { utxos } = useCurrentUtxos();

  const taprootDescriptor =
    account.bitcoin?.type === 'hd' ? account.bitcoin.taprootDescriptor : undefined;

  const { data: taprootTransactions = [] } = useQuery({
    ...createBitcoinDescriptorTransactionsQueryConfig(taprootDescriptor, settings),
    enabled: walletType === 'ledger' && bitcoinNetworkMode === 'mainnet',
  });

  return findLedgerTaprootExposure({
    walletType,
    bitcoinNetworkMode,
    taprootDescriptor,
    taprootTransactions,
    utxos,
  });
}

export function LedgerTaprootExposureCallout() {
  const exposure = useLedgerTaprootExposure();

  if (!exposure) return null;

  return (
    <DismissibleCallout
      messageId={makeLedgerTaprootExposureMessageId(exposure)}
      variant="warning"
      title="Update your Ledger Bitcoin app"
      data-testid={HomePageSelectors.LedgerTaprootExposureCallout}
    >
      This account's Taproot address has sent {exposure.sendCount} transactions. Ledger Bitcoin app
      versions before 2.6.0 may sign Taproot transactions with weaker randomness. Update the app to
      2.6.0 or later, then move funds off this Taproot address, to your native SegWit address or an
      unused Taproot address.
    </DismissibleCallout>
  );
}
