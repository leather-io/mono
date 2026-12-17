import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { ArrowRotateClockwiseIcon } from '../../icons/arrow-rotate-clockwise-icon.web';
import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { NoteTextIcon } from '../../icons/note-text-icon.web';
import { PencilIcon } from '../../icons/pencil-icon.web';
import { SettingsGearIcon } from '../../icons/settings-gear-icon.web';
import {
  type ApprovalConfirmation,
  type ApprovalPrimaryIntent,
  approvalReviewTimeMs,
  deriveApprovalGate,
} from './approval-confirm.shared';
import {
  ApprovalConfirmationField,
  ApprovalPrimaryButton,
  ApprovalWrappingButton,
  approvalFooterActionStyle,
  approvalFooterFullActionStyle,
  useApprovalReviewTime,
  useFreshKeyPress,
} from './approval-confirm.web';
import { hasVisibleCharacter } from './approval-format.shared';
import { useApprovalLaunching } from './approval-launch-state.web';
import { ApprovalExactAmount } from './approval-rows.web';
import { useApprovalShellParts } from './approval-shell.web';
import { approvalContentInsetStyle, approvalInset } from './approval-spacing.web';

interface ApprovalFooterAmount {
  value: string;
  symbol: string;
}

interface ApprovalTotalBase {
  label?: string;
  amount: ApprovalFooterAmount | ApprovalFooterAmount[];
}

interface ApprovalTotalUnpriced extends ApprovalTotalBase {
  fiat?: string;
  priced?: undefined;
}

interface ApprovalTotalPriced extends ApprovalTotalBase {
  fiat: string;
  priced: string;
}

type ApprovalTotal = ApprovalTotalUnpriced | ApprovalTotalPriced;

type ApprovalReversibility = 'replaceable' | 'signed-copy' | 'proposal' | 'cycle-end';

const reversibilityCopy: Record<ApprovalReversibility, string> = {
  replaceable: 'Can be sped up or replaced while pending',
  'signed-copy': 'Once signed, it stays valid until it’s used',
  proposal: 'Can be replaced by a newer proposal until it’s sent',
  'cycle-end': 'Can be ended from Leather, at the end of any cycle',
};

const noBlockedReasonLabel = 'Leather can’t sign this request.';
const noPrimaryLabel = 'Confirm';
const noSecondaryLabel = 'Cancel';

interface ReversibilityIconProps {
  reversibility: ApprovalReversibility;
}

function ReversibilityIcon({ reversibility }: ReversibilityIconProps) {
  if (reversibility === 'replaceable') {
    return <ArrowRotateClockwiseIcon variant="small" color="ink.text-subdued" />;
  }
  if (reversibility === 'cycle-end') {
    return <SettingsGearIcon variant="small" color="ink.text-subdued" />;
  }
  if (reversibility === 'proposal') return <PencilIcon variant="small" color="ink.text-subdued" />;
  return <NoteTextIcon variant="small" color="ink.text-subdued" />;
}

interface ReversibilityLineProps {
  reversibility?: ApprovalReversibility;
  outcome?: string;
}

function ReversibilityLine({ reversibility, outcome }: ReversibilityLineProps) {
  return (
    <Flex gap="space.02" alignItems="flex-start">
      <Box flexShrink={0} pt="2px" lineHeight={0} aria-hidden>
        {reversibility ? (
          <ReversibilityIcon reversibility={reversibility} />
        ) : (
          <InfoCircleIcon variant="small" color="ink.text-subdued" />
        )}
      </Box>
      <styled.span
        textStyle="caption.01"
        color="ink.text-subdued"
        minWidth={0}
        overflowWrap="anywhere"
        unicodeBidi="isolate"
      >
        {outcome ?? (reversibility && reversibilityCopy[reversibility])}
      </styled.span>
    </Flex>
  );
}

interface SecondaryButtonProps {
  label: string;
  isFullWidth: boolean;
  isReplacingPrimary: boolean;
  describedBy?: string;
  onClick(): void;
}

