import { bytesToHex, hexToBytes } from '@stacks/common';
import { Cl, Pc } from '@stacks/transactions';
import axios from 'axios';
import BigNumber from 'bignumber.js';

import { deconstructBtcAddress, ecdsaPublicKeyToSchnorr } from '@leather.io/bitcoin';
import {
  type ExecutionConstraint,
  type Money,
  type NetworkConfiguration,
  type NetworkModes,
  WalletDefaultNetworkConfigurationIds,
} from '@leather.io/models';
import { cleanHex } from '@leather.io/stacks';
import { createMoney } from '@leather.io/utils';

import {
  type EmilySbtcLimitsResponse,
  emilyErrorResponseSchema,
} from '../infrastructure/api/emily/emily-api.types';

type SbtcBridgeTxType = 'deposit' | 'withdrawal';

export const sbtcStacksAddressMap = {
  mainnet: 'SM3VDXK3WZZSA84XXFKAFAF15NNZX32CTSG82JFQ4',
  testnet: 'SN3VMHXEN64ZZF71JQ5VESXDWTR301XTTXGF4J8F1',
};

export const sbtcSignersPublicKeyMap = {
  mainnet: '02d99ad0f0111a7e9aaa2ed22940efec98db0ece9b9475e61e1eec65a6e7f3af69',
  testnet: '03ce58199f1d81fe4e388100fa64720921da2a26cd7eeafe9fc329a0b506aa00c9',
};

export function getSbtcWithdrawalNetworkMode(network: NetworkConfiguration): NetworkModes | null {
  if (network.id === WalletDefaultNetworkConfigurationIds.primaryTestnet) return 'testnet';
  const { mode } = network.chain.bitcoin;
  if (mode === 'mainnet' || mode === 'testnet') return mode;
  return null;
}

export function getRemainingSbtcSupply(
  pegCap: number | null,
  totalSupply: BigNumber | null
): BigNumber | null {
  if (pegCap === null || totalSupply === null) return null;
  return BigNumber.max(new BigNumber(pegCap).minus(totalSupply), 0);
}

interface getSbtcBridgeExecutionConstraintsArgs {
  bridgeTxType: SbtcBridgeTxType;
  bridgeAmount: BigNumber;
  sbtcLimits: EmilySbtcLimitsResponse;
  remainingSupply?: BigNumber | null;
}

export function getSbtcBridgeExecutionConstraints({
  bridgeTxType,
  bridgeAmount,
  sbtcLimits,
  remainingSupply = null,
}: getSbtcBridgeExecutionConstraintsArgs): ExecutionConstraint[] {
  if (bridgeTxType === 'deposit') {
    if (sbtcLimits.perDepositMinimum && bridgeAmount.isLessThan(sbtcLimits.perDepositMinimum)) {
      return [
        {
          reason: 'minimum-threshold-not-met',
          threshold: createMoney(sbtcLimits.perDepositMinimum, 'BTC'),
        },
      ];
    }
    if (sbtcLimits.perDepositCap && bridgeAmount.isGreaterThan(sbtcLimits.perDepositCap)) {
      return [
        {
          reason: 'maximum-threshold-exceeded',
          threshold: createMoney(sbtcLimits.perDepositCap, 'BTC'),
        },
      ];
    }
    if (remainingSupply && bridgeAmount.isGreaterThan(remainingSupply)) {
      return [
        {
          reason: 'supply-cap-exceeded',
          threshold: createMoney(remainingSupply, 'BTC'),
        },
      ];
    }
  }
  if (bridgeTxType === 'withdrawal') {
    if (sbtcLimits.perWithdrawalCap && bridgeAmount.isGreaterThan(sbtcLimits.perWithdrawalCap)) {
      return [
        {
          reason: 'maximum-threshold-exceeded',
          threshold: createMoney(sbtcLimits.perWithdrawalCap, 'BTC'),
        },
      ];
    }
  }
  return [];
}

interface getSbtcWithdrawalContractCallDataArgs {
  stxAddress: string;
  withdrawalBtcAddress: string;
  quoteAmount: Money;
  withdrawalSweepTxFee: number;
  network: NetworkModes;
}

export function getSbtcWithdrawalContractCallData({
  stxAddress,
  withdrawalBtcAddress,
  quoteAmount,
  withdrawalSweepTxFee,
  network,
}: getSbtcWithdrawalContractCallDataArgs) {
  const quoteAmountSats = quoteAmount.amount.toNumber();
  const { type, hashbytes } = deconstructBtcAddress(withdrawalBtcAddress);

  const recipient = {
    version: Cl.bufferFromHex(type),
    hashbytes: Cl.buffer(hashbytes),
  };

  const sbtcAddress = sbtcStacksAddressMap[network];

  const sbtcPostCondition = Pc.principal(stxAddress)
    .willSendEq(quoteAmountSats + withdrawalSweepTxFee)
    .ft(`${sbtcAddress}.sbtc-token`, 'sbtc-token');

  return {
    contractAddress: sbtcAddress,
    contractName: 'sbtc-withdrawal',
    functionName: 'initiate-withdrawal-request',
    functionArgs: [Cl.uint(quoteAmountSats), Cl.tuple(recipient), Cl.uint(withdrawalSweepTxFee)],
    postConditions: [sbtcPostCondition],
    postConditionMode: 'deny',
  };
}

const depositSweepTxFeeWeightVbytes = 530;
const withdrawalSweepTxFeeWeightVbytes = 823;

export function calculateSignerSweepTxFee(txType: SbtcBridgeTxType, feeRate: number): number {
  return Math.ceil(
    txType === 'deposit'
      ? depositSweepTxFeeWeightVbytes * feeRate
      : withdrawalSweepTxFeeWeightVbytes * feeRate
  );
}

export type SbtcDepositNotificationResult =
  | { status: 'notified' }
  | { status: 'failed'; errorMessage: string; httpStatus?: number };

type SbtcDepositNotificationFailure = Extract<SbtcDepositNotificationResult, { status: 'failed' }>;

interface SbtcNotifyErrorClassification {
  retryable: boolean;
  failure: SbtcDepositNotificationFailure;
}

const httpTooManyRequestsStatus = 429;
const httpServerErrorStatusFloor = 500;
const schnorrPublicKeyLength = 32;

export function classifySbtcNotifyError(error: unknown): SbtcNotifyErrorClassification {
  if (axios.isAxiosError(error)) {
    const httpStatus = error.response?.status;
    if (httpStatus === undefined) {
      return {
        retryable: !axios.isCancel(error),
        failure: { status: 'failed', errorMessage: error.message },
      };
    }
    const parsedBody = emilyErrorResponseSchema.safeParse(error.response?.data);
    const errorMessage = parsedBody.success ? parsedBody.data.message : error.message;
    const retryable =
      httpStatus === httpTooManyRequestsStatus || httpStatus >= httpServerErrorStatusFloor;
    return { retryable, failure: { status: 'failed', errorMessage, httpStatus } };
  }
  return {
    retryable: false,
    failure: {
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : String(error),
    },
  };
}

export function toXOnlyPublicKeyHex(publicKeyHex: string): string {
  const publicKey = hexToBytes(cleanHex(publicKeyHex));
  if (publicKey.length === schnorrPublicKeyLength) return bytesToHex(publicKey);
  return bytesToHex(ecdsaPublicKeyToSchnorr(publicKey));
}
