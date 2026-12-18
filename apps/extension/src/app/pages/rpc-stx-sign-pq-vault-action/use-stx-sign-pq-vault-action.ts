import { useRef, useState } from 'react';
import { useStore } from 'react-redux';

import { bytesToHex } from '@noble/hashes/utils';

import {
  RpcErrorCode,
  createRequestEncoder,
  createRpcErrorResponse,
  createRpcSuccessResponse,
  stxSignPqVaultAction,
} from '@leather.io/rpc';
import { getHiroStacksApiClient } from '@leather.io/services';
import { makePqVaultDerivationPath, signPqVaultSeedMessage } from '@leather.io/stacks';

import { sendMessageToOriginatingFrame } from '@shared/messaging/send-message-to-originating-frame';

import { focusTabAndWindow } from '@app/common/focus-tab';
import { useRpcRequestParams } from '@app/common/hooks/use-rpc-request-params';
import { initialSearchParams } from '@app/common/initial-search-params';
import { useLedgerFlow } from '@app/features/ledger/flow/ledger-flow.context';
import {
  isLedgerSigningCancelledError,
  unwrapLedgerSigningOutcome,
} from '@app/features/ledger/flow/unwrap-ledger-signing-outcome';
import { pqVaultWrongLedgerMessage } from '@app/features/ledger/flows/pq-vault-seed-signing/pq-vault-seed-signing.utils';
import { useCurrentStacksAccount } from '@app/store/accounts/blockchain/stacks/stacks-account.hooks';
import { selectRootKeychainsAtVersion } from '@app/store/in-memory-key/in-memory-key.selectors';
import { useInMemoryKeys } from '@app/store/in-memory-key/use-in-memory-keys';
import { useCurrentNetwork } from '@app/store/networks/networks.selectors';
import { type RootState } from '@app/store/store';

import { readPqVault, readPqVaultCalls } from './pq-vault-chain';
import { getPqVaultContract } from './pq-vault-contract';
import {
  PqVaultActionRefusal,
  PqVaultUserRejection,
  pqVaultRefusalMessages,
} from './pq-vault-refusal';
import { signPqVaultAction } from './sign-pq-vault-action';

const { decode } = createRequestEncoder(stxSignPqVaultAction.request);

const acceptedRequestNetworks: readonly string[] = ['testnet', 'primaryTestnet'];

function useStxSignPqVaultActionParams() {
  const { frameId, tabId, origin } = useRpcRequestParams();
  const request = initialSearchParams.get('rpcRequest');
  if (!request) throw new Error('Missing rpcRequest');
  return { frameId, tabId, origin, request: decode(request) };
}

export function useStxSignPqVaultAction() {
  const { frameId, tabId, origin, request } = useStxSignPqVaultActionParams();
  const account = useCurrentStacksAccount();
  const network = useCurrentNetwork();
  const store = useStore<RootState>();
  const { version } = useInMemoryKeys();
  const ledgerFlow = useLedgerFlow();
  const [isSigning, setIsSigning] = useState(false);
  const isSigningRef = useRef(false);

  const contract = getPqVaultContract(network.id, network.chain.stacks.chainId);
  const isRequestNetworkAccepted =
    request.params.network === undefined ||
    acceptedRequestNetworks.includes(request.params.network);
  const isOnVaultNetwork = contract !== null && isRequestNetworkAccepted;

  function respond(response: unknown) {
    void sendMessageToOriginatingFrame({ frameId, tabId }, response);
  }

  function createErrorResponse(code: RpcErrorCode, message: string) {
    return createRpcErrorResponse(request.method, { id: request.id, error: { code, message } });
  }

  function cancel() {
    respond(createErrorResponse(RpcErrorCode.USER_REJECTION, 'User rejected the vault action'));
  }

  function signSoftwareSeedMessages(keyIndexes: number[]) {
    if (account?.type !== 'software') throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
    const rootKeychain = selectRootKeychainsAtVersion(store.getState(), version)[
      account.fingerprint
    ];
    if (!rootKeychain) throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
    return keyIndexes.map(keyIndex => {
      const { privateKey } = rootKeychain.derive(
        makePqVaultDerivationPath(account.index, keyIndex)
      );
      if (!privateKey) throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
      return signPqVaultSeedMessage(bytesToHex(privateKey));
    });
  }

  async function signLedgerSeedMessages(keyIndexes: number[]) {
    try {
      const seedSignatures = unwrapLedgerSigningOutcome(
        await ledgerFlow.sign({ kind: 'sign-pq-vault-seed', keyIndexes })
      );
      if (!seedSignatures) throw new PqVaultUserRejection();
      return seedSignatures;
    } catch (error) {
      if (error instanceof PqVaultUserRejection || isLedgerSigningCancelledError(error))
        throw new PqVaultUserRejection();
      if (error instanceof Error && error.message === pqVaultWrongLedgerMessage)
        throw new PqVaultActionRefusal(pqVaultRefusalMessages.wrongLedger);
      throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
    }
  }

  async function createResponse() {
    try {
      if (!contract || !isRequestNetworkAccepted)
        throw new PqVaultActionRefusal(pqVaultRefusalMessages.wrongNetwork);
      if (!account) throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
      const owner = account.address;
      const client = getHiroStacksApiClient();
      const result = await signPqVaultAction({
        params: request.params,
        contract,
        owner,
        readVault: () => readPqVault({ client, contract, owner }),
        readVaultCalls: vaultKey => readPqVaultCalls({ client, contract, owner, vaultKey }),
        signSeedMessages:
          account.type === 'ledger' ? signLedgerSeedMessages : signSoftwareSeedMessages,
      });
      const parsedResult = stxSignPqVaultAction.result.safeParse(result);
      if (!parsedResult.success) throw new PqVaultActionRefusal(pqVaultRefusalMessages.failed);
      return createRpcSuccessResponse(request.method, {
        id: request.id,
        result: parsedResult.data,
      });
    } catch (error) {
      if (error instanceof PqVaultUserRejection)
        return createErrorResponse(RpcErrorCode.USER_REJECTION, error.message);
      if (error instanceof PqVaultActionRefusal)
        return createErrorResponse(RpcErrorCode.INTERNAL_ERROR, error.message);
      return createErrorResponse(RpcErrorCode.INTERNAL_ERROR, pqVaultRefusalMessages.failed);
    }
  }

  async function approve() {
    if (isSigningRef.current) return;
    isSigningRef.current = true;
    setIsSigning(true);
    const lockName = ['leather-pq-vault', network.id, contract?.principal, account?.address].join(
      ':'
    );
    await navigator.locks.request(lockName, async () => respond(await createResponse()));
    setIsSigning(false);
  }

  return {
    origin,
    params: request.params,
    isLedger: account?.type === 'ledger',
    isOnVaultNetwork,
    isSigning,
    approve,
    cancel,
    focusInitiatingTab() {
      focusTabAndWindow(tabId);
    },
  };
}
