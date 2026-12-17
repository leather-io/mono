import { bytesToHex } from '@noble/hashes/utils';
import {
  Cl,
  type ClarityAbi,
  type ClarityValue,
  makeUnsignedContractCall,
} from '@stacks/transactions';
import { describe, expect, test, vi } from 'vitest';

import { ChainId, WalletDefaultNetworkConfigurationIds } from '@leather.io/models';

import { type PqVaultChainClient, readPqVault, readPqVaultCalls } from './pq-vault-chain';
import { getPqVaultContract } from './pq-vault-contract';

const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const publicKey = '03ef788b3830c00abe8f64f62dc32fc863bc0b2cafeb073b6c8e1c7657d9c2c3ab';

function getTestContract() {
  const contract = getPqVaultContract(
    WalletDefaultNetworkConfigurationIds.primaryTestnet,
    ChainId.Testnet
  );
  if (!contract) throw new Error('Expected the pinned vault contract');
  return contract;
}

const contract = getTestContract();
const [contractAddress, contractName] = contract.principal.split('.');

const currentKey = new Uint8Array(48).fill(1);
const earlierKey = new Uint8Array(48).fill(2);

const abiArg: ClarityAbi['functions'][number]['args'][number] = { name: '', type: 'bool' };
const abi: Pick<ClarityAbi, 'functions'> = {
  functions: [
    {
      name: 'register',
      access: 'public',
      args: [{ ...abiArg, name: 'key' }],
      outputs: { type: 'bool' },
    },
    {
      name: 'withdraw-stx',
      access: 'public',
      args: [
        { ...abiArg, name: 'amount' },
        { ...abiArg, name: 'recipient' },
        { ...abiArg, name: 'next-key' },
        { ...abiArg, name: 'sig' },
      ],
      outputs: { type: 'bool' },
    },
    {
      name: 'rotate-key',
      access: 'public',
      args: [
        { ...abiArg, name: 'next-key' },
        { ...abiArg, name: 'sig' },
      ],
      outputs: { type: 'bool' },
    },
  ],
};

function signatureAtLeaf(leaf: number) {
  const signature = new Uint8Array(64);
  new DataView(signature.buffer).setUint32(0, leaf);
  return signature;
}

function withdrawalArgs(leaf: number, nextKey?: Uint8Array) {
  return [
    Cl.uint(1000),
    Cl.principal(owner),
    nextKey ? Cl.some(Cl.buffer(nextKey)) : Cl.none(),
    Cl.buffer(signatureAtLeaf(leaf)),
  ];
}

interface FakeCall {
  txid: string;
  functionName: string;
  functionArgs: ClarityValue[];
}

async function rawTransaction({ functionName, functionArgs }: FakeCall) {
  const transaction = await makeUnsignedContractCall({
    contractAddress,
    contractName,
    functionName,
    functionArgs,
    publicKey,
    network: 'testnet',
    fee: 0,
    nonce: 0,
  });
  return { raw: `0x${transaction.serialize()}` };
}

function historyItem(call: FakeCall, status: 'success' | 'abort_by_response', time: number) {
  return {
    transaction: {
      tx_id: call.txid,
      type: 'contract_call',
      sender: { address: owner, nonce: 0 },
      contract_call: { contract_id: contract.principal, function_name: call.functionName },
      status,
      block: { time },
    },
  };
}

function mempoolItem(call: FakeCall, status: 'pending' | 'dropped_replace_by_fee', time: number) {
  return {
    tx_id: call.txid,
    type: 'contract_call',
    sender: { address: owner, nonce: 0 },
    contract_call: { contract_id: contract.principal, function_name: call.functionName },
    status,
    receipt_time: time,
  };
}

interface FakeClientArgs {
  history?: ReturnType<typeof historyItem>[];
  mempool?: ReturnType<typeof mempoolItem>[];
  calls?: FakeCall[];
  stillPending?: string[];
  vaultResult?: ClarityValue;
}

function fakeClient({
  history = [],
  mempool = [],
  calls = [],
  stillPending = [],
  vaultResult = Cl.none(),
}: FakeClientArgs): PqVaultChainClient {
  return {
    callReadOnlyFunction: vi.fn(() => Promise.resolve(vaultResult)),
    getContractInterface: vi.fn(() => Promise.resolve(abi)),
    getPrincipalTransactions: vi.fn(() =>
      Promise.resolve({ cursor: { next: null }, results: history })
    ),
    getPrincipalMempoolTransactions: vi.fn(() =>
      Promise.resolve({ cursor: { next: null }, results: mempool })
    ),
    getRawTransactionById: vi.fn(async (txid: string) => {
      const call = calls.find(item => item.txid === txid);
      if (!call) throw new Error('Unknown transaction');
      return rawTransaction(call);
    }),
    getTransactionById: vi.fn((txid: string) =>
      Promise.resolve(stillPending.includes(txid) ? { receipt_time: 1, status: 'pending' } : null)
    ),
  };
}

