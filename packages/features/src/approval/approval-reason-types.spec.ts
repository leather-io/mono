import { describe, expectTypeOf, test } from 'vitest';

import type { AddAccountBlockReason, AddAccountWarningReason } from './add-account-approval.types';
import type {
  ApprovalBlockReason,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalWarningReason,
} from './approval.types';
import type {
  BitcoinMessageBlockReason,
  BitcoinMessageWarningReason,
} from './bitcoin/bitcoin-message-approval.types';
import type { BitcoinProposalBlockReason } from './bitcoin/bitcoin-proposal-approval.types';
import type {
  BitcoinApprovalBlockReason,
  BitcoinApprovalWarningReason,
  BitcoinPsbtApproval,
} from './bitcoin/bitcoin-psbt-approval.types';
import type { ConnectBlockReason } from './connect-approval.types';
import type {
  StacksMessageBlockReason,
  StacksMessageWarningReason,
} from './stacks/stacks-message-approval.types';
import type { StacksProposalBlockReason } from './stacks/stacks-proposal-approval.types';
import type {
  StacksApprovalBlockReason,
  StacksApprovalWarningReason,
  StacksTransactionApproval,
} from './stacks/stacks-transaction-approval.types';

type BlockedReasons<TState> = TState extends { status: 'blocked'; reasons: infer TReasons }
  ? TReasons
  : never;

type WarnedReasons<TState> = TState extends { status: 'warned'; reasons: infer TReasons }
  ? TReasons
  : never;

describe('approval reason types', () => {
  test('a stacks-only reason is not a bitcoin reason', () => {
    expectTypeOf<'sender-mismatch'>().not.toMatchTypeOf<BitcoinApprovalBlockReason>();
    expectTypeOf<'signer-out-of-order'>().not.toMatchTypeOf<BitcoinApprovalBlockReason>();
    expectTypeOf<'insufficient-balance'>().not.toMatchTypeOf<BitcoinApprovalBlockReason>();
    expectTypeOf<'unprotected-staking'>().not.toMatchTypeOf<BitcoinApprovalWarningReason>();
  });

  test('a bitcoin-only reason is not a stacks reason', () => {
    expectTypeOf<'nothing-to-sign'>().not.toMatchTypeOf<StacksApprovalBlockReason>();
    expectTypeOf<'account-mismatch'>().not.toMatchTypeOf<StacksApprovalBlockReason>();
    expectTypeOf<'sighash-single'>().not.toMatchTypeOf<StacksApprovalWarningReason>();
  });

  test('a reason that both chains use belongs to both', () => {
    type SharedBlockReason = ApprovalRequesterBlockReason | 'network-mismatch';
    type SharedWarningReason = ApprovalRequesterWarningReason | 'high-fee';
    expectTypeOf<SharedBlockReason>().toMatchTypeOf<BitcoinApprovalBlockReason>();
    expectTypeOf<SharedBlockReason>().toMatchTypeOf<StacksApprovalBlockReason>();
    expectTypeOf<SharedWarningReason>().toMatchTypeOf<BitcoinApprovalWarningReason>();
    expectTypeOf<SharedWarningReason>().toMatchTypeOf<StacksApprovalWarningReason>();
  });

  test('the models together use every ranked reason', () => {
    expectTypeOf<
      | BitcoinApprovalBlockReason
      | StacksApprovalBlockReason
      | BitcoinMessageBlockReason
      | StacksMessageBlockReason
      | AddAccountBlockReason
      | BitcoinProposalBlockReason
      | StacksProposalBlockReason
      | ConnectBlockReason
    >().toEqualTypeOf<ApprovalBlockReason>();
    expectTypeOf<
      | BitcoinApprovalWarningReason
      | StacksApprovalWarningReason
      | BitcoinMessageWarningReason
      | StacksMessageWarningReason
      | AddAccountWarningReason
    >().toEqualTypeOf<ApprovalWarningReason>();
  });

  test('a message reason is not a transaction reason', () => {
    expectTypeOf<'message-too-large'>().not.toMatchTypeOf<BitcoinApprovalBlockReason>();
    expectTypeOf<'invalid-message-domain'>().not.toMatchTypeOf<StacksApprovalBlockReason>();
    expectTypeOf<'invalid-message-domain'>().not.toMatchTypeOf<BitcoinMessageBlockReason>();
    expectTypeOf<'missing-payment-key'>().not.toMatchTypeOf<StacksMessageBlockReason>();
  });

  test('an approval lists only the reasons of its chain', () => {
    expectTypeOf<BlockedReasons<BitcoinPsbtApproval['state']>>().toEqualTypeOf<
      BitcoinApprovalBlockReason[]
    >();
    expectTypeOf<WarnedReasons<BitcoinPsbtApproval['state']>>().toEqualTypeOf<
      BitcoinApprovalWarningReason[]
    >();
    expectTypeOf<BlockedReasons<StacksTransactionApproval['state']>>().toEqualTypeOf<
      StacksApprovalBlockReason[]
    >();
    expectTypeOf<WarnedReasons<StacksTransactionApproval['state']>>().toEqualTypeOf<
      StacksApprovalWarningReason[]
    >();
  });
});
