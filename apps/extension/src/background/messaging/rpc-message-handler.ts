import { LEATHER_GITBOOK_DEVS } from '@leather.io/constants';
import {
  type RpcEndpointMap,
  RpcErrorCode,
  type RpcRequests,
  createRpcErrorResponse,
} from '@leather.io/rpc';

import { logger } from '@shared/logger';
import { sendMessageToOriginatingFrame } from '@shared/messaging/send-message-to-originating-frame';

import type { RpcHandler } from './define-rpc-request-handler';
import { methodsRequiringConnectedWallet } from './methods-requiring-connected-wallet';
import { btcAddAccountHandler } from './rpc-methods/btc-add-account';
import { getAddressesHandler, stxGetAddressesHandler } from './rpc-methods/get-addresses';
import { openHandler } from './rpc-methods/open';
import { openSwapHandler } from './rpc-methods/open-swap';
import { sendTransferHandler } from './rpc-methods/send-transfer';
import { signMessageHandler } from './rpc-methods/sign-message';
import { signPsbtHandler } from './rpc-methods/sign-psbt';
import {
  stxSignMessageHandler,
  stxSignStructuredMessageHandler,
} from './rpc-methods/sign-stacks-message';
import { stxAddAccountHandler } from './rpc-methods/stx-add-account';
import { stxCallContractHandler } from './rpc-methods/stx-call-contract';
import { stxDeployContractHandler } from './rpc-methods/stx-deploy-contract';
import { stxSignPqVaultActionHandler } from './rpc-methods/stx-sign-pq-vault-action';
import { stxSignTransactionHandler } from './rpc-methods/stx-sign-transaction';
import { stxTransferSip9NftHandler } from './rpc-methods/stx-transfer-sip9-nft';
import { stxTransferSip10FtHandler } from './rpc-methods/stx-transfer-sip10-ft';
import { stxTransferStxHandler } from './rpc-methods/stx-transfer-stx';
import { supportedMethodsHandler } from './rpc-methods/supported-methods';
import {
  getOriginatingFrameFromPort,
  listenForOriginTabClose,
  validateConnectedWalletExists,
} from './rpc-request-utils';

type RpcHandlers = {
  [Method in keyof RpcEndpointMap]: RpcHandler<RpcEndpointMap[Method]['request']>;
};

const rpcHandlers: Partial<RpcHandlers> = {};

function registerRpcRequestHandler<M extends RpcRequests['method']>(
  method: M,
  handler: RpcHandler<RpcEndpointMap[M]['request']>
) {
  rpcHandlers[method] = handler;
}

function getRpcHandler<M extends keyof RpcEndpointMap>(
  method: M
): RpcHandler<RpcEndpointMap[M]['request']> | undefined {
  return rpcHandlers[method];
}

export async function rpcMessageHandler(request: RpcRequests, port: chrome.runtime.Port) {
  listenForOriginTabClose({ tabId: port.sender?.tab?.id });

  logger.info(`Received RPC request ${request.method}`, request);

  const isRegisteredMethod =
    typeof request.method === 'string' && Object.hasOwn(rpcHandlers, request.method);

  // This typecast safely bypasses the compiler since it cannot infer or narrow
  // the type to know the `request` being passed to `handler` is the correct
  // one. Type safety is guaranteed by `registerRpcRequestHandler`
  const handler = isRegisteredMethod ? getRpcHandler(request.method) : undefined;

  if (handler) {
    if (methodsRequiringConnectedWallet.has(request.method)) {
      const { status } = await validateConnectedWalletExists(request, port);
      if (status === 'failure') return;
    }
    return await handler(request, port);
  }

  void sendMessageToOriginatingFrame(
    getOriginatingFrameFromPort(port),
    createRpcErrorResponse(request.method, {
      id: request.id,
      error: {
        code: RpcErrorCode.METHOD_NOT_FOUND,
        message: `"${request.method}" is not supported. Try running \`.request('supportedMethods')\` to see what Leather can do, or check out our developer documentation at ${LEATHER_GITBOOK_DEVS}`,
      },
    })
  );
}

registerRpcRequestHandler(...btcAddAccountHandler);
registerRpcRequestHandler(...getAddressesHandler);
registerRpcRequestHandler(...openHandler);
registerRpcRequestHandler(...openSwapHandler);
registerRpcRequestHandler(...sendTransferHandler);
registerRpcRequestHandler(...signMessageHandler);
registerRpcRequestHandler(...signPsbtHandler);
registerRpcRequestHandler(...stxAddAccountHandler);
registerRpcRequestHandler(...stxCallContractHandler);
registerRpcRequestHandler(...stxDeployContractHandler);
registerRpcRequestHandler(...stxGetAddressesHandler);
registerRpcRequestHandler(...stxSignMessageHandler);
registerRpcRequestHandler(...stxSignStructuredMessageHandler);
registerRpcRequestHandler(...stxSignPqVaultActionHandler);
registerRpcRequestHandler(...stxSignTransactionHandler);
registerRpcRequestHandler(...stxTransferSip9NftHandler);
registerRpcRequestHandler(...stxTransferSip10FtHandler);
registerRpcRequestHandler(...stxTransferStxHandler);
registerRpcRequestHandler(...supportedMethodsHandler);
