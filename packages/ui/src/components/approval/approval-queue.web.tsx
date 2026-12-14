import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Flex, Stack, styled } from 'leather-styles/jsx';
import { link } from 'leather-styles/recipes';

import { ChevronLeftIcon } from '../../icons/chevron-left-icon.web';
import { ChevronRightIcon } from '../../icons/chevron-right-icon.web';
import { Badge } from '../badge/badge.web';
import { Pressable } from '../pressable/pressable.web';
import { useApprovalReviewTime, useFreshKeyPress } from './approval-confirm.web';
import { readRequesterOriginText } from './approval-identity.web';
import { approvalContentInsetStyle } from './approval-spacing.web';

const previousLabel = 'Previous request';
const nextLabel = 'Next request';
const rejectAllLabel = 'Reject all';
const newSiteLabel = 'New site';
const otherSitesNote = 'Earlier requests came from other sites';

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

interface ApprovalQueueSiteChange {
  earlierCount: number;
  earlierOrigin?: string;
}

function isPosition(index: number, total: number) {
  return Number.isSafeInteger(index) && Number.isSafeInteger(total) && index >= 1 && index <= total;
}

function readEarlierLead(earlierCount: number, index: number) {
  if (!Number.isSafeInteger(earlierCount) || earlierCount < 1 || earlierCount >= index) {
    return undefined;
  }
  return earlierCount === 1 ? 'The first request came from' : `The first ${earlierCount} came from`;
}

interface SiteChangeNoteProps {
  siteChange: ApprovalQueueSiteChange;
  index: number;
}

function SiteChangeNote({ siteChange, index }: SiteChangeNoteProps) {
  const lead = readEarlierLead(siteChange.earlierCount, index);
  return (
    <styled.span textStyle="caption.01" color="ink.text-subdued" overflowWrap="anywhere">
      {lead && siteChange.earlierOrigin !== undefined ? (
        <>
          {lead}{' '}
          <styled.span unicodeBidi="isolate">
            {readRequesterOriginText(siteChange.earlierOrigin)}
          </styled.span>
        </>
      ) : (
        otherSitesNote
      )}
    </styled.span>
  );
}

interface ApprovalQueueBarProps {
  index: number;
  total: number;
  origin: string;
  siteChange?: ApprovalQueueSiteChange;
  onPrevious(): void;
  onNext(): void;
  onRejectAll?(): void;
}

export function ApprovalQueueBar({
  index,
  total,
  origin,
  siteChange,
  onPrevious,
  onNext,
  onRejectAll,
}: ApprovalQueueBarProps) {
  if (!isPosition(index, total)) return null;
  const shownSiteChange = index < 2 ? undefined : siteChange;
  return (
    <Flex
      alignItems="center"
      flexWrap="wrap"
      gap="space.03"
      style={approvalContentInsetStyle}
      py="space.02"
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
      <Stack gap="0" flex="1" minWidth={0} style={{ flexBasis: '96px' }} aria-live="polite">
        <Flex alignItems="center" gap="space.02" flexWrap="wrap" minWidth={0}>
          <styled.span textStyle="label.03" minWidth={0} overflowWrap="anywhere">
            {index} of {total} from{' '}
            <styled.span unicodeBidi="isolate">{readRequesterOriginText(origin)}</styled.span>
          </styled.span>
          {shownSiteChange && <Badge label={newSiteLabel} variant="warning" flexShrink={0} />}
        </Flex>
        {shownSiteChange && <SiteChangeNote siteChange={shownSiteChange} index={index} />}
      </Stack>
      {onRejectAll && (
        <RejectAllButton reviewKey={`${index}:${total}:${origin}`} onPress={onRejectAll} />
      )}
    </Flex>
  );
}
