import {
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { css } from 'leather-styles/css';
import { Flex, styled } from 'leather-styles/jsx';

import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { Button, type ButtonProps } from '../button/button.web';
import { hasVisibleCharacter } from './approval-format.web';
import { readHighlightedCharacters } from './approval-highlighted-address.web';
import { useApprovalLaunching } from './approval-launch-state.web';
import { approvalInteractiveTrigger } from './approval-surface.web';
import { ApprovalSwitchRow } from './approval-switch-row.web';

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

interface ApprovalRetypeConfirmation {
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
const guardStartOpacity = 0.55;
const holdDurationMs = 1200;
const holdDoneResetMs = 1600;
const reducedMotionHoldSteps = 4;
const holdFillOpacity = 0.28;
const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const retypeInputWidth = '112px';
const footerActionMinWidth = '120px';
const footerActionMinHeight = '48px';
const footerActionRadius = '24px';
const unavailableCheckLabel = 'This check is unavailable';
const retypeMismatchLabel = 'These don’t match the highlighted characters.';
const noHoldLabel = 'Hold to confirm';
const nothingTyped = '';

const holdFill = css({
  transformOrigin: 'left center',
  _motionSafe: {
    '[data-hold-state=idle] &': {
      transition: 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1)',
    },
  },
});

export const approvalFooterActionStyle = {
  flexBasis: footerActionMinWidth,
  minHeight: footerActionMinHeight,
  borderRadius: footerActionRadius,
};

export const approvalFooterFullActionStyle = {
  minHeight: footerActionMinHeight,
  borderRadius: footerActionRadius,
};

export function ApprovalWrappingButton(props: ButtonProps) {
  return (
    <Button
      height="auto"
      maxWidth="100%"
      py="space.02"
      whiteSpace="normal"
      overflowWrap="anywhere"
      {...props}
    />
  );
}

function removeWhiteSpace(value: string) {
  return value.replace(/\s/g, '');
}

function readRetypeExpected({ value, start, length }: ApprovalRetypeConfirmation) {
  return readHighlightedCharacters(value, start, length);
}

function readRetypeTyped(
  { value, start, length, entry }: ApprovalRetypeConfirmation,
  requestKey: string
) {
  if (!entry || entry.requestKey !== requestKey) return nothingTyped;
  const isForThisRange = entry.value === value && entry.start === start && entry.length === length;
  return isForThisRange ? entry.typed : nothingTyped;
}

function isAcknowledged(
  { statement, acknowledged }: ApprovalAcknowledgeConfirmation,
  requestKey: string
) {
  if (!hasVisibleCharacter(statement) || !acknowledged) return false;
  return acknowledged.requestKey === requestKey && acknowledged.statement === statement;
}

function isUsableRequestKey(requestKey: unknown) {
  return typeof requestKey === 'string' && hasVisibleCharacter(requestKey);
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

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function readReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function readServerReducedMotion() {
  return false;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, readReducedMotion, readServerReducedMotion);
}

export function useApprovalReviewTime(reviewKey: string, canConfirm: boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  const isLaunching = useApprovalLaunching();
  const isEnabled = canConfirm && !isLaunching;
  const [armedKey, setArmedKey] = useState<string | undefined>();
  const [round, setRound] = useState(0);
  const firedRound = useRef<number | undefined>(undefined);
  const key = JSON.stringify([isEnabled, round, reviewKey]);
  useEffect(() => {
    setArmedKey(undefined);
    if (!isEnabled) return undefined;
    const button = ref.current;
    const animation =
      button && !readReducedMotion()
        ? button.animate([{ opacity: guardStartOpacity }, { opacity: 1 }], {
            duration: approvalReviewTimeMs,
            easing: 'ease-out',
          })
        : undefined;
    const timeout = window.setTimeout(() => setArmedKey(key), approvalReviewTimeMs);
    return () => {
      window.clearTimeout(timeout);
      animation?.cancel();
    };
  }, [key, isEnabled]);
  const isArmed = isEnabled && armedKey === key;
  return {
    ref,
    isArmed,
    fire(action: () => void) {
      if (!isArmed || firedRound.current === round) return false;
      firedRound.current = round;
      setRound(round + 1);
      action();
      return true;
    },
  };
}

function isActivationKey(event: KeyboardEvent<HTMLButtonElement>) {
  return event.key === 'Enter' || event.key === ' ';
}

export function useFreshKeyPress() {
  const hasFreshKeyDown = useRef(false);
  return {
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (!isActivationKey(event)) return;
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      hasFreshKeyDown.current = true;
    },
    onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
      if (!isActivationKey(event)) return;
      if (!hasFreshKeyDown.current) event.preventDefault();
      hasFreshKeyDown.current = false;
    },
    onBlur() {
      hasFreshKeyDown.current = false;
    },
  };
}

interface PrimaryButtonProps {
  label: string;
  intent: ApprovalPrimaryIntent;
  isDisabled: boolean;
  isBusy: boolean;
  isFullWidth: boolean;
  describedBy?: string;
  buttonRef: RefObject<HTMLButtonElement | null>;
  onClick(): boolean;
}

