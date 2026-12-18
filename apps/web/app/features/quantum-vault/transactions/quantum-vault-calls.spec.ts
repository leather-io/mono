import { Cl, Pc, deserializeCV, postConditionToHex } from '@stacks/transactions';

import {
  getDepositOptions,
  getRegisterOptions,
  getRotateKeyOptions,
  getWithdrawOptions,
} from './quantum-vault-calls';

const contract = 'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80.pqstx';
const owner = 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5';
const recipient = 'ST22AD155SXP2B6GKCVAXKXW0RC6MVE6YWFRSQV80';
const key = `0000000c00000004${'ab'.repeat(40)}`;
const nextKey = `0000000c00000004${'ef'.repeat(40)}`;
const signature = 'cd'.repeat(1380);
const amountMicroStx = 2_500_000n;

function decodeArgs(functionArgs: string[] | undefined) {
  return (functionArgs ?? []).map(arg => deserializeCV(arg));
}

describe(getRegisterOptions.name, () => {
  test('stores the vault key with no asset movement in deny mode', () => {
    const options = getRegisterOptions(key);
    expect(options).toMatchObject({
      contract,
      functionName: 'register',
      network: 'testnet',
      postConditions: [],
      postConditionMode: 'deny',
    });
    expect(decodeArgs(options.functionArgs)).toEqual([Cl.bufferFromHex(key)]);
  });
});

describe(getDepositOptions.name, () => {
  test('deposits for the owner, who sends exactly the amount', () => {
    const options = getDepositOptions({ owner, amountMicroStx });
    expect(options).toMatchObject({
      contract,
      functionName: 'deposit-stx',
      network: 'testnet',
      postConditionMode: 'deny',
    });
    expect(decodeArgs(options.functionArgs)).toEqual([
      Cl.uint(amountMicroStx),
      Cl.principal(owner),
    ]);
    expect(options.postConditions).toEqual([
      postConditionToHex(Pc.principal(owner).willSendEq(amountMicroStx).ustx()),
    ]);
  });
});

describe(getWithdrawOptions.name, () => {
  const expectedPostConditions = [
    postConditionToHex(Pc.principal(owner).willSendLte(amountMicroStx).ft(contract, 'pqstx')),
    postConditionToHex(Pc.principal(contract).willSendLte(amountMicroStx).ustx()),
  ];

  test('passes on the next key Leather returned as next-key', () => {
    const options = getWithdrawOptions({ owner, amountMicroStx, recipient, signature, nextKey });
    expect(options).toMatchObject({
      contract,
      functionName: 'withdraw-stx',
      postConditionMode: 'deny',
    });
    expect(decodeArgs(options.functionArgs)).toEqual([
      Cl.uint(amountMicroStx),
      Cl.principal(recipient),
      Cl.some(Cl.bufferFromHex(nextKey)),
      Cl.bufferFromHex(signature),
    ]);
    expect(options.postConditions).toEqual(expectedPostConditions);
  });

  test('sends none as next-key when Leather returned no next key', () => {
    const options = getWithdrawOptions({ owner, amountMicroStx, recipient, signature });
    expect(decodeArgs(options.functionArgs)[2]).toEqual(Cl.none());
    expect(options.postConditions).toEqual(expectedPostConditions);
  });
});

describe(getRotateKeyOptions.name, () => {
  test('stores the next key with the vault signature and moves nothing', () => {
    const options = getRotateKeyOptions({ signature, nextKey });
    expect(options).toMatchObject({
      contract,
      functionName: 'rotate-key',
      postConditions: [],
      postConditionMode: 'deny',
    });
    expect(decodeArgs(options.functionArgs)).toEqual([
      Cl.bufferFromHex(nextKey),
      Cl.bufferFromHex(signature),
    ]);
  });
});
