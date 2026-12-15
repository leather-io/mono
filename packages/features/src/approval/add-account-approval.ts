import {
  bitcoinNetworkModeToCoreNetworkMode,
  readPolicyRegistrationForApproval,
} from '@leather.io/bitcoin';
import { ACCOUNT_MAX_NAME_LENGTH } from '@leather.io/constants';
import {
  type StacksPolicyProblem,
  type StacksPolicyReading,
  maxStacksPolicyKeys,
  minStacksPolicyKeys,
  readStacksMessageSigner,
  readStacksPolicyForApproval,
} from '@leather.io/stacks';
import { isString } from '@leather.io/utils';

import type {
  AddAccountApprovalFailure,
  AddAccountBlockReason,
  AddAccountMode,
  AddAccountWarningReason,
  BitcoinAddAccountApproval,
  BitcoinAddAccountApprovalResult,
  BitcoinAddAccountContext,
  BitcoinAddAccountSignable,
  StacksAddAccountApproval,
  StacksAddAccountApprovalResult,
  StacksAddAccountContext,
  StacksAddAccountSignable,
} from './add-account-approval.types';
import { type ApprovalShownContext, createApproval } from './approval-model';
import { readOptionalString, readRequestField, toRequestObject } from './approval-request';
import { cutAtLength, toApprovalText } from './approval-text';
import type { ApprovalContextBase } from './approval.types';

type BitcoinExtras = Omit<BitcoinAddAccountContext, keyof ApprovalContextBase>;
type StacksExtras = Omit<StacksAddAccountContext, keyof ApprovalContextBase>;
type SharedExtras = Omit<StacksExtras, 'publicKey'>;

interface AddAccountModel {
  failure: AddAccountApprovalFailure;
  blockReason: AddAccountBlockReason;
  warningReason: AddAccountWarningReason;
}

interface BitcoinAddAccountModel extends AddAccountModel {
  context: BitcoinAddAccountContext;
  extras: BitcoinExtras;
  signable: BitcoinAddAccountSignable;
  approval: BitcoinAddAccountApproval;
}

interface StacksAddAccountModel extends AddAccountModel {
  context: StacksAddAccountContext;
  extras: StacksExtras;
  signable: StacksAddAccountSignable;
  approval: StacksAddAccountApproval;
}

const maxSavedPolicyIds = 1000;
const maxPublicKeyLength = 200;
const connectionNotNeeded = { needsConnection: false };

const stacksProblemReasons: Record<StacksPolicyProblem, AddAccountBlockReason> = {
  'invalid-key': 'invalid-vault-key',
  'repeated-key': 'duplicate-vault-key',
  'threshold-out-of-range': 'vault-threshold-out-of-range',
};

function copySharedExtras({
  canAddAccounts,
  parentAccountId,
  savedPolicyIds,
}: SharedExtras): SharedExtras {
  return {
    canAddAccounts: canAddAccounts === true,
    parentAccountId,
    savedPolicyIds: savedPolicyIds.slice(0, maxSavedPolicyIds + 1),
  };
}

function copyBitcoinExtras(context: BitcoinAddAccountContext): BitcoinExtras {
  const { bitcoinNetwork, accountExtendedKey } = context;
  return { ...copySharedExtras(context), bitcoinNetwork, accountExtendedKey };
}

function copyStacksExtras(context: StacksAddAccountContext): StacksExtras {
  return { ...copySharedExtras(context), publicKey: context.publicKey };
}

interface SharedRequest {
  name: string;
  network: string | null;
}

function parseSharedRequest(fields: object): SharedRequest | null {
  const name = readRequestField(fields, 'name');
  const network = readOptionalString(readRequestField(fields, 'network'));
  if (typeof name !== 'string' || network === undefined) return null;
  return { name, network };
}

interface PolicyIdentity {
  mode: AddAccountMode;
  id: string | null;
  storedName: string;
  blockReasons: AddAccountBlockReason[];
}

function identifyPolicy(
  request: SharedRequest,
  shown: ApprovalContextBase & SharedExtras,
  address: string | null
): PolicyIdentity {
  const mode = shown.canAddAccounts ? 'add' : 'verify';
  const id = address === null ? null : `${shown.parentAccountId}/${address}/${shown.network.id}`;
  const blockReasons: AddAccountBlockReason[] = [];
  if (request.network !== null && request.network !== shown.network.id)
    blockReasons.push('network-mismatch');
  if (mode === 'add' && id !== null && shown.savedPolicyIds.includes(id))
    blockReasons.push('vault-already-saved');
  return { mode, id, storedName: cutAtLength(request.name, ACCOUNT_MAX_NAME_LENGTH), blockReasons };
}

type BitcoinShown = ApprovalShownContext<BitcoinAddAccountModel>;
type StacksShown = ApprovalShownContext<StacksAddAccountModel>;

function toBitcoinSignable(
  { mode, id, storedName }: PolicyIdentity,
  address: string | null,
  descriptor: string,
  shown: BitcoinShown
): BitcoinAddAccountSignable | null {
  if (address === null || id === null) return null;
  if (mode === 'verify')
    return { mode, response: { address, descriptor, role: 'signer', added: false } };
  const { parentAccountId, network } = shown;
  return {
    mode,
    policy: {
      id,
      parentAccountId,
      networkId: network.id,
      chain: 'bitcoin',
      address,
      descriptor,
      role: 'signer',
    },
    name: storedName,
    response: { address, descriptor, role: 'signer', added: true, accountId: address },
  };
}

