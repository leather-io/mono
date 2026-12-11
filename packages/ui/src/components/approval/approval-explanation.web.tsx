import { type ReactNode, useRef, useState } from 'react';

import { css } from 'leather-styles/css';
import { Stack, styled } from 'leather-styles/jsx';

import { Popover } from '../popover/index.web';
import { Pressable } from '../pressable/pressable.web';

interface ApprovalExplanationProps {
  label: 'Why this matters' | 'Estimate';
  children: ReactNode;
}

export function ApprovalExplanation({ label, children }: ApprovalExplanationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isRestoringFocus = useRef(false);
  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>
        <Pressable
          type="button"
          className={css({
            textStyle: label === 'Estimate' ? 'label.03' : 'caption.01',
            color: label === 'Estimate' ? 'blue.action-primary-default' : 'ink.text-primary',
            textDecoration: 'underline',
            textUnderlineOffset: '3px',
            px: label === 'Estimate' ? '0' : 'space.01',
            cursor: 'pointer',
          })}
          onClick={event => {
            event.preventDefault();
            setIsOpen(true);
          }}
          onPointerEnter={event => {
            if (event.pointerType === 'mouse') setIsOpen(true);
          }}
          onFocus={event => {
            if (!isRestoringFocus.current && event.currentTarget.matches(':focus-visible')) {
              setIsOpen(true);
            }
          }}
        >
          {label}
        </Pressable>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="top"
          align="start"
          aria-label={label}
          onOpenAutoFocus={event => event.preventDefault()}
          onEscapeKeyDown={event => event.stopPropagation()}
          onCloseAutoFocus={() => {
            isRestoringFocus.current = true;
            queueMicrotask(() => {
              isRestoringFocus.current = false;
            });
          }}
        >
          <Stack gap="space.02" maxWidth="280px">
            <styled.p textStyle="caption.01" color="ink.text-primary" textWrapStyle="pretty">
              {children}
            </styled.p>
            <Popover.Close asChild>
              <Pressable
                type="button"
                className={css({
                  textStyle: 'label.03',
                  minHeight: '44px',
                  alignSelf: 'flex-start',
                  cursor: 'pointer',
                  color: 'ink.text-primary',
                })}
              >
                Close
              </Pressable>
            </Popover.Close>
          </Stack>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
