import type { ComponentProps, ReactNode } from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { approvalSpacingValue } from './approval-spacing.web';
import { tactilePress } from './approval-tactile-motion.web';

const approvalInteractiveSurface = css({
  bg: 'ink.background-secondary',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'md',
  cursor: 'pointer',
  _hover: {
    backgroundImage:
      'linear-gradient(token(colors.ink.component-background-hover), token(colors.ink.component-background-hover))',
  },
  _active: {
    backgroundImage:
      'linear-gradient(token(colors.ink.component-background-pressed), token(colors.ink.component-background-pressed))',
  },
});

const approvalFilledRow = cx(approvalInteractiveSurface, tactilePress);

export const approvalPressableRow = cx(
  approvalFilledRow,
  css({
    display: 'block',
    width: '100%',
    textAlign: 'left',
    outline: 'none',
    _focusVisible: {
      outline: '2px solid {colors.blue.action-primary-default}',
      outlineOffset: '2px',
    },
  })
);

export function ApprovalLabeledRow({ style, ...props }: ComponentProps<typeof Stack>) {
  return (
    <Stack
      minWidth={0}
      {...props}
      style={{
        rowGap: `var(--approval-label-value-gap, ${approvalSpacingValue('standalone')})`,
        ...style,
      }}
    />
  );
}

interface ApprovalLabelRowProps {
  label: ReactNode;
  trailing?: ReactNode;
  labelId?: string;
  trailingId?: string;
}

export function ApprovalLabelRow({ label, trailing, labelId, trailingId }: ApprovalLabelRowProps) {
  return (
    <Flex
      alignItems="center"
      justifyContent="space-between"
      gap="space.03"
      minWidth={0}
      flexWrap="wrap"
      css={{ '& [data-approval-action-cue]': { minHeight: '0' } }}
    >
      <styled.span
        id={labelId}
        display="inline-flex"
        alignItems="center"
        alignSelf="flex-end"
        gap="space.01"
        textStyle="label.03"
        color="ink.text-subdued"
        minWidth={0}
        overflowWrap="anywhere"
      >
        {label}
      </styled.span>
      {trailing && (
        <styled.span
          id={trailingId}
          display="inline-flex"
          alignItems="center"
          textStyle="label.03"
          color="ink.text-subdued"
          flexShrink={0}
          maxWidth="100%"
          overflowWrap="anywhere"
        >
          {trailing}
        </styled.span>
      )}
    </Flex>
  );
}

interface ApprovalActionCueProps {
  label: string;
}

export function ApprovalActionCue({ label }: ApprovalActionCueProps) {
  return (
    <styled.span
      display="inline-flex"
      alignItems="center"
      gap="space.01"
      minHeight="28px"
      textStyle="label.03"
      color="ink.text-primary"
      flexShrink={0}
      whiteSpace="nowrap"
      data-approval-action-cue
    >
      {label}
    </styled.span>
  );
}

interface StatementLaneProps {
  children: ReactNode;
}

export function StatementLane({ children }: StatementLaneProps) {
  return (
    <Box width="16px" flexShrink={0} pt="2px" lineHeight={0}>
      {children}
    </Box>
  );
}
