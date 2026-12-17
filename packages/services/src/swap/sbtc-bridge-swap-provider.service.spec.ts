import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { describe, expect, it, vi } from 'vitest';

import { type NetworkConfiguration, defaultNetworksKeyedById } from '@leather.io/models';

import type { EmilyApiClient } from '../infrastructure/api/emily/emily-api.client';
import type { EmilyDepositRequest } from '../infrastructure/api/emily/emily-api.types';
import type { HiroStacksApiClient } from '../infrastructure/api/hiro/hiro-stacks-api.client';
import type { LeatherApiClient } from '../infrastructure/api/leather/leather-api.client';
import { createMock } from '../test/create-mock';
import { createTestSettingsService } from '../test/transactions-fixtures';
import { SbtcBridgeSwapProviderService } from './sbtc-bridge-swap-provider.service';

vi.mock('@leather.io/utils', async () => ({
  ...(await vi.importActual('@leather.io/utils')),
  delay: () => Promise.resolve(),
}));

const depositRequest: EmilyDepositRequest = {
  bitcoinTxid: 'a'.repeat(64),
  bitcoinTxOutputIndex: 0,
  depositScript: 'deposit-script',
  reclaimScript: 'reclaim-script',
  transactionHex: 'tx-hex',
};

function createAxiosError(status: number | undefined, data?: unknown, message = 'Request failed') {
  const response: AxiosResponse | undefined =
    status === undefined
      ? undefined
      : { data, status, statusText: '', headers: {}, config: { headers: new AxiosHeaders() } };
  return new AxiosError(
    message,
    status === undefined ? 'ECONNABORTED' : 'ERR_BAD_RESPONSE',
    undefined,
    undefined,
    response
  );
}

function makeService({
  notifyDeposit = vi.fn().mockResolvedValue(undefined),
  network = defaultNetworksKeyedById.mainnet,
}: {
  notifyDeposit?: ReturnType<typeof vi.fn>;
  network?: NetworkConfiguration;
} = {}) {
  const leatherApiClient = createMock<LeatherApiClient>({});
  const emilyApiClient = createMock<EmilyApiClient>({ notifyDeposit });
  const stacksApiClient = createMock<HiroStacksApiClient>({});
  const settingsService = createTestSettingsService(network);
  return {
    service: new SbtcBridgeSwapProviderService(
      leatherApiClient,
      emilyApiClient,
      stacksApiClient,
      settingsService
    ),
    notifyDeposit,
  };
}

describe(SbtcBridgeSwapProviderService.name, () => {
  describe('notifyDeposit', () => {
    it('resolves notified on success', async () => {
      const { service, notifyDeposit } = makeService();

      const result = await service.notifyDeposit(depositRequest);

      expect(result).toEqual({ status: 'notified' });
      expect(notifyDeposit).toHaveBeenCalledTimes(1);
      expect(notifyDeposit).toHaveBeenCalledWith(depositRequest);
    });

    it('fails fast without retrying on 4xx', async () => {
      const { service, notifyDeposit } = makeService({
        notifyDeposit: vi
          .fn()
          .mockRejectedValue(createAxiosError(400, { message: 'Invalid request body' })),
      });

      const result = await service.notifyDeposit(depositRequest);

      expect(result).toEqual({
        status: 'failed',
        errorMessage: 'Invalid request body',
        httpStatus: 400,
      });
      expect(notifyDeposit).toHaveBeenCalledTimes(1);
    });

    it('retries 5xx up to three attempts then fails', async () => {
      const { service, notifyDeposit } = makeService({
        notifyDeposit: vi
          .fn()
          .mockRejectedValue(createAxiosError(503, { message: 'Service unavailable' })),
      });

      const result = await service.notifyDeposit(depositRequest);

      expect(result).toEqual({
        status: 'failed',
        errorMessage: 'Service unavailable',
        httpStatus: 503,
      });
      expect(notifyDeposit).toHaveBeenCalledTimes(3);
    });

    it('retries timeouts up to three attempts then fails without an http status', async () => {
      const { service, notifyDeposit } = makeService({
        notifyDeposit: vi
          .fn()
          .mockRejectedValue(createAxiosError(undefined, undefined, 'timeout of 10000ms exceeded')),
      });

      const result = await service.notifyDeposit(depositRequest);

      expect(result).toEqual({ status: 'failed', errorMessage: 'timeout of 10000ms exceeded' });
      expect(notifyDeposit).toHaveBeenCalledTimes(3);
    });

    it('resolves notified when a retry succeeds', async () => {
      const { service, notifyDeposit } = makeService({
        notifyDeposit: vi
          .fn()
          .mockRejectedValueOnce(createAxiosError(502, { message: 'Bad gateway' }))
          .mockResolvedValue(undefined),
      });

      const result = await service.notifyDeposit(depositRequest);

      expect(result).toEqual({ status: 'notified' });
      expect(notifyDeposit).toHaveBeenCalledTimes(2);
    });
  });

  describe('getSignersPublicKey', () => {
    it('returns the mainnet aggregate key x-only', async () => {
      const { service } = makeService();

      await expect(service.getSignersPublicKey()).resolves.toBe(
        'd99ad0f0111a7e9aaa2ed22940efec98db0ece9b9475e61e1eec65a6e7f3af69'
      );
    });

    it('returns the testnet aggregate key x-only', async () => {
      const { service } = makeService({ network: defaultNetworksKeyedById.testnet });

      await expect(service.getSignersPublicKey()).resolves.toBe(
        'ce58199f1d81fe4e388100fa64720921da2a26cd7eeafe9fc329a0b506aa00c9'
      );
    });
  });
});