function SecondaryButton({
  label,
  isFullWidth,
  isReplacingPrimary,
  describedBy,
  onClick,
}: SecondaryButtonProps) {
  const keyPress = useFreshKeyPress();
  const { isCovered } = useApprovalShellParts();
  const lastAcceptedAt = useRef<number | undefined>(undefined);
  const [isInert, setIsInert] = useState(isReplacingPrimary);

  useEffect(() => {
    if (!isInert) return undefined;
    const timeout = window.setTimeout(() => setIsInert(false), approvalReviewTimeMs);
    return () => window.clearTimeout(timeout);
  }, [isInert]);

  return (
    <ApprovalWrappingButton
      variant="outline"
      size="lg"
      fullWidth={isFullWidth}
      flex={isFullWidth ? undefined : '1'}
      style={isFullWidth ? approvalFooterFullActionStyle : approvalFooterActionStyle}
      aria-describedby={describedBy}
      onKeyDown={keyPress.onKeyDown}
      onKeyUp={keyPress.onKeyUp}
      onBlur={keyPress.onBlur}
      onClick={() => {
        const now = performance.now();
        const last = lastAcceptedAt.current;
        const isTooSoon = last !== undefined && now - last < approvalReviewTimeMs;
        if (isCovered || isInert || isTooSoon) return;
        lastAcceptedAt.current = now;
        onClick();
        lastAcceptedAt.current = performance.now();
      }}
    >
      {hasVisibleCharacter(label) ? label : noSecondaryLabel}
    </ApprovalWrappingButton>
  );
}

interface ApprovalSecondaryTotal {
  label: string;
  amount: ApprovalFooterAmount;
  caption?: string;
}

interface ApprovalFooterBaseProps {
  requestKey: string;
  primaryLabel: string;
  secondaryLabel?: string;
  total?: ApprovalTotal;
  secondaryTotal?: ApprovalSecondaryTotal;
  isPrimaryDisabled?: boolean;
  isBusy?: boolean;
  primaryIntent?: ApprovalPrimaryIntent;
  hint?: string;
  reversibility?: ApprovalReversibility;
  outcome?: string;
  onPrimaryClick(): void;
  onSecondaryClick(): void;
}

interface ApprovalFooterDecisionProps extends ApprovalFooterBaseProps {
  isSingle?: false;
  blockedReason?: string;
  confirmation?: ApprovalConfirmation;
}

interface ApprovalFooterSingleProps extends ApprovalFooterBaseProps {
  isSingle: true;
  blockedReason?: undefined;
  confirmation?: undefined;
}

type ApprovalFooterProps = ApprovalFooterDecisionProps | ApprovalFooterSingleProps;

const fadeFooterEdge = css({
  _before: {
    content: '""',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '100%',
    height: '32px',
    pointerEvents: 'none',
    bg: 'ink.background-primary',
    maskImage: 'linear-gradient(to bottom, transparent, black)',
  },
});

const focusableReason = css({
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '2px',
  },
});

function toAmounts(amount: ApprovalFooterAmount | ApprovalFooterAmount[]) {
  return Array.isArray(amount) ? amount : [amount];
}

function readConfirmationTexts(confirmation?: ApprovalConfirmation) {
  if (confirmation?.mode === 'acknowledge') return [confirmation.mode, confirmation.statement];
  if (confirmation?.mode === 'retype') {
    const { mode, prompt, value, start, length } = confirmation;
    return [mode, prompt, value, start, length];
  }
  if (confirmation?.mode === 'hold') return [confirmation.mode, confirmation.holdLabel];
  return [];
}

function isFocusLost(footer: HTMLElement) {
  const active = document.activeElement;
  if (active === null || active === document.body) return true;
  return active instanceof HTMLButtonElement && active.disabled && footer.contains(active);
}

function isOnControl(footer: HTMLElement) {
  const active = document.activeElement;
  const isControl = active instanceof HTMLButtonElement || active instanceof HTMLInputElement;
  return isControl && footer.contains(active);
}

