import {
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { css } from 'leather-styles/css';
import { Flex, styled } from 'leather-styles/jsx';

import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { Button, type ButtonProps } from '../button/button.web';
import {
  type ApprovalConfirmation,
  type ApprovalPrimaryIntent,
  type ApprovalRetypeConfirmation,
  approvalReviewTimeMs,
  guardStartOpacity,
  holdDoneResetMs,
  holdDurationMs,
  holdFillScale,
  holdState,
  isAcknowledged,
  isUsableRequestKey,
  readHoldLabel,
  readRetypeExpected,
  readRetypeTyped,
  removeWhiteSpace,
  retypeMismatchLabel,
  unavailableCheckLabel,
} from './approval-confirm.shared';
import { hasVisibleCharacter } from './approval-format.shared';
import { useApprovalLaunching } from './approval-launch-state.web';
import { readReducedMotion, usePrefersReducedMotion } from './approval-reduced-motion.web';
import { approvalFocusRing, approvalInteractiveTrigger } from './approval-surface.web';
import { ApprovalSwitchRow } from './approval-switch-row.web';
import { isActivationKey, isInsideBox } from './approval-tray-host.web';

const holdFillOpacity = 0.28;
const retypeInputWidth = '112px';
const footerActionMinWidth = '120px';
const footerActionMinHeight = '48px';
const footerActionRadius = '24px';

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

export function useArmedAfter(key: string, delayMs: number, isEnabled: boolean) {
  const [armedKey, setArmedKey] = useState<string | undefined>();
  useEffect(() => {
    setArmedKey(undefined);
    if (!isEnabled) return undefined;
    const timeout = window.setTimeout(() => setArmedKey(key), delayMs);
    return () => window.clearTimeout(timeout);
  }, [key, delayMs, isEnabled]);
  return isEnabled && armedKey === key;
}

export function useApprovalReviewTime(reviewKey: string, canConfirm: boolean) {
  const ref = useRef<HTMLButtonElement>(null);
  const isLaunching = useApprovalLaunching();
  const isEnabled = canConfirm && !isLaunching;
  const [round, setRound] = useState(0);
  const firedRound = useRef<number | undefined>(undefined);
  const key = JSON.stringify([isEnabled, round, reviewKey]);
  const isArmed = useArmedAfter(key, approvalReviewTimeMs, isEnabled);
  useEffect(() => {
    const button = ref.current;
    if (!isEnabled || !button || readReducedMotion()) return undefined;
    const animation = button.animate([{ opacity: guardStartOpacity }, { opacity: 1 }], {
      duration: approvalReviewTimeMs,
      easing: 'ease-out',
    });
    return () => animation.cancel();
  }, [key, isEnabled]);
  return {
    ref,
    isArmed,
    fire(action: () => void) {
      const hasFired = firedRound.current !== undefined && firedRound.current >= round;
      if (!isArmed || hasFired) return false;
      firedRound.current = round;
      setRound(round + 1);
      action();
      return true;
    },
  };
}

export function useFreshKeyPress() {
  const hasFreshKeyDown = useRef(false);
  return {
    onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (!isActivationKey(event.key)) return;
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      hasFreshKeyDown.current = true;
    },
    onKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
      if (!isActivationKey(event.key)) return;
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

interface PressStart {
  reviewKey: string;
  isArmed: boolean;
}

interface TapPrimaryButtonProps extends PrimaryButtonProps {
  isArmed: boolean;
  reviewKey: string;
}

function TapPrimaryButton({
  label,
  intent,
  isDisabled,
  isBusy,
  isFullWidth,
  isArmed,
  reviewKey,
  describedBy,
  buttonRef,
  onClick,
}: TapPrimaryButtonProps) {
  const keyPress = useFreshKeyPress();
  const pressStart = useRef<PressStart | undefined>(undefined);

  function takePressStart() {
    const start = pressStart.current;
    pressStart.current = undefined;
    return start;
  }

  function isPressFromThisReview(isFromPointer: boolean) {
    const start = takePressStart();
    if (!start) return !isFromPointer;
    return start.isArmed && start.reviewKey === reviewKey;
  }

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
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        if (event.button === 0) pressStart.current = { reviewKey, isArmed };
      }}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        keyPress.onKeyDown(event);
        if (event.key === 'Enter') event.preventDefault();
        if (event.key === ' ' && !event.repeat) pressStart.current = { reviewKey, isArmed };
      }}
      onKeyUp={keyPress.onKeyUp}
      onBlur={() => {
        keyPress.onBlur();
        pressStart.current = undefined;
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        if (isPressFromThisReview(event.detail > 0)) onClick();
      }}
    >
      {label}
    </ApprovalWrappingButton>
  );
}

function isInsideButton(event: PointerEvent<HTMLButtonElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return isInsideBox(box, event.clientX, event.clientY);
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
  const isReducedMotion = usePrefersReducedMotion(false);
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const frameRef = useRef<number | undefined>(undefined);
  const isHeldRef = useRef(false);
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
      isHeldRef.current = false;
      setIsHolding(false);
      setIsComplete(true);
      return;
    }
    frameRef.current = window.requestAnimationFrame(tick);
  }

  function startHold() {
    if (isDone || isHeldRef.current || !isArmed) return;
    startRef.current = performance.now();
    isHeldRef.current = true;
    setIsHolding(true);
    frameRef.current = window.requestAnimationFrame(tick);
  }

  function cancelHold() {
    stopFrame(frameRef);
    if (!isHeldRef.current) return;
    isHeldRef.current = false;
    setIsHolding(false);
    setProgress(0);
  }

  useLayoutEffect(() => {
    return () => {
      stopFrame(frameRef);
      isHeldRef.current = false;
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
        if (!isInsideButton(event)) cancelHold();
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
  return (
    <TapPrimaryButton
      {...props}
      isFullWidth={isFullWidth}
      isArmed={isArmed}
      reviewKey={reviewKey}
    />
  );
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
          className={approvalFocusRing}
          style={{ width: retypeInputWidth }}
          placeholder={'·'.repeat(length)}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') event.preventDefault();
          }}
          onPaste={(event: SyntheticEvent) => event.preventDefault()}
          onDrop={(event: SyntheticEvent) => event.preventDefault()}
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
