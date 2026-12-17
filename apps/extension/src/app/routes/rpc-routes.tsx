import { Suspense } from 'react';
import { Route } from 'react-router';

import { RouteUrls } from '@shared/route-urls';

import { RpcBtcAddAccount } from '@app/pages/rpc-btc-add-account/rpc-btc-add-account';
import { RpcGetAddresses } from '@app/pages/rpc-get-addresses/rpc-get-addresses';
import { rpcSendTransferRoutes } from '@app/pages/rpc-send-transfer/rpc-send-transfer.routes';
import { RpcSignPsbt } from '@app/pages/rpc-sign-psbt/rpc-sign-psbt';
import { RpcSignPsbtSummary } from '@app/pages/rpc-sign-psbt/rpc-sign-psbt-summary';
import { RpcStacksMessageSigning } from '@app/pages/rpc-sign-stacks-message/rpc-sign-stacks-message';
import { RpcStxAddAccount } from '@app/pages/rpc-stx-add-account/rpc-stx-add-account';
import { rpcStxCallContractRoutes } from '@app/pages/rpc-stx-call-contract/rpc-stx-call-contract.routes';
import { rpcStxDeployContractRoutes } from '@app/pages/rpc-stx-deploy-contract/rpc-stx-deploy-contract.routes';
import { RpcStxSignPqVaultAction } from '@app/pages/rpc-stx-sign-pq-vault-action/rpc-stx-sign-pq-vault-action';
import { rpcStxSignTransactionRoutes } from '@app/pages/rpc-stx-sign-transaction/rpc-stx-sign-transaction.routes';
import { rpcStxTransferSip9NftRoutes } from '@app/pages/rpc-stx-transfer-sip9-nft/rpc-stx-transfer-sip9-nft.routes';
import { rpcStxTransferSip10FtRoutes } from '@app/pages/rpc-stx-transfer-sip10-ft/rpc-stx-transfer-sip10-ft.routes';
import { rpcStxTransferStxRoutes } from '@app/pages/rpc-stx-transfer-stx/rpc-stx-transfer-stx.routes';
import { AccountGate } from '@app/routes/account-gate';

import { SuspenseLoadingSpinner } from './app-routes';

export const rpcRequestRoutes = (
  <>
    <Route
      path={RouteUrls.RpcGetAddresses}
      element={
        <AccountGate>
          <RpcGetAddresses />
        </AccountGate>
      }
    />
    <Route
      path={RouteUrls.RpcBtcAddAccount}
      element={
        <AccountGate>
          <RpcBtcAddAccount />
        </AccountGate>
      }
    />
    <Route
      path={RouteUrls.RpcStxAddAccount}
      element={
        <AccountGate>
          <RpcStxAddAccount />
        </AccountGate>
      }
    />
    <Route
      path={RouteUrls.RpcStxSignPqVaultAction}
      element={
        <AccountGate>
          <RpcStxSignPqVaultAction />
        </AccountGate>
      }
    />

    {rpcSendTransferRoutes}
    {rpcStxCallContractRoutes}
    {rpcStxDeployContractRoutes}
    {rpcStxSignTransactionRoutes}
    {rpcStxTransferSip9NftRoutes}
    {rpcStxTransferSip10FtRoutes}
    {rpcStxTransferStxRoutes}

    <Route
      path={RouteUrls.RpcSignBip322Message}
      lazy={async () => {
        const { RpcSignBip322MessageRoute } = await import(
          '@app/pages/rpc-sign-bip322-message/rpc-sign-bip322-message'
        );
        return { Component: RpcSignBip322MessageRoute };
      }}
    />
    <Route
      path={RouteUrls.RpcSignPsbt}
      element={
        <AccountGate>
          <RpcSignPsbt />
        </AccountGate>
      }
    />
    <Route
      path={RouteUrls.RpcSignPsbtSummary}
      element={
        <AccountGate>
          <RpcSignPsbtSummary />
        </AccountGate>
      }
    />
    <Route
      path={RouteUrls.RpcStacksSignature}
      element={
        <AccountGate>
          <Suspense fallback={<SuspenseLoadingSpinner />}>
            <RpcStacksMessageSigning />
          </Suspense>
        </AccountGate>
      }
    />
  </>
);