export function ApprovalFooter({
  requestKey,
  primaryLabel,
  secondaryLabel = noSecondaryLabel,
  total,
  secondaryTotal,
  blockedReason,
  isPrimaryDisabled,
  isBusy,
  primaryIntent = 'default',
  hint,
  isSingle,
  confirmation,
  reversibility,
  outcome,
  onPrimaryClick,
  onSecondaryClick,
}: ApprovalFooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const { reasonRef } = useApprovalShellParts();
  const isLaunching = useApprovalLaunching();
  const hadFocus = useRef(false);
  const reasonId = useId();
  const messageId = useId();
  const gate = deriveApprovalGate({
    requestKey,
    blockedReason,
    isPrimaryDisabled,
    isBusy,
    confirmation,
  });
  const amounts = total ? toAmounts(total.amount) : [];
  const reviewKey = JSON.stringify([
    requestKey,
    primaryLabel,
    secondaryLabel,
    primaryIntent,
    isSingle,
    total?.label,
    total?.fiat,
    total?.priced,
    amounts.map(amount => [amount.value, amount.symbol]),
    secondaryTotal?.label,
    secondaryTotal?.amount.value,
    secondaryTotal?.amount.symbol,
    secondaryTotal?.caption,
    hint,
    reversibility,
    outcome,
    readConfirmationTexts(confirmation),
  ]);
  const reviewTime = useApprovalReviewTime(reviewKey, gate.canConfirm);
  const isPrimaryOff = gate.isDisabled || isLaunching;
  const isPrimaryBusy = Boolean(isBusy) && !gate.isBlocked;
  const shownPrimaryLabel = hasVisibleCharacter(primaryLabel) ? primaryLabel : noPrimaryLabel;

  useEffect(() => {
    const footer = footerRef.current;
    if (footer && hadFocus.current && isFocusLost(footer)) footer.focus();
  });

  useLayoutEffect(() => {
    const footer = footerRef.current;
    if (footer && isOnControl(footer)) footer.focus();
  }, [requestKey]);

  function confirm() {
    return reviewTime.fire(onPrimaryClick);
  }

  function readPrimaryDescription() {
    if (gate.isBlocked) return reasonId;
    return gate.isCheckUnavailable ? messageId : undefined;
  }

  return (
    <styled.footer
      ref={footerRef}
      tabIndex={-1}
      className={fadeFooterEdge}
      position="relative"
      style={{ ...approvalContentInsetStyle, paddingBottom: approvalInset }}
      pt="space.03"
      bg="ink.background-primary"
      color="ink.text-primary"
      outline="none"
      _focusVisible={{
        outline: '2px solid {colors.blue.action-primary-default}',
        outlineOffset: '-2px',
      }}
      onFocus={() => {
        hadFocus.current = true;
      }}
      onBlur={event => {
        if (!document.hasFocus()) return;
        hadFocus.current =
          event.relatedTarget !== null && event.currentTarget.contains(event.relatedTarget);
      }}
    >
      <Stack gap="space.03">
        {total && (
          <Flex
            justifyContent="space-between"
            alignItems="flex-start"
            gap="space.04"
            flexWrap="wrap"
          >
            <Stack gap="0" minWidth={0}>
              <styled.span textStyle="label.02" overflowWrap="anywhere">
                {total.label ?? 'Total'}
              </styled.span>
              {total.priced && (
                <styled.span
                  textStyle="caption.01"
                  color="ink.text-subdued"
                  overflowWrap="anywhere"
                >
                  {total.priced}
                </styled.span>
              )}
            </Stack>
            <Stack gap="0" alignItems="flex-end" textAlign="right" minWidth={0} ml="auto">
              {amounts.map((amount, index) => (
                <styled.span
                  key={index}
                  textStyle="label.02"
                  maxWidth="100%"
                  overflowWrap="anywhere"
                >
                  <ApprovalExactAmount value={amount.value} symbol={amount.symbol} />
                </styled.span>
              ))}
              {total.fiat && (
                <styled.span
                  textStyle="caption.01"
                  color="ink.text-subdued"
                  maxWidth="100%"
                  overflowWrap="anywhere"
                >
                  {total.fiat}
                </styled.span>
              )}
            </Stack>
          </Flex>
        )}
        {secondaryTotal && (
          <Flex justifyContent="space-between" alignItems="baseline" gap="space.04" flexWrap="wrap">
            <styled.span
              textStyle="caption.01"
              color="ink.text-subdued"
              minWidth={0}
              overflowWrap="anywhere"
            >
              {secondaryTotal.label}
            </styled.span>
            <Stack gap="0" alignItems="flex-end" textAlign="right" minWidth={0} ml="auto">
              <styled.span
                textStyle="caption.01"
                color="ink.text-subdued"
                maxWidth="100%"
                overflowWrap="anywhere"
              >
                <ApprovalExactAmount
                  value={secondaryTotal.amount.value}
                  symbol={secondaryTotal.amount.symbol}
                />
              </styled.span>
              {secondaryTotal.caption && (
                <styled.span
                  textStyle="caption.01"
                  color="ink.text-subdued"
                  maxWidth="100%"
                  overflowWrap="anywhere"
                >
                  {secondaryTotal.caption}
                </styled.span>
              )}
            </Stack>
          </Flex>
        )}
        {blockedReason !== undefined && (
          <Flex
            ref={reasonRef}
            gap="space.02"
            alignItems="flex-start"
            role="alert"
            tabIndex={reasonRef ? -1 : undefined}
            className={reasonRef ? focusableReason : undefined}
          >
            <Box flexShrink={0} pt="2px" lineHeight={0} aria-hidden>
              <ErrorTriangleIcon variant="small" color="red.action-primary-default" />
            </Box>
            <styled.p
              id={reasonId}
              textStyle="caption.01"
              color="red.text-primary"
              minWidth={0}
              overflowWrap="anywhere"
              unicodeBidi="isolate"
            >
              {hasVisibleCharacter(blockedReason) ? blockedReason : noBlockedReasonLabel}
            </styled.p>
          </Flex>
        )}
        {hint && (
          <styled.p
            textStyle="caption.01"
            color="ink.text-subdued"
            role="status"
            overflowWrap="anywhere"
            unicodeBidi="isolate"
          >
            {hint}
          </styled.p>
        )}
        {(reversibility || outcome) && !gate.isBlocked && (
          <ReversibilityLine reversibility={reversibility} outcome={outcome} />
        )}
        {isSingle && isBusy && (
          <SecondaryButton
            label={secondaryLabel}
            isFullWidth
            isReplacingPrimary
            onClick={onSecondaryClick}
          />
        )}
        {!gate.isBlocked && (
          <ApprovalConfirmationField
            confirmation={confirmation}
            requestKey={requestKey}
            messageId={messageId}
          />
        )}
        {isSingle && !isBusy && (
          <ApprovalPrimaryButton
            label={shownPrimaryLabel}
            intent={primaryIntent}
            isDisabled={isPrimaryOff}
            isBusy={false}
            isFullWidth
            isArmed={reviewTime.isArmed}
            reviewKey={reviewKey}
            describedBy={readPrimaryDescription()}
            buttonRef={reviewTime.ref}
            onClick={confirm}
          />
        )}
        {!isSingle && (
          <Flex gap="space.03" flexWrap="wrap">
            <SecondaryButton
              label={secondaryLabel}
              isFullWidth={false}
              isReplacingPrimary={false}
              describedBy={gate.isBlocked ? reasonId : undefined}
              onClick={onSecondaryClick}
            />
            <ApprovalPrimaryButton
              label={shownPrimaryLabel}
              intent={primaryIntent}
              isDisabled={isPrimaryOff}
              isBusy={isPrimaryBusy}
              isFullWidth={false}
              isArmed={reviewTime.isArmed}
              reviewKey={reviewKey}
              confirmation={confirmation}
              describedBy={readPrimaryDescription()}
              buttonRef={reviewTime.ref}
              onClick={confirm}
            />
          </Flex>
        )}
      </Stack>
    </styled.footer>
  );
}
