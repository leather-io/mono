import {
  RpcErrorCode,
  createRpcErrorResponse,
  encodeBase64Json,
  stxSignPqVaultAction,
} from '@leather.io/rpc';

import { isWhitelistedOrigin } from '@shared/constants';
import { sendMessageToOriginatingFrame } from '@shared/messaging/send-message-to-originating-frame';
import { RouteUrls } from '@shared/route-urls';

import { defineRpcRequestHandler } from '../define-rpc-request-handler';
import { trackRpcRequestError, trackRpcRequestSuccess } from '../rpc-helpers';
import {
  createConnectingAppSearchParamsWithLastKnownAccount,
  getOriginFromPort,
  getOriginatingFrameFromPort,
  getTopOriginFromPort,
  sendErrorResponseOnUserPopupClose,
  triggerRequestPopupWindowOpen,
  validateConnectedWalletExists,
  validateRequestParams,
} from '../rpc-request-utils';

const originNotAllowedMessage = 'This site is not allowed to request vault actions.';

export const stxSignPqVaultActionHandler = defineRpcRequestHandler(
  stxSignPqVaultAction.method,
  async (request, port) => {
    if (
      !isWhitelistedOrigin(getOriginFromPort(port)) ||
      !isWhitelistedOrigin(getTopOriginFromPort(port))
    ) {
      void trackRpcRequestError({ endpoint: request.method, error: 'Origin not allowed' });
      void sendMessageToOriginatingFrame(
        getOriginatingFrameFromPort(port),
        createRpcErrorResponse(request.method, {
          id: request.id,
          error: { code: RpcErrorCode.PERMISSION_DENIED, message: originNotAllowedMessage },
        })
      );
      return;
    }

    const { status: walletStatus } = await validateConnectedWalletExists(request, port);
    if (walletStatus === 'failure') return;

    const { status } = validateRequestParams({
      id: request.id,
      method: request.method,
      params: request.params,
      port,
      schema: stxSignPqVaultAction.params,
    });
    if (status === 'failure') return;

    const { frameId, urlParams, tabId } = await createConnectingAppSearchParamsWithLastKnownAccount(
      port,
      [
        ['requestId', request.id],
        ['rpcRequest', encodeBase64Json(request)],
      ]
    );

    const { id } = await triggerRequestPopupWindowOpen(
      RouteUrls.RpcStxSignPqVaultAction,
      urlParams
    );
    void trackRpcRequestSuccess({ endpoint: request.method });

    sendErrorResponseOnUserPopupClose({ frameId, tabId, id, request });
  }
);