function TapPrimaryButton({
  label,
  intent,
  isDisabled,
  isBusy,
  isFullWidth,
  describedBy,
  buttonRef,
  onClick,
}: PrimaryButtonProps) {
  const keyPress = useFreshKeyPress();
  return (
    <ApprovalWrappingButton
      ref={buttonRef}
      size="lg"
      fullWidth={isFullWidth}
      flex={isFullWidth ? undefined : '1'}
      style={isFullWidth ? approvalFooterFullActionStyle : approvalFooterActionStyle}
      intent={intent}
      disabled={isDisabled}
      aria-busy={isBusy}
      aria-describedby={describedBy}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        keyPress.onKeyDown(event);
        if (event.key === 'Enter') event.preventDefault();
      }}
      onKeyUp={keyPress.onKeyUp}
      onBlur={keyPress.onBlur}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        onClick();
      }}
    >
      {label}
    </ApprovalWrappingButton>
  );
}

function holdFillScale(progress: number, isReducedMotion: boolean) {
  return isReducedMotion
    ? Math.floor(progress * reducedMotionHoldSteps) / reducedMotionHoldSteps
    : progress;
}

function readHoldLabel(holdLabel: string) {
  return hasVisibleCharacter(holdLabel) ? holdLabel : noHoldLabel;
}

function holdState(isHolding: boolean, isDone: boolean) {
  if (isDone) return 'done';
  return isHolding ? 'holding' : 'idle';
}

function isInsideBox(event: PointerEvent<HTMLButtonElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  const isInsideAcross = event.clientX >= box.left && event.clientX <= box.right;
  return isInsideAcross && event.clientY >= box.top && event.clientY <= box.bottom;
}

function stopFrame(frameRef: RefObject<number | undefined>) {
  if (frameRef.current !== undefined) window.cancelAnimationFrame(frameRef.current);
  frameRef.current = undefined;
}

interface HoldPrimaryButtonProps extends Omit<PrimaryButtonProps, 'isFullWidth'> {
  holdLabel: string;
  isArmed: boolean;
  reviewKey: string;
}

function HoldPrimaryButton({
  label,
  holdLabel,
  intent,
  isDisabled,
  isBusy,
  isArmed,
  reviewKey,
  describedBy,
  buttonRef,
  onClick,
}: HoldPrimaryButtonProps) {
  const isReducedMotion = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const frameRef = useRef<number | undefined>(undefined);
  const startRef = useRef(0);
  const currentAction = useRef<(() => boolean) | undefined>(undefined);

  useLayoutEffect(() => {
    currentAction.current = onClick;
  });

  useLayoutEffect(() => {
    if (!isComplete) return;
    setIsComplete(false);
    if (currentAction.current?.()) setIsDone(true);
  }, [isComplete]);

  function tick(now: number) {
    const next = Math.min(1, (now - startRef.current) / holdDurationMs);
    setProgress(next);
    if (next >= 1) {
      stopFrame(frameRef);
      setIsHolding(false);
      setIsComplete(true);
      return;
    }
    frameRef.current = window.requestAnimationFrame(tick);
  }

  function startHold() {
    if (isDone || isHolding || !isArmed) return;
    startRef.current = performance.now();
    setIsHolding(true);
    frameRef.current = window.requestAnimationFrame(tick);
  }

  function cancelHold() {
    if (!isHolding) return;
    stopFrame(frameRef);
    setIsHolding(false);
    setProgress(0);
  }

  useLayoutEffect(() => {
    return () => {
      stopFrame(frameRef);
      setIsHolding(false);
      setProgress(0);
      setIsDone(false);
    };
  }, [reviewKey, isDisabled, isBusy]);

  useEffect(() => {
    if (!isDone) return undefined;
    const timeout = window.setTimeout(() => {
      setIsDone(false);
      setProgress(0);
    }, holdDoneResetMs);
    return () => window.clearTimeout(timeout);
  }, [isDone]);

  return (
    <ApprovalWrappingButton
      ref={buttonRef}
      size="lg"
      flex="1"
      style={approvalFooterActionStyle}
      intent={intent}
      disabled={isDisabled}
      aria-busy={isBusy}
      aria-describedby={describedBy}
      overflow="hidden"
      userSelect="none"
      touchAction="none"
      iconStart={isDone ? CheckmarkIcon : undefined}
      data-hold-state={holdState(isHolding, isDone)}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        if (event.button === 0) startHold();
      }}
      onPointerMove={(event: PointerEvent<HTMLButtonElement>) => {
        if (!isInsideBox(event)) cancelHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onBlur={cancelHold}
      onContextMenu={(event: MouseEvent<HTMLButtonElement>) => event.preventDefault()}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === 'Enter') event.preventDefault();
        if (event.key !== ' ') return;
        event.preventDefault();
        if (!event.repeat) startHold();
      }}
      onKeyUp={(event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === ' ') cancelHold();
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => event.preventDefault()}
    >
      <styled.span
        aria-hidden="true"
        position="absolute"
        top="0"
        bottom="0"
        left="0"
        right="0"
        bg="ink.background-primary"
        pointerEvents="none"
        className={holdFill}
        style={{
          opacity: holdFillOpacity,
          transform: `scaleX(${isDone ? 0 : holdFillScale(progress, isReducedMotion)})`,
        }}
      />
      <styled.span position="relative">{isDone ? label : readHoldLabel(holdLabel)}</styled.span>
    </ApprovalWrappingButton>
  );
}

