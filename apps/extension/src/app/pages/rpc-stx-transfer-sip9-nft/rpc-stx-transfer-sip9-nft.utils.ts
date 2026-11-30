import type { StacksNetwork } from '@stacks/network';

import type { Money } from '@leather.io/models';
import { createRequestEncoder, stxTransferSip9Nft } from '@leather.io/rpc';
import { type StacksUnsignedContractCallOptions, TransactionTypes } from '@leather.io/stacks';
import { createMoney } from '@leather.io/utils';

import { initialSearchParams } from '@app/common/initial-search-params';
import { createSip9NftTransferContractCall } from '@app/common/transactions/stacks/sip9-nft-transfer.utils';
import type { Nonce } from '@app/features/nonce-editor/nonce-editor.context';

export function getDecodedRpcStxTransferSip9NftRequest() {
  const { decode } = createRequestEncoder(stxTransferSip9Nft.request);
  const rpcRequest = initialSearchParams.get('rpcRequest');
  if (!rpcRequest) throw new Error('Missing rpcRequest');
  return decode(rpcRequest);
}

function getTransactionOptionsFromRpcRequest(address: string) {
  const decodedRpcRequest = getDecodedRpcStxTransferSip9NftRequest();

  return {
    ...createSip9NftTransferContractCall({
      assetIdentifier: decodedRpcRequest.params.asset,
      serializedTokenId: decodedRpcRequest.params.assetId,
      sender: decodedRpcRequest.params.address ?? address,
      recipient: decodedRpcRequest.params.recipient,
    }),
    fee: decodedRpcRequest.params.fee
      ? createMoney(decodedRpcRequest.params.fee, 'STX')
      : undefined,
    nonce: decodedRpcRequest.params.nonce,
    sponsored: decodedRpcRequest.params.sponsored,
  };
}

interface GetUnsignedStacksContractCallOptionsForFeeEstimationArgs {
  address: string;
  publicKey: string;
  network: StacksNetwork;
}
export function getUnsignedStacksContractCallOptionsForFeeEstimation({
  address,
  publicKey,
  network,
}: GetUnsignedStacksContractCallOptionsForFeeEstimationArgs): StacksUnsignedContractCallOptions {
  const requestOptions = getTransactionOptionsFromRpcRequest(address);

  return {
    txType: TransactionTypes.ContractCall,
    ...requestOptions,
    fee: requestOptions.fee ?? createMoney(0, 'STX'),
    nonce: requestOptions.nonce ?? 0,
    publicKey,
    network,
  };
}

interface GetUnsignedStacksContractCallOptionsArgs {
  address: string;
  fee: Money;
  network: StacksNetwork;
  nonce: Nonce;
  publicKey: string;
}
export function getUnsignedStacksContractCallOptions({
  address,
  fee,
  network,
  nonce,
  publicKey,
}: GetUnsignedStacksContractCallOptionsArgs): StacksUnsignedContractCallOptions {
  const requestOptions = getTransactionOptionsFromRpcRequest(address);

  return {
    txType: TransactionTypes.ContractCall,
    ...requestOptions,
    publicKey,
    network,
    fee,
    nonce,
  };
}
