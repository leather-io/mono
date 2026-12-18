import {
  PostConditionMode,
  PostConditionPrincipalId,
  PostConditionType,
  type PostConditionWire,
  postConditionToWire,
} from '@stacks/transactions';
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';

import {
  accountAddresses,
  badClarityNameArbitrary,
  badClarityValueArbitrary,
  badContractNameArbitrary,
  postConditionArbitrary,
} from './stacks-approval-generators.test-utils';
import {
  toStacksApprovalPostCondition,
  toStacksPostConditionLevel,
} from './stacks-post-conditions';

const sender = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';

function convert(wire: PostConditionWire) {
  const result = toStacksApprovalPostCondition(wire, sender);
  return result.ok ? result.value : result.reason;
}

describe(toStacksPostConditionLevel.name, () => {
  test('reads deny as strict, originator as account-only and allow as unrestricted', () => {
    expect(toStacksPostConditionLevel(PostConditionMode.Deny)).toEqual('strict');
    expect(toStacksPostConditionLevel(PostConditionMode.Originator)).toEqual('account-only');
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
});

describe('properties of generated post conditions', () => {
  const [account = '', otherAccount = ''] = accountAddresses.mainnet;
  const versionAboveStacksRange = 31 + 1;
  const maxNameBytes = 128;
  const cases = postConditionArbitrary('mainnet', account);
  const badContractName = badContractNameArbitrary.filter(name => !/[.:]/.test(name));
  const badAssetName = badClarityNameArbitrary.filter(
    name => !/[.:]/.test(name) && new TextEncoder().encode(name).length <= maxNameBytes
  );
  const amount = { condition: 'eq' as const, amount: 1n };

  interface BadCase {
    wire: PostConditionWire;
    reason: string;
  }

  function fungible(asset: `${string}.${string}::${string}`) {
    return postConditionToWire({ type: 'ft-postcondition', address: account, asset, ...amount });
  }

  const badCases: fc.Arbitrary<BadCase> = fc.oneof(
    badContractName.map(name => ({
      wire: postConditionToWire({
        type: 'stx-postcondition',
        address: `${otherAccount}.${name}`,
        ...amount,
      }),
      reason: 'invalid-name',
    })),
    badContractName.map(name => ({
      wire: fungible(`${otherAccount}.${name}::token`),
      reason: 'invalid-name',
    })),
    badAssetName.map(name => ({
      wire: fungible(`${otherAccount}.token::${name}`),
      reason: 'invalid-name',
    })),
    badClarityValueArbitrary.map(({ value, problem }) => ({
      wire: postConditionToWire({
        type: 'nft-postcondition',
        address: account,
        condition: 'sent',
        asset: `${otherAccount}.token::nft`,
        assetId: value,
      }),
      reason: problem,
    })),
    cases.map(({ postCondition }) => {
      const wire = postConditionToWire(postCondition);
      if (wire.principal.prefix === PostConditionPrincipalId.Origin)
        return {
          wire: fungible(`${otherAccount}.${'a'.repeat(41)}::token`),
          reason: 'invalid-name',
        };
      const address = { ...wire.principal.address, version: versionAboveStacksRange };
      return {
        wire: { ...wire, principal: { ...wire.principal, address } },
        reason: 'invalid-address',
      };
    }),
    cases.map(({ postCondition }) => {
      const wire = postConditionToWire(postCondition);
      if (
        wire.conditionType !== PostConditionType.Fungible &&
        wire.conditionType !== PostConditionType.NonFungible
      )
        return {
          wire: fungible(`${otherAccount}.${'a'.repeat(41)}::token`),
          reason: 'invalid-name',
        };
      const address = { ...wire.asset.address, version: versionAboveStacksRange };
      return { wire: { ...wire, asset: { ...wire.asset, address } }, reason: 'invalid-address' };
    })
  );

  test('shows exactly the party, principal, condition, bound, amount and asset the condition was built with', () => {
    fc.assert(
      fc.property(cases, ({ postCondition, shown }) => {
        expect(toStacksApprovalPostCondition(postConditionToWire(postCondition), account)).toEqual({
          ok: true,
          value: shown,
        });
      }),
      { numRuns: 150 }
    );
  });

  test('refuses a bad name, address or asset id with the reason for it', () => {
    fc.assert(
      fc.property(badCases, ({ wire, reason }) => {
        expect(toStacksApprovalPostCondition(wire, account)).toEqual({ ok: false, reason });
      }),
      { numRuns: 100 }
    );
  });
});
