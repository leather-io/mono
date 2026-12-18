import { type StacksNetworkName } from '@stacks/network';

import { ChainId, HIRO_API_BASE_URL_TESTNET } from '@leather.io/models';

const contractAddress = 'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80';
const contractName = 'pqstx';

interface QuantumVaultNetworkConfig {
  walletRpcNetwork: string;
  stacksNetworkName: StacksNetworkName;
  apiUrl: string;
  apiHost: string;
  chainId: number;
  contractAddress: string;
  contractName: string;
  contractId: `${string}.${string}`;
  tokenName: string;
}

export const quantumVaultNetworkConfig: QuantumVaultNetworkConfig = {
  walletRpcNetwork: 'testnet',
  stacksNetworkName: 'testnet',
  apiUrl: HIRO_API_BASE_URL_TESTNET,
  apiHost: new URL(HIRO_API_BASE_URL_TESTNET).host,
  chainId: ChainId.Testnet,
  contractAddress,
  contractName,
  contractId: `${contractAddress}.${contractName}`,
  tokenName: 'pqstx',
};
