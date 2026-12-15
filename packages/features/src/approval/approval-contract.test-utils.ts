import { describe, expect, test } from 'vitest';

import type {
  ApprovalBase,
  ApprovalBlockReason,
  ApprovalContextBase,
  ApprovalRequester,
  ApprovalResult,
} from './approval.types';

interface ApprovalContractCase<TContext extends ApprovalContextBase> {
  name: string;
  context: TContext;
  approve(context: TContext): ApprovalResult<ApprovalBase<unknown>, string>;
  otherAccountContext: TContext;
  otherAccountReason: ApprovalBlockReason;
  otherNetworkContext: TContext;
}

const notConnectedRequester: ApprovalRequester = {
  source: 'external',
  origin: 'https://app.example',
  connection: 'not-connected',
};

export function describeApprovalContract<TContext extends ApprovalContextBase>(
  contract: ApprovalContractCase<TContext>
) {
  function stateOf(context: TContext) {
    const result = contract.approve(context);
    if (!result.ok) throw new Error(`expected an approval, got ${result.reason}`);
    return result.approval.state;
  }

  function blockReasonsOf(context: TContext) {
    const state = stateOf(context);
    return state.status === 'blocked' ? state.reasons : [];
  }

  describe(`${contract.name} approval contract`, () => {
    test('blocks when the shown account is not the one that signs', () => {
      expect(blockReasonsOf(contract.context)).toEqual([]);
      expect(blockReasonsOf(contract.otherAccountContext)).toEqual([contract.otherAccountReason]);
    });

    test('blocks the wrong network', () => {
      expect(blockReasonsOf(contract.otherNetworkContext)).toContain('network-mismatch');
    });

    test('ranks a requester reason and a chain reason together', () => {
      const reasons = blockReasonsOf({
        ...contract.otherNetworkContext,
        requester: notConnectedRequester,
      });
      expect(reasons.slice(0, 2)).toEqual(['requester-not-connected', 'network-mismatch']);
    });

    test('carries nothing signable once blocked', () => {
      const state = stateOf(contract.otherAccountContext);
      expect(state.status).toEqual('blocked');
      expect('signable' in state).toEqual(false);
    });
  });
}
