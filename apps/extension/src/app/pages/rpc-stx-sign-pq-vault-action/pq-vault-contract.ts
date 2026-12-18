import { ChainId, WalletDefaultNetworkConfigurationIds } from '@leather.io/models';

export interface PqVaultContract {
  principal: string;
  chainId: number;
}

const pqVaultContractsByNetworkId: Partial<Record<string, PqVaultContract>> = {
  [WalletDefaultNetworkConfigurationIds.primaryTestnet]: {
    principal: 'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80.pqstx',
    chainId: ChainId.Testnet,
  },
};

export function getPqVaultContract(networkId: string, chainId: number) {
  const contract = pqVaultContractsByNetworkId[networkId];
  if (!contract || contract.chainId !== chainId) return null;
  return contract;
}
