import type { ComponentProps, ReactNode } from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { Flag } from '../flag/flag.web';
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

export const approvalFilledRow = cx(approvalInteractiveSurface, tactilePress);

const approvalPressableBase = css({
  display: 'block',
  width: '100%',
  textAlign: 'left',
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '2px',
  },
});

export const approvalPressableRow = cx(approvalFilledRow, approvalPressableBase);

export const approvalPressableGroupedRow = cx(
  approvalPressableBase,
  css({ cursor: 'pointer', borderRadius: 'md' })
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
  icon?: ReactNode;
  trailing?: ReactNode;
  labelId?: string;
  trailingId?: string;
}

export function ApprovalLabelRow({
  label,
  icon,
  trailing,
  labelId,
  trailingId,
}: ApprovalLabelRowProps) {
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
        {icon && (
          <styled.span display="inline-flex" flexShrink={0} lineHeight={0} aria-hidden>
            {icon}
          </styled.span>
        )}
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

interface ApprovalValueRowProps {
  centerIcon?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}

export function ApprovalValueRow({ icon, children, centerIcon }: ApprovalValueRowProps) {
  if (!icon) return <Box minWidth={0}>{children}</Box>;

  return (
    <Flag
      align={centerIcon ? 'middle' : 'top'}
      width="100%"
      minWidth={0}
      img={
        <Flex
          minWidth="32px"
          minHeight="36px"
          flexShrink={0}
          alignItems="center"
          justifyContent="center"
          lineHeight={0}
        >
          {icon}
        </Flex>
      }
    >
      <Box minHeight="36px" alignContent="center">
        {children}
      </Box>
    </Flag>
  );
}

interface ApprovalTileProps {
  children: ReactNode;
}

export function ApprovalTile({ children }: ApprovalTileProps) {
  return (
    <Flex
      width="32px"
      height="32px"
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
      borderRadius="round"
      borderWidth={1}
      borderColor="ink.border-default"
      bg="ink.background-primary"
      lineHeight={0}
      aria-hidden
    >
      {children}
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