export function createBitcoinAddAccountApproval(
  rawRequest: unknown,
  context: BitcoinAddAccountContext
): BitcoinAddAccountApprovalResult {
  return createApproval<BitcoinAddAccountModel>(
    context,
    copyBitcoinExtras,
    shown => {
      const fields = toRequestObject(rawRequest);
      const request = fields && parseSharedRequest(fields);
      const descriptor = fields && readRequestField(fields, 'descriptor');
      if (!request || typeof descriptor !== 'string')
        return { ok: false, reason: 'invalid-request' };
      if (shown.savedPolicyIds.length > maxSavedPolicyIds)
        return { ok: false, reason: 'invalid-saved-policy' };
      const reading = readPolicyRegistrationForApproval({
        descriptor,
        network: shown.bitcoinNetwork,
        accountExtendedKey: shown.accountExtendedKey,
      });
      if (reading.status === 'failed') return { ok: false, reason: 'invalid-account-key' };
      const policy = reading.status === 'read' ? reading.policy : null;
      const address = policy?.address ?? null;
      const identity = identifyPolicy(request, shown, address);
      const blockReasons = [...identity.blockReasons];
      if (bitcoinNetworkModeToCoreNetworkMode(shown.bitcoinNetwork) !== shown.network.mode)
        blockReasons.push('network-mismatch');
      if (reading.accountAddress !== shown.signingAccount.address)
        blockReasons.push('account-mismatch');
      if (reading.status === 'refused') blockReasons.push(reading.reason);
      if (policy?.accountKey === null) blockReasons.push('signer-not-in-vault');
      const name = toApprovalText(request.name, ACCOUNT_MAX_NAME_LENGTH);
      return {
        ok: true,
        findings: {
          blockReasons,
          warningReasons: name.escaped ? ['hidden-message-characters'] : [],
          signable: toBitcoinSignable(identity, address, descriptor, shown),
          toApproval(base) {
            return {
              ...base,
              bitcoinNetwork: shown.bitcoinNetwork,
              mode: identity.mode,
              name,
              address,
              kind: 'multisig',
              threshold: policy?.threshold ?? null,
              signers: (policy?.publicKeys ?? []).map(publicKey => ({
                publicKey,
                isAccount: publicKey === policy?.accountKey,
              })),
            };
          },
        },
      };
    },
    connectionNotNeeded
  );
}

interface StacksRequest extends SharedRequest {
  publicKeys: string[];
  threshold: number;
}

function parseStacksRequest(input: unknown): StacksRequest | null {
  const fields = toRequestObject(input);
  const shared = fields && parseSharedRequest(fields);
  if (!fields || !shared) return null;
  const publicKeys: unknown = readRequestField(fields, 'publicKeys');
  const threshold = readRequestField(fields, 'threshold');
  if (!Array.isArray(publicKeys) || typeof threshold !== 'number') return null;
  const entries: unknown[] = publicKeys;
  const keys = entries.filter(isString).filter(key => key.length <= maxPublicKeyLength);
  const hasValidKeyCount = keys.length >= minStacksPolicyKeys && keys.length <= maxStacksPolicyKeys;
  if (keys.length !== publicKeys.length || !hasValidKeyCount) return null;
  return { ...shared, publicKeys: keys, threshold };
}

function toStacksSignable(
  { mode, id, storedName }: PolicyIdentity,
  { address, signers }: StacksPolicyReading,
  threshold: number,
  shown: StacksShown
): StacksAddAccountSignable | null {
  if (address === null || id === null) return null;
  const publicKeys = signers.map(signer => signer.publicKey);
  if (mode === 'verify')
    return { mode, response: { address, publicKeys, threshold, role: 'signer', added: false } };
  const { parentAccountId, network } = shown;
  return {
    mode,
    policy: {
      id,
      parentAccountId,
      networkId: network.id,
      chain: 'stacks',
      address,
      publicKeys,
      threshold,
      role: 'signer',
    },
    name: storedName,
    response: { address, publicKeys, threshold, role: 'signer', accountId: address, added: true },
  };
}

export function createStacksAddAccountApproval(
  rawRequest: unknown,
  context: StacksAddAccountContext
): StacksAddAccountApprovalResult {
  return createApproval<StacksAddAccountModel>(
    context,
    copyStacksExtras,
    shown => {
      const request = parseStacksRequest(rawRequest);
      if (!request) return { ok: false, reason: 'invalid-request' };
      if (shown.savedPolicyIds.length > maxSavedPolicyIds)
        return { ok: false, reason: 'invalid-saved-policy' };
      const account = readStacksMessageSigner(shown.publicKey, shown.network.mode);
      if (!account) return { ok: false, reason: 'invalid-account-key' };
      const { publicKeys, threshold } = request;
      const reading = readStacksPolicyForApproval({
        publicKeys,
        threshold,
        mode: shown.network.mode,
        accountPublicKey: account.publicKey,
      });
      const identity = identifyPolicy(request, shown, reading.address);
      const blockReasons = [...identity.blockReasons];
      if (account.address !== shown.signingAccount.address) blockReasons.push('account-mismatch');
      blockReasons.push(...reading.problems.map(problem => stacksProblemReasons[problem]));
      if (!reading.isAccountSigner) blockReasons.push('signer-not-in-vault');
      const name = toApprovalText(request.name, ACCOUNT_MAX_NAME_LENGTH);
      return {
        ok: true,
        findings: {
          blockReasons,
          warningReasons: name.escaped ? ['hidden-message-characters'] : [],
          signable: toStacksSignable(identity, reading, threshold, shown),
          toApproval(base) {
            return {
              ...base,
              mode: identity.mode,
              name,
              address: reading.address,
              kind: 'multisig',
              threshold: reading.problems.includes('threshold-out-of-range') ? null : threshold,
              signers: reading.signers,
            };
          },
        },
      };
    },
    connectionNotNeeded
  );
}
