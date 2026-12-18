import { Cl, cvToHex } from '@stacks/transactions';

import { parseGetBalanceResult, parseGetVaultResult } from './quantum-vault-clarity';
import { hasPendingVaultCall } from './quantum-vault-query-options';

const contract = 'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80.pqstx';
const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const someoneElse = 'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80';

function mempoolTx(senderAddress: string, contractId: string, status = 'pending') {
  return { status, sender_address: senderAddress, contract_call: { contract_id: contractId } };
}

describe(hasPendingVaultCall.name, () => {
  test('finds a pending vault call sent by the owner', () => {
    expect(hasPendingVaultCall([mempoolTx(owner, contract)], owner, contract)).toBe(true);
  });

  test('ignores a deposit someone else makes for the owner', () => {
    expect(hasPendingVaultCall([mempoolTx(someoneElse, contract)], owner, contract)).toBe(false);
  });

  test('ignores calls to other contracts and transactions without a contract call', () => {
    expect(
      hasPendingVaultCall(
        [mempoolTx(owner, `${someoneElse}.other`), { status: 'pending', sender_address: owner }],
        owner,
        contract
      )
    ).toBe(false);
  });

  test('ignores transactions that are no longer pending', () => {
    expect(
      hasPendingVaultCall(
        [mempoolTx(owner, contract, 'dropped_stale_garbage_collect')],
        owner,
        contract
      )
    ).toBe(false);
  });
});

describe(parseGetVaultResult.name, () => {
  test('reads none as no vault', () => {
    expect(parseGetVaultResult(cvToHex(Cl.none()))).toBeNull();
  });

  test('reads the key, key index and leaf', () => {
    const key = 'ab'.repeat(48);
    const hex = cvToHex(
      Cl.some(Cl.tuple({ key: Cl.bufferFromHex(key), 'key-index': Cl.uint(2), leaf: Cl.uint(31) }))
    );
    expect(parseGetVaultResult(hex)).toEqual({ key, keyIndex: 2n, leaf: 31 });
  });

  test('throws on an unexpected shape so the read shows as unavailable', () => {
    expect(() => parseGetVaultResult(cvToHex(Cl.uint(1)))).toThrow();
  });
});

describe(parseGetBalanceResult.name, () => {
  test('reads the vaulted micro-STX', () => {
    expect(parseGetBalanceResult(cvToHex(Cl.ok(Cl.uint(250_000_000))))).toBe(250_000_000n);
  });

  test('throws on an error response', () => {
    expect(() => parseGetBalanceResult(cvToHex(Cl.error(Cl.uint(1))))).toThrow();
  });
});
