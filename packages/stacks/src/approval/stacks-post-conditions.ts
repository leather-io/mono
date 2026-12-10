import {
  type AddressWire,
  type AssetWire,
  FungibleConditionCode,
  NonFungibleConditionCode,
  PostConditionMode,
  PostConditionPrincipalId,
  type PostConditionPrincipalWire,
  PostConditionType,
  type PostConditionWire,
  PoxConditionCode,
  addressToString,
} from '@stacks/transactions';

import { assertUnreachable } from '@leather.io/utils';

import {
  findClarityValueProblem,
  isClarityContractName,
  isClarityName,
  toStacksApprovalClarityValue,
} from './stacks-clarity-display';
import type {
  StacksApprovalAsset,
  StacksApprovalBound,
  StacksApprovalFungibleCondition,
  StacksApprovalNonFungibleCondition,
  StacksApprovalParty,
  StacksApprovalPostCondition,
  StacksApprovalPoxCondition,
  StacksApprovalPrincipal,
  StacksPostConditionLevel,
} from './stacks-transaction-reading.types';

const postConditionLevels: Record<PostConditionMode, StacksPostConditionLevel> = {
  [PostConditionMode.Deny]: 'strict',
  [PostConditionMode.Originator]: 'account-only',
  [PostConditionMode.Allow]: 'unrestricted',
};

const fungibleConditions: Record<FungibleConditionCode, StacksApprovalFungibleCondition> = {
  [FungibleConditionCode.Equal]: 'equal',
  [FungibleConditionCode.Greater]: 'greater',
  [FungibleConditionCode.GreaterEqual]: 'greater-or-equal',
  [FungibleConditionCode.Less]: 'less',
  [FungibleConditionCode.LessEqual]: 'less-or-equal',
};

const nonFungibleConditions: Record<NonFungibleConditionCode, StacksApprovalNonFungibleCondition> =
  {
    [NonFungibleConditionCode.Sends]: 'sends',
    [NonFungibleConditionCode.DoesNotSend]: 'does-not-send',
    [NonFungibleConditionCode.MaybeSent]: 'may-send',
  };

const poxConditions: Record<PoxConditionCode, StacksApprovalPoxCondition> = {
  [PoxConditionCode.WillNotPerform]: 'will-not-perform',
  [PoxConditionCode.MayPerform]: 'may-perform',
  [PoxConditionCode.WillPerform]: 'will-perform',
};

const fungibleBounds: Record<FungibleConditionCode, StacksApprovalBound> = {
  [FungibleConditionCode.Equal]: 'exact',
  [FungibleConditionCode.Less]: 'at-most',
  [FungibleConditionCode.LessEqual]: 'at-most',
  [FungibleConditionCode.Greater]: 'unbounded',
  [FungibleConditionCode.GreaterEqual]: 'unbounded',
};

const nonFungibleBounds: Record<NonFungibleConditionCode, StacksApprovalBound> = {
  [NonFungibleConditionCode.Sends]: 'exact',
  [NonFungibleConditionCode.DoesNotSend]: 'at-most',
  [NonFungibleConditionCode.MaybeSent]: 'unbounded',
};

const poxBounds: Record<PoxConditionCode, StacksApprovalBound> = {
  [PoxConditionCode.WillPerform]: 'exact',
  [PoxConditionCode.WillNotPerform]: 'at-most',
  [PoxConditionCode.MayPerform]: 'unbounded',
};

export function toStacksPostConditionLevel(mode: PostConditionMode) {
  return postConditionLevels[mode];
}

const maxStacksAddressVersion = 31;

export function toAddressString(address: AddressWire) {
  const version: number = address.version;
  if (version > maxStacksAddressVersion) return null;
  try {
    return addressToString(address);
  } catch {
    return null;
  }
}

type StacksPostConditionProblem = 'invalid-name' | 'invalid-address' | 'invalid-clarity-value';

type Converted<T> = { ok: true; value: T } | { ok: false; reason: StacksPostConditionProblem };

function converted<T>(value: T): Converted<T> {
  return { ok: true, value };
}

