import { type QueryFunctionContext } from '@tanstack/react-query';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { type StacksApiClient } from '~/utils/stacks-api-client';

import {
  type VaultTxKind,
  type VaultTxOutcome,
  getVaultTxOutcome,
  getVaultTxRefetchInterval,
  readVaultTxSnapshot,
} from '../transactions/quantum-vault-tx-status';
import {
  type VaultState,
  parseGetBalanceResult,
  parseGetVaultResult,
  principalArgHex,
} from './quantum-vault-clarity';

const { apiUrl, contractAddress, contractName, contractId } = quantumVaultNetworkConfig;

export const quantumVaultQueryKeyPrefix = 'quantum-vault';

const readQueryOptions = {
  staleTime: 60 * 1000,
  refetchOnWindowFocus: false,
  retry: 1,
} as const;

type QueryContext = Pick<QueryFunctionContext, 'signal'>;

interface OwnerQueryArgs {
  owner: string | null;
  client: StacksApiClient;
}

export function createVaultStxBalanceQueryOptions({ owner, client }: OwnerQueryArgs) {
  return {
    queryKey: [quantumVaultQueryKeyPrefix, 'stx-balance', apiUrl, owner],
    enabled: !!owner,
    async queryFn({ signal }: QueryContext) {
      if (!owner) throw new Error('No owner');
      const balance = await client.getPrincipalStxBalance(owner, signal);
      return {
        availableMicroStx: BigInt(balance.available),
        lockedMicroStx: balance.locked ? BigInt(balance.locked.amount) : null,
      };
    },
    ...readQueryOptions,
  };
}

function getVaultReadArgs(functionName: string, owner: string, signal: AbortSignal) {
  return {
    contractAddress,
    contractName,
    functionName,
    readOnlyFunctionArgs: { sender: owner, arguments: [principalArgHex(owner)] },
    signal,
  };
}

function readVaultReadResult(
  response: { okay: boolean; result?: string; cause?: string },
  functionName: string
) {
  if (!response.okay || !response.result) {
    throw new Error(response.cause ?? `${functionName} failed`);
  }
  return response.result;
}

export function createVaultStateQueryOptions({ owner, client }: OwnerQueryArgs) {
  return {
    queryKey: [quantumVaultQueryKeyPrefix, 'vault', apiUrl, contractId, owner],
    enabled: !!owner,
    async queryFn({ signal }: QueryContext): Promise<VaultState | null> {
      if (!owner) throw new Error('No owner');
      const response = await client.callReadOnlyFunction(
        getVaultReadArgs('get-vault', owner, signal)
      );
      return parseGetVaultResult(readVaultReadResult(response, 'get-vault'));
    },
    ...readQueryOptions,
  };
}

export function createVaultedBalanceQueryOptions({ owner, client }: OwnerQueryArgs) {
  return {
    queryKey: [quantumVaultQueryKeyPrefix, 'vaulted-balance', apiUrl, contractId, owner],
    enabled: !!owner,
    async queryFn({ signal }: QueryContext): Promise<bigint> {
      if (!owner) throw new Error('No owner');
      const response = await client.callReadOnlyFunction(
        getVaultReadArgs('get-balance', owner, signal)
      );
      return parseGetBalanceResult(readVaultReadResult(response, 'get-balance'));
    },
    ...readQueryOptions,
  };
}

interface MempoolTransaction {
  status: string;
  sender_address: string;
  contract_call?: { contract_id: string };
}

export function hasPendingVaultCall(
  transactions: MempoolTransaction[],
  owner: string,
  vaultContractId: string
): boolean {
  return transactions.some(
    tx =>
      tx.status === 'pending' &&
      tx.sender_address === owner &&
      tx.contract_call?.contract_id === vaultContractId
  );
}

export function createPendingVaultCallQueryOptions({ owner, client }: OwnerQueryArgs) {
  return {
    queryKey: [quantumVaultQueryKeyPrefix, 'pending-vault-call', apiUrl, contractId, owner],
    enabled: !!owner,
    async queryFn({ signal }: QueryContext): Promise<boolean> {
      if (!owner) throw new Error('No owner');
      const mempool = await client.getPrincipalMempoolTransactions(owner, signal);
      return hasPendingVaultCall(mempool.results, owner, contractId);
    },
    ...readQueryOptions,
  };
}

interface VaultTxQueryArgs {
  txId: string | null;
  kind: VaultTxKind;
  client: Pick<StacksApiClient, 'getTransactionById'>;
}

export function createVaultTxQueryOptions({ txId, kind, client }: VaultTxQueryArgs) {
  return {
    queryKey: [quantumVaultQueryKeyPrefix, 'transaction', apiUrl, txId, kind],
    enabled: !!txId,
    gcTime: 0,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    refetchInterval(query: { state: { data: VaultTxOutcome | null | undefined } }) {
      return getVaultTxRefetchInterval(query.state.data);
    },
    async queryFn({ signal }: QueryContext): Promise<VaultTxOutcome | null> {
      if (!txId) return null;
      try {
        const snapshot = readVaultTxSnapshot(await client.getTransactionById(txId, signal));
        return snapshot ? getVaultTxOutcome(kind, snapshot) : null;
      } catch {
        return null;
      }
    },
  };
}
