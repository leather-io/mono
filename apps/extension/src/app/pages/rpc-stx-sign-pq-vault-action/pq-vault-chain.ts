import { hexToBytes } from '@noble/hashes/utils';
import {
  Cl,
  type ClarityAbi,
  ClarityType,
  type ClarityValue,
  PayloadType,
  deserializeTransaction,
} from '@stacks/transactions';

import { cleanHex } from '@leather.io/stacks';

import { type PqVaultContract } from './pq-vault-contract';
import {
  type PqVaultCall,
  type PqVaultCallStatus,
  bytesEqual,
  pqVaultFunctionNames,
} from './pq-vault-leaf';

interface PqVaultTransactionSummary {
  tx_id: string;
  type: string;
  sender: { address: string };
  contract_call?: { contract_id: string };
}

interface PqVaultHistoryTransaction extends PqVaultTransactionSummary {
  status: string;
  block: { time: number };
}

interface PqVaultMempoolTransaction extends PqVaultTransactionSummary {
  status: string;
  receipt_time: number;
}

interface PqVaultTransactionsPage<T> {
  cursor: { next: string | null };
  results: T[];
}

interface PqVaultPageRequest {
  cursor: string | null;
  limit: number;
}

interface PqVaultRequestOptions {
  skipCache?: boolean;
}

interface PqVaultReadOnlyCall {
  contractAddress: string;
  contractName: string;
  functionName: string;
  functionArgs: ClarityValue[];
  senderAddress: string;
}

export interface PqVaultChainClient {
  callReadOnlyFunction(
    call: PqVaultReadOnlyCall,
    options: PqVaultRequestOptions
  ): Promise<ClarityValue>;
  getContractInterface(
    contractAddress: string,
    contractName: string
  ): Promise<Pick<ClarityAbi, 'functions'>>;
  getPrincipalTransactions(
    principal: string,
    page: PqVaultPageRequest,
    options: PqVaultRequestOptions
  ): Promise<PqVaultTransactionsPage<{ transaction: PqVaultHistoryTransaction }>>;
  getPrincipalMempoolTransactions(
    principal: string,
    page: PqVaultPageRequest,
    options: PqVaultRequestOptions
  ): Promise<PqVaultTransactionsPage<PqVaultMempoolTransaction>>;
  getRawTransactionById(txid: string): Promise<{ raw: string }>;
  getTransactionById(
    txid: string,
    options: PqVaultRequestOptions
  ): Promise<{ status: string; receipt_time?: number } | null>;
}

export interface PqVaultState {
  key: Uint8Array;
  keyIndex: number;
  leaf: number;
}

export interface PqVaultCalls {
  hasPendingCall: boolean;
  calls: PqVaultCall[];
}

interface ReadPqVaultArgs {
  client: PqVaultChainClient;
  contract: PqVaultContract;
  owner: string;
}

const getVaultFunctionName = 'get-vault';
const signatureArgName = 'sig';
const keyArgName = 'key';
const nextKeyArgName = 'next-key';
const leafByteLength = 4;
const transactionsPageLimit = 50;

function splitContractPrincipal(principal: string) {
  const [contractAddress, contractName] = principal.split('.');
  return { contractAddress, contractName };
}

function readBuffer(value: ClarityValue | undefined) {
  if (value?.type !== ClarityType.Buffer) return undefined;
  return hexToBytes(value.value);
}

function readOptionalBuffer(value: ClarityValue | undefined) {
  if (value?.type === ClarityType.OptionalSome) return readBuffer(value.value);
  return readBuffer(value);
}

function readUint(value: ClarityValue | undefined) {
  if (value?.type !== ClarityType.UInt) return undefined;
  const number = Number(value.value);
  return Number.isSafeInteger(number) ? number : undefined;
}

function readLeaf(signature: Uint8Array | undefined) {
  if (!signature || signature.length < leafByteLength) return undefined;
  return new DataView(signature.buffer, signature.byteOffset, leafByteLength).getUint32(0);
}

export async function readPqVault({
  client,
  contract,
  owner,
}: ReadPqVaultArgs): Promise<PqVaultState | null> {
  const result = await client.callReadOnlyFunction(
    {
      ...splitContractPrincipal(contract.principal),
      functionName: getVaultFunctionName,
      functionArgs: [Cl.principal(owner)],
      senderAddress: owner,
    },
    { skipCache: true }
  );
  const vault = result.type === ClarityType.ResponseOk ? result.value : result;
  if (vault.type === ClarityType.OptionalNone) return null;
  if (vault.type !== ClarityType.OptionalSome || vault.value.type !== ClarityType.Tuple)
    throw new Error('Unexpected get-vault result');

  const fields = vault.value.value;
  const key = readBuffer(fields[keyArgName]);
  const keyIndex = readUint(fields['key-index']);
  const leaf = readUint(fields.leaf);
  if (!key || keyIndex === undefined || leaf === undefined)
    throw new Error('Unexpected get-vault result');
  return { key, keyIndex, leaf };
}

