import { type StxSignPqVaultActionRequestParams } from '@leather.io/rpc';
import { assertUnreachable } from '@leather.io/utils';

export const mockQuantumVaultKey = `0000000c00000004${'ab'.repeat(40)}`;
const mockQuantumVaultSignature = 'cd'.repeat(1380);

export const mockQuantumVaultTestnetAddress = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';

export const quantumVaultMockFlags = {
  testnetAddress: 'leather-mock-quantumvault-testnet-address',
  scenario: 'leather-mock-quantumvault-scenario',
  txStatus: 'leather-mock-quantumvault-tx-status',
  withdrawNextKey: 'leather-mock-quantumvault-withdraw-next-key',
  state: 'leather-mock-quantumvault-state',
} as const;

export function getQuantumVaultMockFlag(key: string): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(key);
}

export function isQuantumVaultTestnetAddressMocked() {
  return getQuantumVaultMockFlag(quantumVaultMockFlags.testnetAddress) === 'true';
}

export function createMockStxSignPqVaultActionResult(
  params: StxSignPqVaultActionRequestParams,
  withNextKey: boolean
) {
  switch (params.action) {
    case 'register':
      return { key: mockQuantumVaultKey };
    case 'withdraw-stx':
      return withNextKey
        ? { signature: mockQuantumVaultSignature, nextKey: mockQuantumVaultKey }
        : { signature: mockQuantumVaultSignature };
    case 'rotate-key':
      return { signature: mockQuantumVaultSignature, nextKey: mockQuantumVaultKey };
    default:
      return assertUnreachable(params);
  }
}
