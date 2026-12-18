import { Cl, type ClarityValue, Pc, postConditionToHex, serializeCV } from '@stacks/transactions';
import { quantumVaultNetworkConfig } from '~/data/quantum-vault-network-config';
import { type StxCallContractParams } from '~/utils/leather-sdk';

const { contractId, tokenName, walletRpcNetwork } = quantumVaultNetworkConfig;

function getVaultCallOptions(
  functionName: string,
  functionArgs: ClarityValue[],
  postConditions: string[]
): StxCallContractParams {
  return {
    contract: contractId,
    functionName,
    functionArgs: functionArgs.map(arg => serializeCV(arg)),
    network: walletRpcNetwork,
    postConditions,
    postConditionMode: 'deny',
  } satisfies StxCallContractParams;
}

export function getRegisterOptions(key: string): StxCallContractParams {
  return getVaultCallOptions('register', [Cl.bufferFromHex(key)], []);
}

interface DepositArgs {
  owner: string;
  amountMicroStx: bigint;
}

export function getDepositOptions({ owner, amountMicroStx }: DepositArgs): StxCallContractParams {
  return getVaultCallOptions(
    'deposit-stx',
    [Cl.uint(amountMicroStx), Cl.principal(owner)],
    [postConditionToHex(Pc.principal(owner).willSendEq(amountMicroStx).ustx())]
  );
}

interface WithdrawArgs {
  owner: string;
  amountMicroStx: bigint;
  recipient: string;
  signature: string;
  nextKey?: string;
}

export function getWithdrawOptions({
  owner,
  amountMicroStx,
  recipient,
  signature,
  nextKey,
}: WithdrawArgs): StxCallContractParams {
  return getVaultCallOptions(
    'withdraw-stx',
    [
      Cl.uint(amountMicroStx),
      Cl.principal(recipient),
      nextKey ? Cl.some(Cl.bufferFromHex(nextKey)) : Cl.none(),
      Cl.bufferFromHex(signature),
    ],
    [
      postConditionToHex(Pc.principal(owner).willSendLte(amountMicroStx).ft(contractId, tokenName)),
      postConditionToHex(Pc.principal(contractId).willSendLte(amountMicroStx).ustx()),
    ]
  );
}

interface RotateKeyArgs {
  signature: string;
  nextKey: string;
}

export function getRotateKeyOptions({ signature, nextKey }: RotateKeyArgs): StxCallContractParams {
  return getVaultCallOptions(
    'rotate-key',
    [Cl.bufferFromHex(nextKey), Cl.bufferFromHex(signature)],
    []
  );
}
