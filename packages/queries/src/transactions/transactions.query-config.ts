import { type QueryFunctionContext, type UseQueryOptions, skipToken } from '@tanstack/react-query';

import type { BitcoinTransaction, StacksTransaction } from '@leather.io/models';
import {
  type UserSettings,
  btcTxHorizonPageRequest,
  getBitcoinTransactionsService,
  getStacksTransactionsService,
} from '@leather.io/services';

import { createServiceQueryKey } from '../shared/query-key.factory';
import { activityQueryOptions } from '../shared/query-options';

export function createStacksTransactionByIdQueryKey(txid: string, settings: UserSettings) {
  return createServiceQueryKey(
    'stacks-transactions-service--get-transaction-by-id',
    [txid],
    settings
  );
}

export function createStacksTransactionByIdQueryConfig(txid: string, settings: UserSettings) {
  return {
    queryKey: createStacksTransactionByIdQueryKey(txid, settings),
    queryFn: ({ signal }: QueryFunctionContext) =>
      getStacksTransactionsService().getTransactionById(txid, signal),
  } satisfies UseQueryOptions<StacksTransaction | null>;
}

export function createBitcoinTransactionByTxIdQueryKey(txid: string, settings: UserSettings) {
  return createServiceQueryKey(
    'bitcoin-transactions-service--get-transaction-by-tx-id',
    [txid],
    settings
  );
}

export function createBitcoinTransactionByTxIdQueryConfig(txid: string, settings: UserSettings) {
  return {
    queryKey: createBitcoinTransactionByTxIdQueryKey(txid, settings),
    queryFn: ({ signal }: QueryFunctionContext) =>
      getBitcoinTransactionsService().getTransactionByTxId(txid, signal),
  } satisfies UseQueryOptions<BitcoinTransaction | null>;
}

export function createBitcoinDescriptorTransactionsQueryConfig(
  descriptor: string | undefined,
  settings: UserSettings
) {
  return {
    queryKey: createServiceQueryKey(
      'bitcoin-transactions-service--get-descriptor-transactions',
      [descriptor],
      settings
    ),
    queryFn: descriptor
      ? ({ signal }: QueryFunctionContext) =>
          getBitcoinTransactionsService().getDescriptorTransactions(
            descriptor,
            btcTxHorizonPageRequest,
            signal
          )
      : skipToken,
    ...activityQueryOptions,
  } satisfies UseQueryOptions<BitcoinTransaction[]>;
}
