import { omit } from 'remeda';

import { hasVisibleCharacter } from './approval-format.shared';
import { readHighlightedCharacters } from './approval-text.utils.shared';

interface ApprovalHoldConfirmation {
  mode: 'hold';
  holdLabel: string;
}

interface ApprovalAcknowledgement {
  requestKey: string;
  statement: string;
}

interface ApprovalAcknowledgeConfirmation {
  mode: 'acknowledge';
  statement: string;
  acknowledged?: ApprovalAcknowledgement;
  onAcknowledgedChange(acknowledged: ApprovalAcknowledgement | undefined): void;
}

interface ApprovalRetypeEntry {
  typed: string;
  requestKey: string;
  value: string;
  start: number;
  length: number;
}

export interface ApprovalRetypeConfirmation {
  mode: 'retype';
  prompt: string;
  value: string;
  start: number;
  length: number;
  entry?: ApprovalRetypeEntry;
  onEntryChange(entry: ApprovalRetypeEntry): void;
}

export type ApprovalConfirmation =
  | ApprovalHoldConfirmation
  | ApprovalAcknowledgeConfirmation
  | ApprovalRetypeConfirmation;

export type ApprovalPrimaryIntent = 'default' | 'danger';

export const approvalReviewTimeMs = 600;

export function isPressQuiet(lastAt: number | undefined, now: number) {
  return lastAt === undefined || now - lastAt >= approvalReviewTimeMs;
}
export const guardStartOpacity = 0.55;
export const holdDurationMs = 1200;
export const holdDoneResetMs = 1600;
const reducedMotionHoldSteps = 4;
export const unavailableCheckLabel = 'This check is unavailable';
export const retypeMismatchLabel = 'These don’t match the highlighted characters.';
const noHoldLabel = 'Hold to confirm';
const nothingTyped = '';

export function removeWhiteSpace(value: string) {
  return value.replace(/\s/g, '');
}

export function readRetypeExpected({ value, start, length }: ApprovalRetypeConfirmation) {
  return readHighlightedCharacters(value, start, length);
}

export function readRetypeTyped(
  { value, start, length, entry }: ApprovalRetypeConfirmation,
  requestKey: string
) {
  if (!entry || entry.requestKey !== requestKey) return nothingTyped;
  const isForThisRange = entry.value === value && entry.start === start && entry.length === length;
  return isForThisRange ? entry.typed : nothingTyped;
}

export function isAcknowledged(
  { statement, acknowledged }: ApprovalAcknowledgeConfirmation,
  requestKey: string
) {
  if (!hasVisibleCharacter(statement) || !acknowledged) return false;
  return acknowledged.requestKey === requestKey && acknowledged.statement === statement;
}

export function isUsableRequestKey(requestKey: unknown) {
  return typeof requestKey === 'string' && hasVisibleCharacter(requestKey);
}

export function readShownConfirmation(confirmation?: ApprovalConfirmation) {
  if (confirmation?.mode === 'acknowledge')
    return omit(confirmation, ['acknowledged', 'onAcknowledgedChange']);
  if (confirmation?.mode === 'retype') return omit(confirmation, ['entry', 'onEntryChange']);
  return confirmation;
}

function isConfirmationAvailable(confirmation?: ApprovalConfirmation) {
  if (confirmation?.mode === 'acknowledge') return hasVisibleCharacter(confirmation.statement);
  if (confirmation?.mode === 'retype') return readRetypeExpected(confirmation) !== undefined;
  return true;
}

function isConfirmationMet(requestKey: string, confirmation?: ApprovalConfirmation) {
  if (confirmation?.mode === 'acknowledge') return isAcknowledged(confirmation, requestKey);
  if (confirmation?.mode === 'retype') {
    const expected = readRetypeExpected(confirmation);
    const typed = removeWhiteSpace(readRetypeTyped(confirmation, requestKey));
    return expected !== undefined && typed === expected;
  }
  return true;
}

interface ApprovalGateInput {
  requestKey: string;
  blockedReason?: string;
  isPrimaryDisabled?: boolean;
  isBusy?: boolean;
  confirmation?: ApprovalConfirmation;
}

export function deriveApprovalGate({
  requestKey,
  blockedReason,
  isPrimaryDisabled,
  isBusy,
  confirmation,
}: ApprovalGateInput) {
  const isBlocked = blockedReason !== undefined;
  const hasRequestKey = isUsableRequestKey(requestKey);
  const isAwaitingConfirmation = !isBlocked && !isConfirmationMet(requestKey, confirmation);
  const isDisabled =
    isBlocked || !hasRequestKey || Boolean(isPrimaryDisabled) || isAwaitingConfirmation;
  return {
    isBlocked,
    isDisabled,
    isCheckUnavailable: !isBlocked && (!hasRequestKey || !isConfirmationAvailable(confirmation)),
    canConfirm: !isDisabled && !isBusy,
  };
}

export function holdFillScale(progress: number, isReducedMotion: boolean) {
  return isReducedMotion
    ? Math.floor(progress * reducedMotionHoldSteps) / reducedMotionHoldSteps
    : progress;
}

export function readHoldLabel(holdLabel: string) {
  return hasVisibleCharacter(holdLabel) ? holdLabel : noHoldLabel;
}

export function holdState(isHolding: boolean, isDone: boolean) {
  if (isDone) return 'done';
  return isHolding ? 'holding' : 'idle';
}