function problem<T>(reason: StacksPostConditionProblem): Converted<T> {
  return { ok: false, reason };
}

interface ApprovalPrincipalWithParty {
  principal: StacksApprovalPrincipal;
  party: StacksApprovalParty;
}

function toApprovalPrincipal(
  principal: PostConditionPrincipalWire,
  sender: string
): Converted<ApprovalPrincipalWithParty> {
  switch (principal.prefix) {
    case PostConditionPrincipalId.Origin:
      return converted({ principal: { kind: 'origin' }, party: 'sender' });
    case PostConditionPrincipalId.Standard: {
      const address = toAddressString(principal.address);
      if (!address) return problem('invalid-address');
      return converted({
        principal: { kind: 'standard', address },
        party: address === sender ? 'sender' : 'other',
      });
    }
    case PostConditionPrincipalId.Contract: {
      const address = toAddressString(principal.address);
      if (!address) return problem('invalid-address');
      if (!isClarityContractName(principal.contractName.content)) return problem('invalid-name');
      return converted({
        principal: { kind: 'contract', address, contractName: principal.contractName.content },
        party: 'other',
      });
    }
    default:
      return assertUnreachable(principal);
  }
}

function toApprovalAsset(asset: AssetWire): Converted<StacksApprovalAsset> {
  const contractAddress = toAddressString(asset.address);
  if (!contractAddress) return problem('invalid-address');
  if (!isClarityContractName(asset.contractName.content)) return problem('invalid-name');
  if (!isClarityName(asset.assetName.content)) return problem('invalid-name');
  return converted({
    contractAddress,
    contractName: asset.contractName.content,
    assetName: asset.assetName.content,
  });
}

function toApprovalPostCondition(
  postCondition: PostConditionWire,
  { principal, party }: ApprovalPrincipalWithParty
): Converted<StacksApprovalPostCondition> {
  switch (postCondition.conditionType) {
    case PostConditionType.STX:
      return converted({
        kind: 'stx',
        party,
        principal,
        condition: fungibleConditions[postCondition.conditionCode],
        bound: fungibleBounds[postCondition.conditionCode],
        amount: postCondition.amount,
      });
    case PostConditionType.Fungible: {
      const asset = toApprovalAsset(postCondition.asset);
      if (!asset.ok) return asset;
      return converted({
        kind: 'fungible',
        party,
        principal,
        condition: fungibleConditions[postCondition.conditionCode],
        bound: fungibleBounds[postCondition.conditionCode],
        amount: postCondition.amount,
        asset: asset.value,
      });
    }
    case PostConditionType.NonFungible: {
      const asset = toApprovalAsset(postCondition.asset);
      if (!asset.ok) return asset;
      const assetIdProblem = findClarityValueProblem(postCondition.assetName);
      if (assetIdProblem) return problem(assetIdProblem);
      return converted({
        kind: 'non-fungible',
        party,
        principal,
        condition: nonFungibleConditions[postCondition.conditionCode],
        bound: nonFungibleBounds[postCondition.conditionCode],
        asset: asset.value,
        assetId: toStacksApprovalClarityValue(postCondition.assetName),
      });
    }
    case PostConditionType.Staking:
      return converted({
        kind: 'staking',
        party,
        principal,
        condition: fungibleConditions[postCondition.conditionCode],
        bound: fungibleBounds[postCondition.conditionCode],
        amount: postCondition.amount,
      });
    case PostConditionType.PoX:
      return converted({
        kind: 'pox',
        party,
        principal,
        condition: poxConditions[postCondition.conditionCode],
        bound: poxBounds[postCondition.conditionCode],
      });
    default:
      return assertUnreachable(postCondition);
  }
}

export function toStacksApprovalPostCondition(
  postCondition: PostConditionWire,
  sender: string
): Converted<StacksApprovalPostCondition> {
  const principal = toApprovalPrincipal(postCondition.principal, sender);
  if (!principal.ok) return principal;
  return toApprovalPostCondition(postCondition, principal.value);
}
