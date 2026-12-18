import { bytesToHex } from '@stacks/common';

import {
  bitcoinNetworkModeToCoreNetworkMode,
  readAccountAddressesForApproval,
} from '@leather.io/bitcoin';
import { readStacksMessageSigner } from '@leather.io/stacks';

import { type ApprovalShownContext, createApproval } from './approval-model';
import {
  readOptionalIndex,
  readOptionalString,
  readRequestField,
  toRequestObject,
} from './approval-request';
import { parseBitcoinAccountKeys } from './bitcoin/bitcoin-account-keys';
import type {
  ConnectAddress,
  ConnectApproval,
  ConnectApprovalContext,
  ConnectApprovalFailure,
  ConnectApprovalResult,
  ConnectBitcoinKey,
  ConnectBlockReason,
  ConnectChain,
  ConnectMethod,
  ConnectPolicyAccount,
  ConnectSignable,
  ConnectWarningReason,
} from './connect-approval.types';

type ConnectExtras = Omit<ConnectApprovalContext, 'requester' | 'signingAccount' | 'network'>;

interface ConnectModel {
  context: ConnectApprovalContext;
  extras: ConnectExtras;
  signable: ConnectSignable;
  approval: ConnectApproval;
  failure: ConnectApprovalFailure;
  blockReason: ConnectBlockReason;
  warningReason: ConnectWarningReason;
}

type Shown = ApprovalShownContext<ConnectModel>;

interface ConnectRequest {
  network: string | null;
  account: number | null;
  allowPolicyAccounts: boolean;
  chains: ConnectChain[];
}

const allChains: ConnectChain[] = ['bitcoin', 'stacks'];
const compressedKeyHexLength = 66;
const keyPrefixHexLength = 2;

function isChain(value: unknown) {
  return value === 'bitcoin' || value === 'stacks';
}

function parseChains(value: unknown): ConnectChain[] | null {
  if (value === undefined) return allChains;
  if (!Array.isArray(value) || value.length === 0 || !value.every(isChain)) return null;
  return allChains.filter(chain => value.includes(chain));
}

function parseRequest(method: ConnectMethod, input: unknown): ConnectRequest | null {
  if (input === undefined)
    return { network: null, account: null, allowPolicyAccounts: true, chains: allChains };
  const fields = toRequestObject(input);
  if (!fields) return null;
  const network = readOptionalString(readRequestField(fields, 'network'));
  const account = readOptionalIndex(readRequestField(fields, 'account'));
  const allowPolicyAccounts = readRequestField(fields, 'allowPolicyAccounts');
  const chains =
    method === 'getAddresses' ? parseChains(readRequestField(fields, 'chains')) : allChains;
  const isAllowValid =
    allowPolicyAccounts === undefined || typeof allowPolicyAccounts === 'boolean';
  if (network === undefined || account === undefined || !isAllowValid || !chains) return null;
  return { network, account, allowPolicyAccounts: allowPolicyAccounts !== false, chains };
}

function copyBitcoinKey(key: ConnectBitcoinKey | undefined): ConnectBitcoinKey | undefined {
  if (key === undefined) return undefined;
  const { publicKey, derivationPath, descriptor } = key;
  return { publicKey, derivationPath, descriptor };
}

function copyPolicy(policy: ConnectPolicyAccount | undefined): ConnectPolicyAccount | undefined {
  if (policy === undefined) return undefined;
  if (policy.chain === 'bitcoin') {
    const { id, chain, address, descriptor } = policy;
    return { id, chain, address, descriptor };
  }
  const { id, chain, address, threshold, publicKeys } = policy;
  return { id, chain, address, threshold, publicKeys: [...publicKeys] };
}

function copyConnectExtras(context: ConnectApprovalContext): ConnectExtras {
  return {
    bitcoinNetwork: context.bitcoinNetwork,
    fingerprint: context.fingerprint,
    nativeSegwit: copyBitcoinKey(context.nativeSegwit),
    taproot: copyBitcoinKey(context.taproot),
    stacksPublicKey: context.stacksPublicKey,
    activePolicy: copyPolicy(context.activePolicy),
  };
}

