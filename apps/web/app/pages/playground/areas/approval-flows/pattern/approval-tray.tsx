import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';
import { Dialog } from 'radix-ui';

import { CloseIcon, IconButton } from '@leather.io/ui';

import { hiddenScrollbar } from './approval-shell';
import { approvalContentInsetStyle } from './approval-spacing';
import { approvalDivider, approvalSurface } from './approval-surface';

const trayHeaderEdge = css({
  '[data-approval-containers=interactive] &': { borderBottomWidth: 0 },
});

interface ApprovalTrayProps {
  title: string;
  children: ReactNode;
  maxHeight?: string;
  footer?: ReactNode;
  onDismiss?(): void;
}

export function ApprovalTray({
  title,
  children,
  maxHeight = '78%',
  footer,
  onDismiss,
}: ApprovalTrayProps) {
  const heading = <styled.h2 textStyle="label.01">{title}</styled.h2>;
  const panel = (
    <Stack
      gap="0"
      bg="ink.background-primary"
      borderTopRadius="lg"
      borderTopWidth={1}
      borderColor="ink.border-default"
      style={{ maxHeight }}
      overflow="hidden"
    >
      <Flex
        alignItems="center"
        justifyContent="space-between"
        style={approvalContentInsetStyle}
        py="space.04"
        borderBottomWidth={1}
        borderColor="ink.border-default"
        className={trayHeaderEdge}
      >
        {onDismiss ? <Dialog.Title asChild>{heading}</Dialog.Title> : heading}
        {onDismiss ? (
          <IconButton icon={<CloseIcon variant="small" />} aria-label="Close" onClick={onDismiss} />
        ) : (
          <CloseIcon variant="small" />
        )}
      </Flex>
      <Box overflowY="auto" className={hiddenScrollbar} pb={footer ? 'space.02' : 'space.05'}>
        {children}
      </Box>
      {footer && (
        <Box
          flexShrink={0}
          style={approvalContentInsetStyle}
          pt="space.03"
          pb="space.05"
          className={approvalDivider}
        >
          {footer}
        </Box>
      )}
    </Stack>
  );
  return (
    <Flex
      position="absolute"
      inset={0}
      direction="column"
      justifyContent="flex-end"
      bg="ink.background-overlay"
      zIndex={onDismiss ? 10 : undefined}
    >
      {onDismiss ? (
        <Dialog.Root
          open
          onOpenChange={open => {
            if (!open) onDismiss();
          }}
        >
          <Dialog.Content
            asChild
            aria-describedby={undefined}
            onCloseAutoFocus={event => event.preventDefault()}
            onEscapeKeyDown={event => event.stopPropagation()}
          >
            {panel}
          </Dialog.Content>
        </Dialog.Root>
      ) : (
        panel
      )}
    </Flex>
  );
}

interface ApprovalPanelProps {
  children: ReactNode;
  maxHeight?: string;
  mono?: boolean;
}

export function ApprovalPanel({ children, maxHeight = '176px', mono }: ApprovalPanelProps) {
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
