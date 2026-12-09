import { displayOrigin } from './approval-format';
import type {
  ApprovalBlockReason,
  ApprovalRequester,
  ApprovalRequesterView,
} from './approval.types';

export function toApprovalRequesterView(requester: ApprovalRequester): ApprovalRequesterView {
  if (requester.source === 'internal') return requester;
  const { origin, frameOrigin, connection } = requester;
  if (frameOrigin === undefined)
    return { source: 'external', origin: displayOrigin(origin), connection };
  return {
    source: 'external',
    origin: displayOrigin(origin),
    frameOrigin: displayOrigin(frameOrigin),
    connection,
  };
}

export function getRequesterBlockReasons(requester: ApprovalRequesterView) {
  const reasons: ApprovalBlockReason[] = [];
  if (requester.source === 'internal') return reasons;
  const hasInvalidOrigin = !requester.origin.ok || requester.frameOrigin?.ok === false;
  if (hasInvalidOrigin) reasons.push('invalid-requester-origin');
  if (requester.connection !== 'connected') reasons.push('requester-not-connected');
  return reasons;
}