function isVaultCallFrom(
  transaction: PqVaultTransactionSummary,
  owner: string,
  contract: PqVaultContract
) {
  return (
    transaction.type === 'contract_call' &&
    transaction.sender.address === owner &&
    transaction.contract_call?.contract_id === contract.principal
  );
}

function isSigningVaultCall(call: PqVaultCall) {
  return (
    call.functionName === pqVaultFunctionNames.withdrawStx ||
    call.functionName === pqVaultFunctionNames.rotateKey
  );
}

function installsKey(call: PqVaultCall, key: Uint8Array) {
  if (call.status !== 'success') return false;
  if (call.functionName === pqVaultFunctionNames.register)
    return call.key !== undefined && bytesEqual(call.key, key);
  return isSigningVaultCall(call) && call.nextKey !== undefined && bytesEqual(call.nextKey, key);
}

interface ReadPqVaultCallsArgs extends ReadPqVaultArgs {
  vaultKey: Uint8Array;
}

export async function readPqVaultCalls({
  client,
  contract,
  owner,
  vaultKey,
}: ReadPqVaultCallsArgs): Promise<PqVaultCalls> {
  const { contractAddress, contractName } = splitContractPrincipal(contract.principal);
  const abi = await client.getContractInterface(contractAddress, contractName);
  const argNamesByFunction = new Map(
    abi.functions.map(fn => [fn.name, fn.args.map(arg => arg.name)])
  );

  async function readCall(txid: string, status: PqVaultCallStatus): Promise<PqVaultCall> {
    const { raw } = await client.getRawTransactionById(txid);
    const { payload } = deserializeTransaction(cleanHex(raw));
    if (payload.payloadType !== PayloadType.ContractCall)
      throw new Error('Vault transaction is not a contract call');
    const { functionArgs } = payload;
    const functionName = payload.functionName.content;
    const argNames = argNamesByFunction.get(functionName) ?? [];
    function readArg(name: string) {
      const index = argNames.indexOf(name);
      return index === -1 ? undefined : functionArgs[index];
    }
    const call: PqVaultCall = {
      txid,
      functionName,
      status,
      key: readBuffer(readArg(keyArgName)),
      nextKey: readOptionalBuffer(readArg(nextKeyArgName)),
    };
    if (!isSigningVaultCall(call)) return call;
    const leaf = readLeaf(readBuffer(readArg(signatureArgName)));
    if (leaf === undefined) throw new Error('Vault transaction has no readable leaf');
    return { ...call, leaf };
  }

  async function isStillPending(txid: string) {
    const transaction = await client.getTransactionById(txid, { skipCache: true });
    return (
      transaction !== null &&
      transaction.receipt_time !== undefined &&
      transaction.status === 'pending'
    );
  }

  async function readHistoryCalls() {
    const calls: PqVaultCall[] = [];
    let cursor: string | null = null;
    do {
      const page = await client.getPrincipalTransactions(
        owner,
        { cursor, limit: transactionsPageLimit },
        { skipCache: true }
      );
      for (const { transaction } of page.results) {
        if (!isVaultCallFrom(transaction, owner, contract)) continue;
        const call = await readCall(
          transaction.tx_id,
          transaction.status === 'success' ? 'success' : 'failed'
        );
        if (installsKey(call, vaultKey)) return { calls, keyInstalledAt: transaction.block.time };
        if (isSigningVaultCall(call)) calls.push(call);
      }
      cursor = page.cursor.next;
    } while (cursor);
    return { calls, keyInstalledAt: undefined };
  }

  async function readMempoolCalls(keyInstalledAt: number | undefined) {
    const calls: PqVaultCall[] = [];
    let hasPendingCall = false;
    let cursor: string | null = null;
    do {
      const page = await client.getPrincipalMempoolTransactions(
        owner,
        { cursor, limit: transactionsPageLimit },
        { skipCache: true }
      );
      for (const transaction of page.results) {
        if (!isVaultCallFrom(transaction, owner, contract)) continue;
        if (transaction.status === 'pending' && (await isStillPending(transaction.tx_id))) {
          hasPendingCall = true;
          continue;
        }
        if (keyInstalledAt !== undefined && transaction.receipt_time < keyInstalledAt) continue;
        const call = await readCall(transaction.tx_id, 'dropped');
        if (isSigningVaultCall(call)) calls.push(call);
      }
      cursor = page.cursor.next;
    } while (cursor);
    return { calls, hasPendingCall };
  }

  const history = await readHistoryCalls();
  const mempool = await readMempoolCalls(history.keyInstalledAt);
  return {
    hasPendingCall: mempool.hasPendingCall,
    calls: [...history.calls, ...mempool.calls],
  };
}