function readWalletAddresses(shown: Shown): ConnectAddress[] | null {
  const keys = parseBitcoinAccountKeys({
    nativeSegwit: shown.nativeSegwit?.publicKey,
    taproot: shown.taproot?.publicKey,
  });
  if (!keys) return null;
  const bitcoin = readAccountAddressesForApproval(keys, shown.bitcoinNetwork);
  if (!bitcoin) return null;
  const { fingerprint, nativeSegwit, taproot, stacksPublicKey } = shown;
  const addresses: ConnectAddress[] = [];
  if (nativeSegwit && keys.nativeSegwit && bitcoin.nativeSegwit) {
    const { derivationPath, descriptor } = nativeSegwit;
    const publicKey = bytesToHex(keys.nativeSegwit);
    const address = bitcoin.nativeSegwit;
    const keyFields = { address, publicKey, derivationPath, descriptor, fingerprint };
    addresses.push({ symbol: 'BTC', type: 'p2wpkh', ...keyFields });
  }
  if (taproot && keys.taproot && bitcoin.taproot) {
    const { derivationPath, descriptor } = taproot;
    const publicKey = bytesToHex(keys.taproot);
    if (publicKey.length !== compressedKeyHexLength) return null;
    const tweakedPublicKey = publicKey.slice(keyPrefixHexLength);
    const address = bitcoin.taproot;
    const keyFields = { address, publicKey, derivationPath, descriptor, fingerprint };
    addresses.push({ symbol: 'BTC', type: 'p2tr', tweakedPublicKey, ...keyFields });
  }
  if (stacksPublicKey !== undefined) {
    const signer = readStacksMessageSigner(stacksPublicKey, shown.network.mode);
    if (!signer) return null;
    const { address, publicKey } = signer;
    addresses.push({ symbol: 'STX', kind: 'single-sig', address, publicKey });
  }
  return addresses;
}

function toPolicyAddress(policy: ConnectPolicyAccount): ConnectAddress {
  if (policy.chain === 'bitcoin') {
    const { address, descriptor } = policy;
    return { symbol: 'BTC', type: 'p2wsh', address, descriptor };
  }
  const { address, threshold, publicKeys } = policy;
  return { symbol: 'STX', kind: 'multisig', address, threshold, publicKeys };
}

function copyAddress(address: ConnectAddress): ConnectAddress {
  if (address.symbol === 'STX' && address.kind === 'multisig')
    return { ...address, publicKeys: [...address.publicKeys] };
  return { ...address };
}

function chainOf(address: ConnectAddress): ConnectChain {
  return address.symbol === 'BTC' ? 'bitcoin' : 'stacks';
}

function getBlockReasons(
  request: ConnectRequest,
  shown: Shown,
  walletAddresses: ConnectAddress[],
  returned: ConnectAddress[]
) {
  const reasons: ConnectBlockReason[] = [];
  const accountNetworkMode = bitcoinNetworkModeToCoreNetworkMode(shown.bitcoinNetwork);
  const isRequestedNetworkDifferent =
    request.network !== null && request.network !== shown.network.id;
  if (accountNetworkMode !== shown.network.mode || isRequestedNetworkDifferent)
    reasons.push('network-mismatch');
  const { address, index } = shown.signingAccount;
  const isRequestedAccountDifferent = request.account !== null && request.account !== index;
  if (isRequestedAccountDifferent || !walletAddresses.some(wallet => wallet.address === address))
    reasons.push('account-mismatch');
  if (returned.length === 0) reasons.push('no-account-for-chains');
  return reasons;
}

export function createConnectApproval(
  method: ConnectMethod,
  rawRequest: unknown,
  context: ConnectApprovalContext
): ConnectApprovalResult {
  return createApproval<ConnectModel>(
    context,
    copyConnectExtras,
    shown => {
      const request = parseRequest(method, rawRequest);
      if (!request) return { ok: false, reason: 'invalid-request' };
      const walletAddresses = readWalletAddresses(shown);
      if (!walletAddresses) return { ok: false, reason: 'invalid-account-key' };
      const policy = request.allowPolicyAccounts ? shown.activePolicy : undefined;
      const accountAddresses = policy ? [toPolicyAddress(policy)] : walletAddresses;
      const addresses = accountAddresses.filter(address =>
        request.chains.includes(chainOf(address))
      );
      const returnedChains = addresses.map(chainOf);
      return {
        ok: true,
        findings: {
          blockReasons: getBlockReasons(request, shown, walletAddresses, addresses),
          warningReasons: [],
          signable:
            addresses.length > 0
              ? { addresses: addresses.map(copyAddress), policyId: policy?.id ?? null }
              : null,
          toApproval(base) {
            const { signingAccount } = base;
            return {
              ...base,
              signingAccount: policy
                ? { ...signingAccount, address: policy.address }
                : signingAccount,
              method,
              account: policy ? 'policy' : 'wallet',
              chains: [...request.chains],
              missingChains: request.chains.filter(chain => !returnedChains.includes(chain)),
              addresses,
            };
          },
        },
      };
    },
    { needsConnection: false }
  );
}
