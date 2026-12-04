import { useState } from 'react';

import { useAtom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import { multisigLeather } from '~/features/multisig/extension/multisig-leather-client';
import { resolveWalletRpcNetwork } from '~/features/multisig/network/resolve-wallet-rpc-network';
import { getMultisigDescriptor } from '~/features/multisig/transactions/btc-multisig-descriptor';
import { getOrderedSigningPubkeys } from '~/features/multisig/transactions/derive-multisig-address';
import { useToast } from '~/features/toasts/use-toast';
import {
  accountIcons,
  defaultAccountIcon,
  vaultThemeFromName,
} from '~/pages/multisig/multisig-tokens';
import { isLeatherInstalled } from '~/utils/utils';

import type { Vault, VaultAccount } from '@leather.io/models';

const addedAccountsStorageKey = 'leather:multisig:added-accounts';

type AddedAccountsRecord = Record<string, boolean>;

const addedAccountsAtom = atomWithStorage<AddedAccountsRecord>(
  addedAccountsStorageKey,
  {},
  undefined,
  { getOnInit: true }
);

function addedAccountKey(account: VaultAccount) {
  return `${account.network}:${account.id}`;
}

export function useAddAccountToWallet(vault?: Vault, account?: VaultAccount) {
  const [addedAccounts, setAddedAccounts] = useAtom(addedAccountsAtom);
  const [isAddingToWallet, setIsAddingToWallet] = useState(false);
  const { success, error } = useToast();

  const isAddedToWallet = account ? addedAccounts[addedAccountKey(account)] === true : false;

  async function addAccountToWallet() {
    if (!vault || !account) return;
    if (!isLeatherInstalled()) {
      error('Leather wallet not detected. Install the Leather extension to add this account.');
      return;
    }

    const network = resolveWalletRpcNetwork(vault.network);
    const artwork = {
      icon: account.icon && accountIcons.includes(account.icon) ? account.icon : defaultAccountIcon,
      theme: vaultThemeFromName(vault.theme).name,
    };

    setIsAddingToWallet(true);
    try {
      if (account.network.startsWith('btc')) {
        await multisigLeather.btcAddAccount({
          descriptor: getMultisigDescriptor(account),
          name: account.name,
          network,
          ...artwork,
        });
      } else {
        await multisigLeather.stxAddAccount({
          publicKeys: getOrderedSigningPubkeys(account),
          threshold: account.threshold,
          name: account.name,
          network,
          ...artwork,
        });
      }
      setAddedAccounts(previous => ({ ...previous, [addedAccountKey(account)]: true }));
      success(`Added "${account.name}" to your wallet`);
    } catch (err) {
      error(err instanceof Error ? err.message : 'Failed to add account to wallet');
    } finally {
      setIsAddingToWallet(false);
    }
  }

  return { addAccountToWallet, isAddingToWallet, isAddedToWallet };
}
