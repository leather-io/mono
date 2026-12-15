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
  ApprovalResult,
  ApprovalState,
  ApprovalWarningReason,
} from './approval.types';

export interface ApprovalFindings<TSignable, TApproval> {
  blockReasons: ApprovalBlockReason[];
  warningReasons: ApprovalWarningReason[];
  signable: TSignable | null;
  toApproval(base: ApprovalBase<TSignable>): TApproval;
}

type ApprovalDerivation<TSignable, TApproval, TFailure> =
  | { ok: true; findings: ApprovalFindings<TSignable, TApproval> }
  | { ok: false; reason: TFailure };

function copyContext({
  requester,
  signingAccount,
  network,
}: ApprovalContextBase): ApprovalContextBase {
  const { address, index, signer } = signingAccount;
  const { id, name, mode } = network;
  return { requester, signingAccount: { address, index, signer }, network: { id, name, mode } };
}

function toSignableState<TSignable>(
  state: ApprovalState<TSignable | null>
): ApprovalState<TSignable> | null {
  if (state.status === 'blocked') return state;
  const { signable } = state;
  if (signable === null || signable === undefined) return null;
  return { ...state, signable };
}

export function createApproval<TSignable, TApproval, TFailure>(
  context: ApprovalContextBase,
  derive: (shown: ApprovalContextBase) => ApprovalDerivation<TSignable, TApproval, TFailure>
): ApprovalResult<TApproval, TFailure> {
  try {
    const shown = copyContext(context);
    const derived = derive(shown);
    if (!derived.ok) return derived;
    const { findings } = derived;
    const requester = toApprovalRequesterView(shown.requester);
    const state = toSignableState(
      resolveApprovalState({
        blockReasons: [...findings.blockReasons, ...getRequesterBlockReasons(requester)],
        warningReasons: [...getRequesterWarningReasons(requester), ...findings.warningReasons],
        noteReasons: [],
        signable: findings.signable,
      })
    );
    if (!state) return { ok: false, reason: 'internal-error' };
    const { signingAccount, network } = shown;
    return {
      ok: true,
      approval: findings.toApproval({ requester, signingAccount, network, state }),
    };
  } catch {
    return { ok: false, reason: 'internal-error' };
  }
}
