import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Flex, styled } from 'leather-styles/jsx';
import { link } from 'leather-styles/recipes';

import { ChevronLeftIcon } from '../../icons/chevron-left-icon.web';
import { ChevronRightIcon } from '../../icons/chevron-right-icon.web';
import { Pressable } from '../pressable/pressable.web';
import { useApprovalReviewTime, useFreshKeyPress } from './approval-confirm.web';

const previousLabel = 'Previous request';
const nextLabel = 'Next request';
const rejectAllLabel = 'Reject all';

const stepButton = css({
  display: 'flex',
  width: '28px',
  height: '28px',
  flexShrink: 0,
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 'round',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  bg: 'ink.background-primary',
  color: 'ink.text-primary',
  cursor: 'pointer',
  lineHeight: 0,
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '2px',
  },
  '& svg': { color: 'inherit' },
  '&[aria-disabled=true]': { color: 'ink.text-non-interactive', cursor: 'not-allowed' },
});

interface QueueStepButtonProps {
  label: string;
  isDisabled: boolean;
  children: ReactNode;
  onPress(): void;
}

function QueueStepButton({ label, isDisabled, children, onPress }: QueueStepButtonProps) {
  return (
    <Pressable
      type="button"
      className={stepButton}
      aria-label={label}
      aria-disabled={isDisabled}
      onClick={() => {
        if (!isDisabled) onPress();
      }}
    >
      {children}
    </Pressable>
  );
}

interface RejectAllButtonProps {
  reviewKey: string;
  onPress(): void;
}

function RejectAllButton({ reviewKey, onPress }: RejectAllButtonProps) {
  const review = useApprovalReviewTime(reviewKey, true);
  const keyPress = useFreshKeyPress();
  return (
    <Pressable
      type="button"
      ref={review.ref}
      className={link({ size: 'sm', variant: 'underlined' })}
      cursor="pointer"
      flexShrink={0}
      onKeyDown={keyPress.onKeyDown}
      onKeyUp={keyPress.onKeyUp}
      onBlur={keyPress.onBlur}
      onClick={() => {
        review.fire(onPress);
      }}
    >
      {rejectAllLabel}
    </Pressable>
  );
}

function isPosition(index: number, total: number) {
  return Number.isSafeInteger(index) && Number.isSafeInteger(total) && index >= 1 && index <= total;
}

interface ApprovalQueueBarProps {
  index: number;
  total: number;
  origin: string;
  onPrevious(): void;
  onNext(): void;
  onRejectAll?(): void;
}

export function ApprovalQueueBar({
  index,
  total,
  origin,
  onPrevious,
  onNext,
  onRejectAll,
}: ApprovalQueueBarProps) {
  if (total <= 1 || !isPosition(index, total)) return null;
  return (
    <Flex
      alignItems="center"
      gap="space.03"
      py="space.02"
      pl="space.02"
      pr="space.03"
      bg="ink.component-background-default"
      color="ink.text-primary"
    >
      <Flex gap="space.01" flexShrink={0}>
        <QueueStepButton label={previousLabel} isDisabled={index <= 1} onPress={onPrevious}>
          <ChevronLeftIcon variant="small" />
        </QueueStepButton>
        <QueueStepButton label={nextLabel} isDisabled={index >= total} onPress={onNext}>
          <ChevronRightIcon variant="small" />
        </QueueStepButton>
      </Flex>
      <styled.span
        textStyle="label.03"
        flex="1"
        minWidth={0}
        whiteSpace="nowrap"
        overflow="hidden"
        textOverflow="ellipsis"
        aria-live="polite"
        aria-atomic="true"
      >
        {index} of {total}
      </styled.span>
      {onRejectAll && (
        <RejectAllButton reviewKey={`${index}:${total}:${origin}`} onPress={onRejectAll} />
      )}
    </Flex>
  );
}