describe(readPqVault.name, () => {
  test('reads no vault', async () => {
    const client = fakeClient({});

    await expect(readPqVault({ client, contract, owner })).resolves.toBeNull();
  });

  test('reads the key, key index and leaf of a vault', async () => {
    const client = fakeClient({
      vaultResult: Cl.some(
        Cl.tuple({ key: Cl.buffer(currentKey), 'key-index': Cl.uint(2), leaf: Cl.uint(9) })
      ),
    });

    const vault = await readPqVault({ client, contract, owner });

    expect(vault && bytesToHex(vault.key)).toBe(bytesToHex(currentKey));
    expect(vault).toMatchObject({ keyIndex: 2, leaf: 9 });
  });
});

describe(readPqVaultCalls.name, () => {
  const register: FakeCall = {
    txid: '0x01',
    functionName: 'register',
    functionArgs: [Cl.buffer(earlierKey)],
  };
  const earlierWithdrawal: FakeCall = {
    txid: '0x02',
    functionName: 'withdraw-stx',
    functionArgs: withdrawalArgs(29),
  };
  const installingWithdrawal: FakeCall = {
    txid: '0x03',
    functionName: 'withdraw-stx',
    functionArgs: withdrawalArgs(30, currentKey),
  };
  const failedWithdrawal: FakeCall = {
    txid: '0x04',
    functionName: 'withdraw-stx',
    functionArgs: withdrawalArgs(4),
  };
  const confirmedWithdrawal: FakeCall = {
    txid: '0x05',
    functionName: 'withdraw-stx',
    functionArgs: withdrawalArgs(3),
  };
  const droppedWithdrawal: FakeCall = {
    txid: '0x06',
    functionName: 'withdraw-stx',
    functionArgs: withdrawalArgs(6),
  };
  const droppedBeforeKey: FakeCall = {
    txid: '0x07',
    functionName: 'withdraw-stx',
    functionArgs: withdrawalArgs(28),
  };
  const calls = [
    register,
    earlierWithdrawal,
    installingWithdrawal,
    failedWithdrawal,
    confirmedWithdrawal,
    droppedWithdrawal,
    droppedBeforeKey,
  ];
  const history = [
    historyItem(failedWithdrawal, 'abort_by_response', 400),
    historyItem(confirmedWithdrawal, 'success', 300),
    historyItem(installingWithdrawal, 'success', 200),
    historyItem(earlierWithdrawal, 'success', 150),
    historyItem(register, 'success', 100),
  ];

  test('collects the leaves broadcast for the current key and ignores those from before it', async () => {
    const client = fakeClient({
      history,
      calls,
      mempool: [
        mempoolItem(droppedWithdrawal, 'dropped_replace_by_fee', 350),
        mempoolItem(droppedBeforeKey, 'dropped_replace_by_fee', 120),
      ],
    });

    const result = await readPqVaultCalls({ client, contract, owner, vaultKey: currentKey });

    expect(result.hasPendingCall).toBe(false);
    expect(result.calls.map(call => [call.txid, call.leaf, call.status])).toEqual([
      ['0x04', 4, 'failed'],
      ['0x05', 3, 'success'],
      ['0x06', 6, 'dropped'],
    ]);
  });

  test('reports a vault call that is still pending', async () => {
    const client = fakeClient({
      history,
      calls,
      mempool: [mempoolItem(droppedWithdrawal, 'pending', 350)],
      stillPending: [droppedWithdrawal.txid],
    });

    const result = await readPqVaultCalls({ client, contract, owner, vaultKey: currentKey });

    expect(result.hasPendingCall).toBe(true);
  });

  test('counts a stale pending entry as broadcast but not pending', async () => {
    const client = fakeClient({
      history,
      calls,
      mempool: [mempoolItem(droppedWithdrawal, 'pending', 350)],
    });

    const result = await readPqVaultCalls({ client, contract, owner, vaultKey: currentKey });

    expect(result.hasPendingCall).toBe(false);
    expect(result.calls.map(call => call.leaf)).toContain(6);
  });

  test('fails when a vault transaction cannot be read', async () => {
    const client = fakeClient({ history, calls: [] });

    await expect(
      readPqVaultCalls({ client, contract, owner, vaultKey: currentKey })
    ).rejects.toThrow();
  });
});
