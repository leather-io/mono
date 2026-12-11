import {
  FungibleConditionCode,
  PostConditionMode,
  PostConditionPrincipalId,
  PostConditionType,
  type PostConditionWire,
  StacksWireType,
  postConditionToWire,
  stringAsciiCV,
  stringUtf8CV,
  uintCV,
} from '@stacks/transactions';
import { describe, expect, test } from 'vitest';

import {
  toStacksApprovalPostCondition,
  toStacksPostConditionLevel,
} from './stacks-post-conditions';

const sender = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const otherAccount = 'SP3TB3AJ0XMZ9S6CGY2CQ6R06H1Z6DJQ1SH15ZP2H';
const tokenContract = 'SP2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3ZW1QF4N.token';
const versionAboveStacksRange = 31 + 1;

function convert(wire: PostConditionWire) {
  const result = toStacksApprovalPostCondition(wire, sender);
  return result.ok ? result.value : result.reason;
}

describe(toStacksPostConditionLevel.name, () => {
  test('reads deny as strict', () => {
    expect(toStacksPostConditionLevel(PostConditionMode.Deny)).toEqual('strict');
  });

  test('reads originator as account-only', () => {
    expect(toStacksPostConditionLevel(PostConditionMode.Originator)).toEqual('account-only');
  });

  test('reads allow as unrestricted', () => {
    expect(toStacksPostConditionLevel(PostConditionMode.Allow)).toEqual('unrestricted');
  });
});

