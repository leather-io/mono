import {
  getRequesterBlockReasons,
  getRequesterWarningReasons,
  toApprovalRequesterView,
} from './approval-requester';
import { resolveApprovalState } from './approval-state';
import type {
  ApprovalBase,
  ApprovalBlockReason,
  ApprovalContextBase,
  ApprovalRequester,
  ApprovalRequesterBlockReason,
  ApprovalRequesterWarningReason,
  ApprovalResult,
  ApprovalState,
  ApprovalWarningReason,
} from './approval.types';

interface ApprovalModelTypes {
  context: ApprovalContextBase;
  extras: object;
  signable: unknown;
  approval: unknown;
  failure: string;
  blockReason: ApprovalBlockReason;
  warningReason: ApprovalWarningReason;
}

type ShownBlockReason<TModel extends ApprovalModelTypes> =
  | TModel['blockReason']
  | ApprovalRequesterBlockReason;

type ShownWarningReason<TModel extends ApprovalModelTypes> =
  | TModel['warningReason']
  | ApprovalRequesterWarningReason;

export type ApprovalShownContext<TModel extends ApprovalModelTypes> = ApprovalContextBase &
  TModel['extras'];

export interface ApprovalFindings<TModel extends ApprovalModelTypes> {
  blockReasons: TModel['blockReason'][];
  warningReasons: TModel['warningReason'][];
  signable: TModel['signable'] | null;
  toApproval(
    base: ApprovalBase<TModel['signable'], ShownBlockReason<TModel>, ShownWarningReason<TModel>>
  ): TModel['approval'];
}

export type ApprovalDerivation<TModel extends ApprovalModelTypes> =
  | { ok: true; findings: ApprovalFindings<TModel> }
  | { ok: false; reason: TModel['failure'] };

function copyRequester(requester: ApprovalRequester): ApprovalRequester {
  if (requester.source === 'internal') return { source: 'internal' };
  const { origin, frameOrigin, connection } = requester;
  const copy: ApprovalRequester = { source: 'external', origin, connection };
  if (frameOrigin !== undefined) copy.frameOrigin = frameOrigin;
  if (requester.flagged === true) copy.flagged = true;
  return copy;
}

function copyContext({
  requester,
  signingAccount,
  network,
}: ApprovalContextBase): ApprovalContextBase {
  const { address, index, signer } = signingAccount;
  const { id, name, mode } = network;
  return {
    requester: copyRequester(requester),
    signingAccount: { address, index, signer },
    network: { id, name, mode },
  };
}

function toSignableState<
  TSignable,
  TBlockReason extends ApprovalBlockReason,
  TWarningReason extends ApprovalWarningReason,
>(
  state: ApprovalState<TSignable | null, TBlockReason, TWarningReason>
): ApprovalState<TSignable, TBlockReason, TWarningReason> | null {
  if (state.status === 'blocked') return state;
  const { signable } = state;
  if (signable === null || signable === undefined) return null;
  return { ...state, signable };
}

interface ApprovalFlowOptions {
  needsConnection: boolean;
}

const defaultFlowOptions: ApprovalFlowOptions = { needsConnection: true };

export function createApproval<TModel extends ApprovalModelTypes>(
  context: TModel['context'],
  copyExtras: (context: TModel['context']) => TModel['extras'],
  derive: (shown: ApprovalShownContext<TModel>) => ApprovalDerivation<TModel>,
  { needsConnection }: ApprovalFlowOptions = defaultFlowOptions
): ApprovalResult<TModel['approval'], TModel['failure']> {
  try {
    const base = copyContext(context);
    const shown = { ...copyExtras(context), ...base };
    const derived = derive(shown);
    if (!derived.ok) return derived;
    const { findings } = derived;
    const requester = toApprovalRequesterView(base.requester);
    const state = toSignableState(
      resolveApprovalState({
        blockReasons: [
          ...findings.blockReasons,
          ...getRequesterBlockReasons(requester, needsConnection),
        ],
        warningReasons: [...getRequesterWarningReasons(requester), ...findings.warningReasons],
        noteReasons: [],
        signable: findings.signable,
      })
    );
    if (!state) return { ok: false, reason: 'internal-error' };
    const { signingAccount, network } = base;
    return {
      ok: true,
      approval: findings.toApproval({ requester, signingAccount, network, state }),
    };
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
