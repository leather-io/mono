import { type ReactNode, useRef } from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Stack, styled } from 'leather-styles/jsx';
import { Dialog } from 'radix-ui';

import { approvalContentInsetStyle } from './approval-spacing';
import styles from './approval-tray.module.css';

interface ApprovalLedgerSheetProps {
  children: ReactNode;
  title: string;
  description: string;
  isInteractive: boolean;
  onDismiss?(): void;
}

const sheetStyle = css({
  position: 'absolute',
  bottom: 'var(--approval-preview-overlay-bottom, 0px)',
  left: 0,
  right: 0,
  height: '86%',
  maxHeight: 'min(calc(100% - 64px), var(--approval-preview-overlay-height, 100%))',
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
  bg: 'ink.background-primary',
  color: 'ink.text-primary',
  borderTopRadius: '20px',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  boxShadow: '0 -8px 32px rgb(0 0 0 / 12%)',
  overflow: 'hidden',
  outline: 'none',
});

const scrimStyle = css({
  position: 'absolute',
  inset: 0,
  bg: 'rgb(0 0 0 / 24%)',
});

export function ApprovalLedgerSheet({
  children,
  title,
  description,
  isInteractive,
  onDismiss,
}: ApprovalLedgerSheetProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLElement | null>(null);
  const ownsFocus = useRef(false);
  const heading = (
    <Stack style={approvalContentInsetStyle} pt="space.05" pb="space.03" flexShrink={0}>
      {isInteractive ? (
        <Dialog.Title
          ref={titleRef}
          tabIndex={-1}
          className={css({ textStyle: 'label.01', outline: 'none' })}
        >
          {title}
        </Dialog.Title>
      ) : (
        <styled.h2 textStyle="label.01">{title}</styled.h2>
      )}
    </Stack>
  );
  return (
    <Box
      position="absolute"
      inset={0}
      zIndex={10}
      data-approval-zone="ledger-sheet"
      className={isInteractive ? styles.trayFrame : undefined}
    >
      <Box className={cx(scrimStyle, isInteractive && styles.trayScrim)} aria-hidden="true" />
      {isInteractive ? (
        <Dialog.Root open modal={false}>
          <Dialog.Content
            ref={contentRef}
            className={cx(sheetStyle, styles.trayPanel)}
            onOpenAutoFocus={event => {
              event.preventDefault();
              const frame = titleRef.current?.closest('[data-approval-shell]');
              if (frame instanceof HTMLElement) frameRef.current = frame;
              titleRef.current?.focus({ preventScroll: true });
            }}
            onCloseAutoFocus={event => {
              event.preventDefault();
              if (!ownsFocus.current) return;
              const trigger = frameRef.current?.querySelector<HTMLButtonElement>(
                '[data-approval-zone="footer"] button:last-child:not([disabled])'
              );
              const intent = frameRef.current?.querySelector<HTMLHeadingElement>('h1');
              (trigger ?? intent)?.focus({ preventScroll: true });
            }}
            onFocusCapture={() => {
              ownsFocus.current = true;
            }}
            onBlurCapture={event => {
              if (
                event.relatedTarget instanceof Node &&
                !contentRef.current?.contains(event.relatedTarget)
              ) {
                ownsFocus.current = false;
              }
            }}
            onInteractOutside={event => event.preventDefault()}
            onEscapeKeyDown={event => {
              event.preventDefault();
              event.stopPropagation();
              onDismiss?.();
            }}
          >
            {heading}
            <Dialog.Description className={css({ srOnly: true })}>{description}</Dialog.Description>
            <Box display="flex" flex="1" minHeight={0}>
              {children}
            </Box>
          </Dialog.Content>
        </Dialog.Root>
      ) : (
        <Box className={sheetStyle}>
          {heading}
          <Box display="flex" flex="1" minHeight={0}>
            {children}
          </Box>
        </Box>
      )}
    </Box>
  );
}
