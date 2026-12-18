import { inject, injectable } from 'inversify';

import { isDefined } from '@leather.io/utils';

import {
  type LeatherApiAddressComplianceCheck,
  LeatherApiClient,
} from '../infrastructure/api/leather/leather-api.client';
import { LeatherApiError } from '../infrastructure/api/leather/leather-api.error';
import { selectBitcoinNetworkMode } from '../infrastructure/settings/settings.selectors';
import type { SettingsService } from '../infrastructure/settings/settings.service';
import { Types } from '../inversify.types';

export type AddressComplianceCheckResult =
  | { status: 'compliant' }
  | { status: 'non_compliant'; reason: string }
  | { status: 'unavailable'; reason: string };

export interface AddressComplianceCheckWait {
  timeoutMs: number;
  retries: number;
}

interface CheckAddressComplianceWithinOptions extends AddressComplianceCheckWait {
  signal?: AbortSignal;
}

const complianceCheckTimeoutReason = 'leather_api_timeout';

@injectable()
export class ComplianceService {
  constructor(
    private readonly leatherApiClient: LeatherApiClient,
    @inject(Types.SettingsService) private readonly settings: SettingsService
  ) {}

  public async checkAddressCompliance(
    address: string,
    signal?: AbortSignal
  ): Promise<AddressComplianceCheckResult> {
    if (selectBitcoinNetworkMode(this.settings.getSettings()) !== 'mainnet') {
      return { status: 'compliant' };
    }

    try {
      const complianceCheck = await this.leatherApiClient.fetchAddressComplianceCheck(address, {
        signal,
      });
      if (complianceCheck.status === 'non_compliant') {
        return { status: 'non_compliant', reason: this.getFailedChecksReason(complianceCheck) };
      }
      if (complianceCheck.status === 'unavailable') {
        return { status: 'unavailable', reason: this.getErroredChecksReason(complianceCheck) };
      }
      return { status: complianceCheck.status };
    } catch (error) {
      if (signal?.aborted) throw error;
      return { status: 'unavailable', reason: this.getLeatherApiUnavailableReason(error) };
    }
  }

  public async checkAddressComplianceWithin(
    address: string,
    { timeoutMs, retries, signal }: CheckAddressComplianceWithinOptions
  ): Promise<AddressComplianceCheckResult> {
    const result = await this.checkAddressComplianceOnceWithin(address, timeoutMs, signal);
    if (result.status !== 'unavailable' || retries <= 0) return result;
    return this.checkAddressComplianceWithin(address, { timeoutMs, retries: retries - 1, signal });
  }

  private async checkAddressComplianceOnceWithin(
    address: string,
    timeoutMs: number,
    signal?: AbortSignal
  ): Promise<AddressComplianceCheckResult> {
    const controller = new AbortController();
    function abort() {
      controller.abort();
    }
    const timeout = setTimeout(abort, timeoutMs);
    signal?.addEventListener('abort', abort, { once: true });
    try {
      return await this.checkAddressCompliance(address, controller.signal);
    } catch (error) {
      if (signal?.aborted) throw error;
      return { status: 'unavailable', reason: complianceCheckTimeoutReason };
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
  }

  private getFailedChecksReason(complianceCheck: LeatherApiAddressComplianceCheck): string {
    const failedChecks = complianceCheck.checks.filter(check => check.result === 'fail');
    if (failedChecks.length === 0) return 'unknown';
    return failedChecks
      .map(check => [check.type, check.provider].filter(isDefined).join('_'))
      .join(',');
  }

  private getErroredChecksReason(complianceCheck: LeatherApiAddressComplianceCheck): string {
    const erroredChecks = complianceCheck.checks.filter(check => check.result === 'error');
    if (erroredChecks.length === 0) return 'unknown_error';
    return erroredChecks
      .map(check =>
        [check.type, check.provider, check.errorReason ?? 'unknown_error']
          .filter(isDefined)
          .join('_')
      )
      .join(',');
  }

  private getLeatherApiUnavailableReason(error: unknown): string {
    if (LeatherApiError.isLeatherApiError(error)) return `leather_api_http_${error.status}`;
    if (error instanceof TypeError) return 'leather_api_network_error';
    return 'leather_api_unknown_error';
  }
}
