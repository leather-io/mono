import type { ComponentProps, ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { CloseIcon, IconButton, Sheet } from '@leather.io/ui';

import { hiddenScrollbar } from './approval-shell';
import { approvalContentInsetStyle, approvalSpacingValue } from './approval-spacing';
import { approvalDivider, approvalSurface } from './approval-surface';
import styles from './approval-tray.module.css';

const trayHeaderEdge = css({
  '[data-approval-containers=interactive] &': { borderBottomWidth: 0 },
});

const trayFooterPadding = {
  style: {
    ...approvalContentInsetStyle,
    paddingTop: approvalSpacingValue('section'),
    paddingBottom: approvalSpacingValue('inset'),
  },
  className: approvalDivider,
} satisfies ComponentProps<typeof Box>;

interface ApprovalTrayHeaderProps {
  title: string;
  onClose?(): void;
}

function ApprovalTrayHeader({ title, onClose }: ApprovalTrayHeaderProps) {
  return (
    <Flex
      alignItems="center"
      justifyContent="space-between"
      style={approvalContentInsetStyle}
      py="space.04"
      borderBottomWidth={1}
      borderColor="ink.border-default"
      className={trayHeaderEdge}
    >
      <styled.h2 textStyle="label.01">{title}</styled.h2>
      {onClose ? (
        <IconButton icon={<CloseIcon variant="small" />} aria-label="Close" onClick={onClose} />
      ) : (
        <CloseIcon variant="small" />
      )}
    </Flex>
  );
}

interface ApprovalTrayProps {
  title: string;
  children: ReactNode;
  maxHeight?: string;
  isTall?: boolean;
  footer?: ReactNode;
  onDismiss?(): void;
}

export function ApprovalTray({
  title,
  children,
  maxHeight = '78%',
  isTall,
  footer,
  onDismiss,
}: ApprovalTrayProps) {
  const body = (
    <Box
      overflowY="auto"
      className={hiddenScrollbar}
      flex={isTall ? '1 1 100vh' : undefined}
      minHeight={isTall ? 0 : undefined}
      style={{ paddingBottom: footer ? 0 : approvalSpacingValue('inset') }}
    >
      {children}
    </Box>
  );

  if (onDismiss) {
    return (
      <Box className={styles.interactiveTray}>
        <Sheet
          variant="contained-drawer"
          isShowing
          onClose={onDismiss}
          title={title}
          containedMaxHeight={`min(${maxHeight}, var(--approval-preview-overlay-height, 100%))`}
          header={<ApprovalTrayHeader title={title} />}
          footer={footer}
          footerProps={{ ...trayFooterPadding, display: 'block', p: undefined }}
          wrapChildren={false}
        >
          {body}
        </Sheet>
      </Box>
    );
  }

  return (
    <Flex
      position="absolute"
      inset={0}
      direction="column"
      justifyContent="flex-end"
      bg="ink.background-overlay"
    >
      <Stack
        gap="0"
        bg="ink.background-primary"
        borderTopRadius="lg"
        borderTopWidth={1}
        borderColor="ink.border-default"
        style={{ maxHeight }}
        overflow="hidden"
      >
        <ApprovalTrayHeader title={title} />
        {body}
        {footer && (
          <Box flexShrink={0} {...trayFooterPadding}>
            {footer}
          </Box>
        )}
      </Stack>
    </Flex>
  );
}

interface ApprovalPanelProps {
  children: ReactNode;
  maxHeight?: string;
  mono?: boolean;
  label?: string;
  trailing?: ReactNode;
}

export function ApprovalPanel({
  children,
  maxHeight = '176px',
  mono,
  label,
  trailing,
}: ApprovalPanelProps) {
  if (label) {
    return (
      <Stack
        gap="space.02"
        className={approvalSurface.inset}
        px="space.04"
        py="space.03"
        role="group"
        aria-label={label}
      >
        <Flex alignItems="center" justifyContent="space-between" gap="space.03">
          <styled.span textStyle="label.03" color="ink.text-subdued">
            {label}
          </styled.span>
          {trailing}
        </Flex>
        <Box
          overflowY="auto"
          style={{ maxHeight }}
          textStyle={mono ? 'code' : 'body.02'}
          whiteSpace="pre-wrap"
          wordBreak="break-word"
        >
          {children}
        </Box>
      </Stack>
    );
  }
  return (
    <Box
      className={approvalSurface.inset}
      px="space.04"
      py="space.03"
      overflowY="auto"
      style={{ maxHeight }}
      textStyle={mono ? 'code' : 'body.02'}
      whiteSpace="pre-wrap"
      wordBreak="break-word"
    >
      {children}
    </Box>
  );
}
