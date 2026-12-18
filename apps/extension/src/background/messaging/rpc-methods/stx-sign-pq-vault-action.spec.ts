import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { RpcErrorCode } from '@leather.io/rpc';

import { RouteUrls } from '@shared/route-urls';

import { createMockPort } from '../create-mock-port';
import { stxSignPqVaultActionHandler } from './stx-sign-pq-vault-action';

type StxSignPqVaultActionRequest = Parameters<(typeof stxSignPqVaultActionHandler)[1]>[0];

const mocks = vi.hoisted(() => ({
  createConnectingAppSearchParamsWithLastKnownAccount:
    vi.fn<
      (
        port: chrome.runtime.Port,
        otherParams: [string, string][]
      ) => Promise<{ frameId: number; urlParams: URLSearchParams; tabId: number }>
    >(),
  triggerRequestPopupWindowOpen:
    vi.fn<(path: string, urlParams: URLSearchParams) => Promise<{ id: number }>>(),
  sendErrorResponseOnUserPopupClose: vi.fn(),
  validateConnectedWalletExists: vi.fn(),
  validateRequestParams: vi.fn(),
  trackRpcRequestError: vi.fn(),
  trackRpcRequestSuccess: vi.fn(),
  sendMessage: vi.fn(),
}));

vi.mock('../define-rpc-request-handler', () => ({
  defineRpcRequestHandler: (method: string, handler: unknown) => [method, handler],
}));

vi.mock('../rpc-request-utils', () => ({
  getOriginatingFrameFromPort: (port: chrome.runtime.Port) => ({
    frameId: port.sender?.frameId ?? 0,
    tabId: port.sender?.tab?.id ?? 0,
  }),
  getOriginFromPort: (port: chrome.runtime.Port) =>
    port.sender?.url ? new URL(port.sender.url).origin : port.sender?.origin,
  getTopOriginFromPort: (port: chrome.runtime.Port) =>
    port.sender?.tab?.url ? new URL(port.sender.tab.url).origin : undefined,
  createConnectingAppSearchParamsWithLastKnownAccount:
    mocks.createConnectingAppSearchParamsWithLastKnownAccount,
  triggerRequestPopupWindowOpen: mocks.triggerRequestPopupWindowOpen,
  sendErrorResponseOnUserPopupClose: mocks.sendErrorResponseOnUserPopupClose,
  validateConnectedWalletExists: mocks.validateConnectedWalletExists,
  validateRequestParams: mocks.validateRequestParams,
}));

vi.mock('../rpc-helpers', () => ({
  trackRpcRequestError: mocks.trackRpcRequestError,
  trackRpcRequestSuccess: mocks.trackRpcRequestSuccess,
}));

const frameId = 42;
const tabId = 7;
const whitelistedOrigin = 'https://app.leather.io';
const otherOrigin = 'https://app.example.com';

const request: StxSignPqVaultActionRequest = {
  jsonrpc: '2.0',
  id: 'req-1',
  method: 'stx_signPqVaultAction',
  params: { action: 'register' },
};

function invokeHandler(origin: string, topOrigin = origin) {
  const [, handler] = stxSignPqVaultActionHandler;
  return handler(
    request,
    createMockPort({ frameId, url: origin, tab: { id: tabId, url: topOrigin } })
  );
}

function objectContaining(expected: Record<string, unknown>): unknown {
  return expect.objectContaining(expected);
}

function expectPermissionDeniedWithoutPopup() {
  expect(mocks.sendMessage).toHaveBeenCalledWith(
    tabId,
    expect.objectContaining({
      id: request.id,
      error: objectContaining({ code: RpcErrorCode.PERMISSION_DENIED }),
    }),
    { frameId }
  );
  expect(mocks.validateConnectedWalletExists).not.toHaveBeenCalled();
  expect(mocks.triggerRequestPopupWindowOpen).not.toHaveBeenCalled();
}

describe('stxSignPqVaultActionHandler', () => {
  beforeEach(() => {
    vi.stubGlobal('chrome', { tabs: { sendMessage: mocks.sendMessage } });
    mocks.createConnectingAppSearchParamsWithLastKnownAccount.mockImplementation(
      (_port, otherParams) =>
        Promise.resolve({ frameId, urlParams: new URLSearchParams(otherParams), tabId })
    );
    mocks.triggerRequestPopupWindowOpen.mockResolvedValue({ id: 1 });
    mocks.validateConnectedWalletExists.mockResolvedValue({ status: 'success' });
    mocks.validateRequestParams.mockReturnValue({ status: 'success' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  test('answers error 7 without a popup to a connected origin outside the allowlist', async () => {
    await invokeHandler(otherOrigin);

    expectPermissionDeniedWithoutPopup();
  });

  test('answers error 7 without a popup to an origin outside the allowlist that is not connected', async () => {
    mocks.validateConnectedWalletExists.mockResolvedValue({ status: 'failure' });

    await invokeHandler(otherOrigin);

    expectPermissionDeniedWithoutPopup();
  });

  test('answers error 7 when an allowlisted frame sits in a page outside the allowlist', async () => {
    await invokeHandler(whitelistedOrigin, otherOrigin);

    expectPermissionDeniedWithoutPopup();
  });

  test('opens no popup for an allowlisted origin that is not connected', async () => {
    mocks.validateConnectedWalletExists.mockResolvedValue({ status: 'failure' });

    await invokeHandler(whitelistedOrigin);

    expect(mocks.validateConnectedWalletExists).toHaveBeenCalledTimes(1);
    expect(mocks.triggerRequestPopupWindowOpen).not.toHaveBeenCalled();
  });

  test('opens the approver for a connected allowlisted origin', async () => {
    await invokeHandler(whitelistedOrigin);

    expect(mocks.sendMessage).not.toHaveBeenCalled();
    expect(mocks.triggerRequestPopupWindowOpen).toHaveBeenCalledWith(
      RouteUrls.RpcStxSignPqVaultAction,
      expect.any(URLSearchParams)
    );
    const [, urlParams] = mocks.triggerRequestPopupWindowOpen.mock.calls[0];
    expect(urlParams.get('requestId')).toBe(request.id);
    expect(urlParams.get('rpcRequest')).toEqual(expect.any(String));
    expect(urlParams.has('network')).toBe(false);
    expect(mocks.sendErrorResponseOnUserPopupClose).toHaveBeenCalled();
  });
});
