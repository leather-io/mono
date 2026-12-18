import { Cl, cvToHex } from '@stacks/transactions';
import { HttpResponse, http } from 'msw';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';

import {
  getQuantumVaultMockOwner,
  isQuantumVaultMockReadFailing,
  readQuantumVaultMockState,
} from './quantum-vault-mock-state';

const { apiUrl, contractAddress, contractName, contractId } = quantumVaultNetworkConfig;

const callReadPath = `${apiUrl}/v2/contracts/call-read/${contractAddress}/${contractName}`;
const mockTxResultRepr = '(ok true)';
const mockMempoolPageLimit = 50;

function readFailedResponse() {
  return new HttpResponse(null, { status: 500 });
}

export const quantumVaultMockHandlers = [
  http.get(`${apiUrl}/extended/v3/principals/:principal/balances/stx`, () => {
    if (isQuantumVaultMockReadFailing()) return readFailedResponse();
    const { availableMicroStx } = readQuantumVaultMockState();
    return HttpResponse.json({
      balance: availableMicroStx,
      available: availableMicroStx,
      locked: null,
      mempool: null,
    });
  }),
  http.post(`${callReadPath}/get-vault`, () => {
    if (isQuantumVaultMockReadFailing()) return readFailedResponse();
    const { vault } = readQuantumVaultMockState();
    const result = vault
      ? Cl.some(
          Cl.tuple({
            key: Cl.bufferFromHex(vault.key),
            'key-index': Cl.uint(0),
            leaf: Cl.uint(vault.leaf),
          })
        )
      : Cl.none();
    return HttpResponse.json({ okay: true, result: cvToHex(result) });
  }),
  http.post(`${callReadPath}/get-balance`, () => {
    if (isQuantumVaultMockReadFailing()) return readFailedResponse();
    const { vaultedMicroStx } = readQuantumVaultMockState();
    return HttpResponse.json({ okay: true, result: cvToHex(Cl.ok(Cl.uint(vaultedMicroStx))) });
  }),
  http.get(`${apiUrl}/extended/v3/principals/:principal/mempool/transactions`, () => {
    if (isQuantumVaultMockReadFailing()) return readFailedResponse();
    const { transactions } = readQuantumVaultMockState();
    const results = Object.entries(transactions)
      .filter(([, tx]) => tx.status === 'pending')
      .map(([txId, tx]) => ({
        tx_id: txId,
        status: 'pending',
        sender_address: getQuantumVaultMockOwner(),
        contract_call: { contract_id: contractId, function_name: tx.functionName },
      }));
    return HttpResponse.json({
      limit: mockMempoolPageLimit,
      total: results.length,
      cursor: { next: null, previous: null, current: null },
      results,
    });
  }),
  http.get(`${apiUrl}/extended/v3/transactions/:txId`, ({ params }) => {
    const { transactions } = readQuantumVaultMockState();
    const txId = String(params.txId);
    const tx = transactions[txId];
    if (!tx) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json({
      tx_id: txId,
      status: tx.status,
      tx_type: 'contract_call',
      tx_result: tx.status === 'pending' ? undefined : { hex: '', repr: mockTxResultRepr },
    });
  }),
];
