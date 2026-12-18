import { displayOrigin } from './approval-format';
import type {
  ApprovalRequester,
  ApprovalRequesterBlockReason,
  ApprovalRequesterView,
  ApprovalRequesterWarningReason,
} from './approval.types';

export function toApprovalRequesterView(requester: ApprovalRequester): ApprovalRequesterView {
  if (requester.source === 'internal') return { source: 'internal' };
  const { origin, frameOrigin, connection } = requester;
  const view: ApprovalRequesterView = {
    source: 'external',
    origin: displayOrigin(origin),
    connection,
  };
  if (frameOrigin !== undefined) view.frameOrigin = displayOrigin(frameOrigin);
  if (requester.flagged === true) view.flagged = true;
  return view;
}

export function getRequesterBlockReasons(requester: ApprovalRequesterView, needsConnection = true) {
  const reasons: ApprovalRequesterBlockReason[] = [];
  if (requester.source === 'internal') return reasons;
  const hasInvalidOrigin = !requester.origin.ok || requester.frameOrigin?.ok === false;
  if (hasInvalidOrigin) reasons.push('invalid-requester-origin');
  if (requester.flagged) reasons.push('flagged-requester');
  if (needsConnection && requester.connection !== 'connected')
    reasons.push('requester-not-connected');
  return reasons;
}

export function getRequesterWarningReasons(requester: ApprovalRequesterView) {
  const reasons: ApprovalRequesterWarningReason[] = [];
  if (requester.source === 'internal') return reasons;
  const { origin, frameOrigin } = requester;
  if (origin.ok && frameOrigin?.ok && frameOrigin.origin !== origin.origin)
    reasons.push('embedded-requester');
  return reasons;
}