describe(toStacksApprovalPostCondition.name, () => {
  test('maps an STX post condition on the sender', () => {
    const wire = postConditionToWire({
      type: 'stx-postcondition',
      address: sender,
      condition: 'lte',
      amount: 1000n,
    });
    expect(convert(wire)).toEqual({
      kind: 'stx',
      party: 'sender',
      principal: { kind: 'standard', address: sender },
      condition: 'less-or-equal',
      bound: 'at-most',
      amount: 1000n,
    });
  });

  test('maps the origin principal as the sender', () => {
    expect(
      convert({
        type: StacksWireType.PostCondition,
        conditionType: PostConditionType.STX,
        principal: { type: StacksWireType.Principal, prefix: PostConditionPrincipalId.Origin },
        conditionCode: FungibleConditionCode.Equal,
        amount: 5n,
      })
    ).toEqual({
      kind: 'stx',
      party: 'sender',
      principal: { kind: 'origin' },
      condition: 'equal',
      bound: 'exact',
      amount: 5n,
    });
  });

  test('maps a fungible post condition on another account', () => {
    const wire = postConditionToWire({
      type: 'ft-postcondition',
      address: otherAccount,
      condition: 'gte',
      asset: `${tokenContract}::token`,
      amount: 42n,
    });
    expect(convert(wire)).toEqual({
      kind: 'fungible',
      party: 'other',
      principal: { kind: 'standard', address: otherAccount },
      condition: 'greater-or-equal',
      bound: 'unbounded',
      amount: 42n,
      asset: {
        contractAddress: 'SP2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3ZW1QF4N',
        contractName: 'token',
        assetName: 'token',
      },
    });
  });

  test('maps a non-fungible post condition on a contract', () => {
    const wire = postConditionToWire({
      type: 'nft-postcondition',
      address: tokenContract,
      condition: 'sent',
      asset: `${tokenContract}::nft`,
      assetId: uintCV(7),
    });
    expect(convert(wire)).toEqual({
      kind: 'non-fungible',
      party: 'other',
      principal: {
        kind: 'contract',
        address: 'SP2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3ZW1QF4N',
        contractName: 'token',
      },
      condition: 'sends',
      bound: 'exact',
      asset: {
        contractAddress: 'SP2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3ZW1QF4N',
        contractName: 'token',
        assetName: 'nft',
      },
      assetId: { type: 'uint', display: 'u7' },
    });
  });

  test('maps a staking post condition', () => {
    const wire = postConditionToWire({
      type: 'staking-postcondition',
      address: sender,
      condition: 'eq',
      amount: 5000n,
    });
    expect(convert(wire)).toEqual({
      kind: 'staking',
      party: 'sender',
      principal: { kind: 'standard', address: sender },
      condition: 'equal',
      bound: 'exact',
      amount: 5000n,
    });
  });

  test('maps a PoX post condition', () => {
    const wire = postConditionToWire({
      type: 'pox-postcondition',
      address: sender,
      condition: 'will-not-perform',
    });
    expect(convert(wire)).toEqual({
      kind: 'pox',
      party: 'sender',
      principal: { kind: 'standard', address: sender },
      condition: 'will-not-perform',
      bound: 'at-most',
    });
  });

  test.each<[string, 'gt' | 'gte' | 'lt' | 'lte' | 'eq', string]>([
    ['greater', 'gt', 'unbounded'],
    ['greater-or-equal', 'gte', 'unbounded'],
    ['less', 'lt', 'at-most'],
    ['less-or-equal', 'lte', 'at-most'],
    ['equal', 'eq', 'exact'],
  ])('bounds a %s STX condition as %s', (_label, condition, bound) => {
    const wire = postConditionToWire({
      type: 'stx-postcondition',
      address: sender,
      condition,
      amount: 1n,
    });
    expect(convert(wire)).toMatchObject({ bound });
  });

  test.each<['sent' | 'not-sent' | 'maybe-sent', string]>([
    ['sent', 'exact'],
    ['not-sent', 'at-most'],
    ['maybe-sent', 'unbounded'],
  ])('bounds a %s non-fungible condition as %s', (condition, bound) => {
    const wire = postConditionToWire({
      type: 'nft-postcondition',
      address: sender,
      condition,
      asset: `${tokenContract}::nft`,
      assetId: uintCV(1),
    });
    expect(convert(wire)).toMatchObject({ bound });
  });

  test('displays a non-fungible asset id with escapes', () => {
    const wire = postConditionToWire({
      type: 'nft-postcondition',
      address: sender,
      condition: 'sent',
      asset: `${tokenContract}::nft`,
      assetId: stringUtf8CV('a\u{202e}b'),
    });
    expect(convert(wire)).toMatchObject({
      assetId: { type: 'utf8', display: 'u"a\\u{202e}b"' },
    });
  });

  test('returns invalid-name when the asset name is not a Clarity name', () => {
    const wire = postConditionToWire({
      type: 'ft-postcondition',
      address: sender,
      condition: 'eq',
      asset: `${tokenContract}::bad\u{202e}name`,
      amount: 1n,
    });
    expect(convert(wire)).toEqual('invalid-name');
  });

  test('returns invalid-name when the principal contract name is not a Clarity contract name', () => {
    const wire = postConditionToWire({
      type: 'stx-postcondition',
      address: 'SP2VCQJGH7PHP2DJK7Z0V48AGBHQAW3R3ZW1QF4N.bad\u{202e}name',
      condition: 'eq',
      amount: 1n,
    });
    expect(convert(wire)).toEqual('invalid-name');
  });

  test('bounds a PoX may-perform condition as unbounded', () => {
    const wire = postConditionToWire({
      type: 'pox-postcondition',
      address: sender,
      condition: 'may-perform',
    });
    expect(convert(wire)).toMatchObject({ party: 'sender', bound: 'unbounded' });
  });

  test('puts a contract at the sender address on another party', () => {
    const wire = postConditionToWire({
      type: 'stx-postcondition',
      address: `${sender}.pool`,
      condition: 'lte',
      amount: 1n,
    });
    expect(convert(wire)).toMatchObject({ party: 'other' });
  });

  test('puts the same key on another network on another party', () => {
    const wire = postConditionToWire({
      type: 'stx-postcondition',
      address: 'ST2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKQYAC0RQ',
      condition: 'gte',
      amount: 1n,
    });
    expect(convert(wire)).toMatchObject({ party: 'other' });
  });

  test('returns invalid-name for a principal contract name over 40 bytes', () => {
    const wire = postConditionToWire({
      type: 'stx-postcondition',
      address: `${otherAccount}.${'a'.repeat(41)}`,
      condition: 'eq',
      amount: 1n,
    });
    expect(convert(wire)).toEqual('invalid-name');
  });

  test('returns invalid-name for an asset contract name over 40 bytes', () => {
    const wire = postConditionToWire({
      type: 'ft-postcondition',
      address: sender,
      condition: 'eq',
      asset: `${otherAccount}.${'a'.repeat(41)}::token`,
      amount: 1n,
    });
    expect(convert(wire)).toEqual('invalid-name');
  });

  test('returns invalid-address for a principal address version above 31', () => {
    const wire = postConditionToWire({
      type: 'stx-postcondition',
      address: otherAccount,
      condition: 'eq',
      amount: 1n,
    });
    if (wire.principal.prefix !== PostConditionPrincipalId.Standard)
      throw new Error('Expected a standard principal');
    const address = { ...wire.principal.address, version: versionAboveStacksRange };
    expect(convert({ ...wire, principal: { ...wire.principal, address } })).toEqual(
      'invalid-address'
    );
  });

  test('returns invalid-address for an asset address version above 31', () => {
    const wire = postConditionToWire({
      type: 'ft-postcondition',
      address: sender,
      condition: 'eq',
      asset: `${tokenContract}::token`,
      amount: 1n,
    });
    if (wire.conditionType !== PostConditionType.Fungible)
      throw new Error('Expected a fungible post condition');
    const address = { ...wire.asset.address, version: versionAboveStacksRange };
    expect(convert({ ...wire, asset: { ...wire.asset, address } })).toEqual('invalid-address');
  });

  test('returns invalid-clarity-value for an asset id the node rejects', () => {
    const wire = postConditionToWire({
      type: 'nft-postcondition',
      address: sender,
      condition: 'sent',
      asset: `${tokenContract}::nft`,
      assetId: stringAsciiCV('a\u{1}b'),
    });
    expect(convert(wire)).toEqual('invalid-clarity-value');
  });
});
