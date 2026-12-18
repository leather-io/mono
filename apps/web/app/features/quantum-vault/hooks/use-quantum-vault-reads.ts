import { useMemo } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { type StacksApiClient, createStacksApiClient } from '~/utils/stacks-api-client';

import {
  createPendingVaultCallQueryOptions,
  createVaultStateQueryOptions,
  createVaultStxBalanceQueryOptions,
  createVaultedBalanceQueryOptions,
  quantumVaultQueryKeyPrefix,
} from '../queries/quantum-vault-query-options';

export function useQuantumVaultClient(): StacksApiClient {
  return useMemo(() => createStacksApiClient(quantumVaultNetworkConfig.apiUrl), []);
}

const quantumVaultReadKeys = ['stx-balance', 'vault', 'vaulted-balance', 'pending-vault-call'];

export function useQuantumVaultReads(owner: string) {
  const client = useQuantumVaultClient();
  const queryClient = useQueryClient();
  const stxBalance = useQuery(createVaultStxBalanceQueryOptions({ owner, client }));
  const vault = useQuery(createVaultStateQueryOptions({ owner, client }));
  const vaultedBalance = useQuery(createVaultedBalanceQueryOptions({ owner, client }));
  const pendingVaultCall = useQuery(createPendingVaultCallQueryOptions({ owner, client }));

  const readAt = Math.max(
    stxBalance.dataUpdatedAt,
    vault.dataUpdatedAt,
    vaultedBalance.dataUpdatedAt,
    pendingVaultCall.dataUpdatedAt
  );

  async function refresh() {
    await queryClient.invalidateQueries({
      refetchType: 'all',
      predicate: query =>
        query.queryKey[0] === quantumVaultQueryKeyPrefix &&
        quantumVaultReadKeys.includes(String(query.queryKey[1])),
    });
  }

  return {
    stxBalance,
    vault,
    vaultedBalance,
    pendingVaultCall,
    readAt: readAt > 0 ? readAt : null,
    refresh,
  };
}
