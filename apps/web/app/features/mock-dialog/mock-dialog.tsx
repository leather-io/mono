import { useMemo, useState } from 'react';

import { z } from 'zod';
import { WhenClient } from '~/components/when-client';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { recordQuantumVaultMockCall } from '~/mocks/api/hiro.so/quantum-vault-mock-state';
import {
  type MockRpcRequest,
  dispatchMockResponseEvent,
  useMockLeatherRequestsEventListener,
} from '~/mocks/extension/event-bus';
import { createMockGetAddressesResponse } from '~/mocks/extension/get-addresses/get-addresses.mock';
import {
  createMockStxSignPqVaultActionResult,
  getQuantumVaultMockFlag,
  quantumVaultMockFlags,
} from '~/mocks/extension/quantum-vault/quantum-vault-mock-answers';

import {
  type RpcResponses,
  createRpcErrorResponse,
  stxSignPqVaultActionRequestSchema,
} from '@leather.io/rpc';

import { MockLeatherDialogLayout } from './mock-dialog.layout';

const mockBroadcastTxId = `0x${'11'.repeat(32)}`;

const mockVaultCallParamsSchema = z.object({
  contract: z.literal(quantumVaultNetworkConfig.contractId),
  functionName: z.string(),
  functionArgs: z.array(z.string()).default([]),
});

function parseMockVaultCall(payload: MockRpcRequest) {
  if (payload.method !== 'stx_callContract') return null;
  const parsed = mockVaultCallParamsSchema.safeParse(payload.params);
  return parsed.success ? parsed.data : null;
}

function createMockTxId() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return `0x${Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')}`;
}

export function MockLeatherDialog() {
  const [payload, setPayload] = useState<null | MockRpcRequest>(null);

  useMockLeatherRequestsEventListener(payload => setPayload(payload));

  const vaultCall = useMemo(() => (payload ? parseMockVaultCall(payload) : null), [payload]);
  const vaultCallTxId = useMemo(() => (vaultCall ? createMockTxId() : null), [vaultCall]);

  const response = useMemo((): RpcResponses | null => {
    if (!payload) return null;
    switch (payload.method) {
      case 'getAddresses':
      case 'stx_getAddresses':
        return createMockGetAddressesResponse(payload.id);
      case 'stx_callContract':
        return {
          jsonrpc: '2.0',
          id: payload.id,
          result: { txid: vaultCallTxId ?? mockBroadcastTxId, transaction: '' },
        };
      case 'stx_signPqVaultAction': {
        const params = stxSignPqVaultActionRequestSchema.parse(payload.params);
        const withNextKey =
          getQuantumVaultMockFlag(quantumVaultMockFlags.withdrawNextKey) === 'true';
        return {
          jsonrpc: '2.0',
          id: payload.id,
          result: createMockStxSignPqVaultActionResult(params, withNextKey),
        };
      }
      default:
        return { jsonrpc: '2.0', id: payload.id, result: {} };
    }
  }, [payload, vaultCallTxId]);

  if (!payload) return null;

  return (
    <WhenClient>
      <MockLeatherDialogLayout
        payload={payload}
        response={response}
        onClose={() => setPayload(null)}
        onResolve={() => {
          if (!response) return;
          if (vaultCall && vaultCallTxId) {
            recordQuantumVaultMockCall({ txId: vaultCallTxId, ...vaultCall });
          }
          dispatchMockResponseEvent(response);
        }}
        onReject={() => {
          dispatchMockResponseEvent(
            createRpcErrorResponse(payload.method, {
              error: { message: 'Mock error', code: -32603 },
              id: payload.id,
            })
          );
          setPayload(null);
        }}
      />
    </WhenClient>
  );
}