interface ApprovalPrimaryButtonProps extends PrimaryButtonProps {
  confirmation?: ApprovalConfirmation;
  isArmed: boolean;
  reviewKey: string;
}

export function ApprovalPrimaryButton({
  confirmation,
  isArmed,
  reviewKey,
  isFullWidth,
  ...props
}: ApprovalPrimaryButtonProps) {
  if (confirmation?.mode === 'hold') {
    return (
      <HoldPrimaryButton
        {...props}
        holdLabel={confirmation.holdLabel}
        isArmed={isArmed}
        reviewKey={reviewKey}
      />
    );
  }
  return <TapPrimaryButton {...props} isFullWidth={isFullWidth} />;
}

interface UnavailableCheckProps {
  messageId: string;
}

function UnavailableCheck({ messageId }: UnavailableCheckProps) {
  return (
    <styled.p id={messageId} textStyle="caption.01" color="red.text-primary">
      {unavailableCheckLabel}
    </styled.p>
  );
}

interface RetypeFieldProps {
  confirmation: ApprovalRetypeConfirmation;
  requestKey: string;
  messageId: string;
}

function RetypeField({ confirmation, requestKey, messageId }: RetypeFieldProps) {
  const { prompt, value, start, length, onEntryChange } = confirmation;
  const fieldId = `${messageId}-field`;
  const expected = readRetypeExpected(confirmation);
  if (expected === undefined) return <UnavailableCheck messageId={messageId} />;
  const typed = readRetypeTyped(confirmation, requestKey);
  const entered = removeWhiteSpace(typed);
  const isMismatch = entered.length >= expected.length && entered !== expected;
  return (
    <styled.div>
      <Flex
        alignItems="center"
        gap="space.03"
        flexWrap="wrap"
        className={approvalInteractiveTrigger}
      >
        <styled.label
          htmlFor={fieldId}
          flex="1"
          minWidth={0}
          textStyle="label.03"
          color="ink.text-primary"
          overflowWrap="anywhere"
          style={{ flexBasis: retypeInputWidth }}
        >
          {prompt}
        </styled.label>
        <styled.input
          id={fieldId}
          value={typed}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-invalid={isMismatch}
          aria-describedby={messageId}
          maxWidth="100%"
          height="40px"
          flexShrink={0}
          px="space.03"
          borderWidth={1}
          borderRadius="sm"
          borderColor={isMismatch ? 'red.action-primary-default' : 'ink.border-default'}
          bg="ink.background-primary"
          color="ink.text-primary"
          textStyle="address"
          textAlign="center"
          letterSpacing="0.16em"
          _placeholder={{ color: 'ink.text-non-interactive' }}
          _focus={{ outline: 'none', borderColor: 'ink.action-primary-default' }}
          _focusVisible={{
            outline: '2px solid {colors.blue.action-primary-default}',
            outlineOffset: '2px',
          }}
          style={{ width: retypeInputWidth }}
          placeholder={'·'.repeat(length)}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') event.preventDefault();
          }}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            onEntryChange({
              typed: removeWhiteSpace(event.target.value).slice(0, length),
              requestKey,
              value,
              start,
              length,
            })
          }
        />
      </Flex>
      <styled.p
        id={messageId}
        mt={isMismatch ? 'space.01' : '0'}
        textStyle="caption.01"
        color="red.text-primary"
        aria-live="polite"
      >
        {isMismatch && retypeMismatchLabel}
      </styled.p>
    </styled.div>
  );
}

interface ApprovalConfirmationFieldProps {
  confirmation?: ApprovalConfirmation;
  requestKey: string;
  messageId: string;
}

export function ApprovalConfirmationField({
  confirmation,
  requestKey,
  messageId,
}: ApprovalConfirmationFieldProps) {
  if (!isUsableRequestKey(requestKey)) return <UnavailableCheck messageId={messageId} />;
  if (confirmation?.mode === 'acknowledge') {
    const { statement, onAcknowledgedChange } = confirmation;
    if (!hasVisibleCharacter(statement)) return <UnavailableCheck messageId={messageId} />;
    return (
      <ApprovalSwitchRow
        title={statement}
        isChecked={isAcknowledged(confirmation, requestKey)}
        onCheckedChange={isChecked =>
          onAcknowledgedChange(isChecked ? { requestKey, statement } : undefined)
        }
      />
    );
  }
  if (confirmation?.mode === 'retype') {
    return (
      <RetypeField confirmation={confirmation} requestKey={requestKey} messageId={messageId} />
    );
  }
  return null;
}
