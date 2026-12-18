import { describe, expect, test } from 'vitest';

import { approvalOf } from './approval-arbitraries.test-utils';
import type {
  ApprovalBase,
  ApprovalBlockReason,
  ApprovalContextBase,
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

export function describeApprovalContract<TContext extends ApprovalContextBase>(
  contract: ApprovalContractCase<TContext>
) {
  function stateOf(context: TContext) {
    return approvalOf(contract.approve(context)).state;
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

    test('carries nothing signable once blocked', () => {
      const state = stateOf(contract.otherAccountContext);
      expect(state.status).toEqual('blocked');
      expect('signable' in state).toEqual(false);
    });
  });
}
