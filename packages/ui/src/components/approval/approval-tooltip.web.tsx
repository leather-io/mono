import { type PointerEvent, type ReactElement, type ReactNode, useRef, useState } from 'react';

import { css, cx } from 'leather-styles/css';

import { Tooltip } from '../tooltip/index.web';

const tooltipStyle = css({
  '&[data-state]': {
    bg: 'ink.background-secondary',
    border: 'default',
    borderRadius: 'sm',
    color: 'ink.text-primary',
    px: 'space.03',
    py: 'space.02',
    textAlign: 'start',
    textStyle: 'caption.01',
    textWrapStyle: 'pretty',
    overflowWrap: 'anywhere',
    maxWidth: 'min(240px, var(--radix-tooltip-content-available-width))',
  },
});

interface ApprovalTooltipProps {
  children: ReactElement;
  content: ReactNode;
  description?: string;
  pinnable?: boolean;
  side?: 'top' | 'bottom';
}

export function ApprovalTooltip({
  children,
  content,
  description,
  side = 'top',
  pinnable = false,
}: ApprovalTooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pinned = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const openBeforePress = useRef(false);

  function dismissOnPointerExit({ clientX, clientY, pointerType }: PointerEvent) {
    if (pinned.current) return;
    if (pointerType === 'touch' || !trigger.current || !surface.current) return;
    const anchor = trigger.current.getBoundingClientRect();
    const panel = surface.current.getBoundingClientRect();

    if (
      clientX < Math.min(anchor.left, panel.left) ||
      clientX > Math.max(anchor.right, panel.right) ||
      clientY < Math.min(anchor.top, panel.top) ||
      clientY > Math.max(anchor.bottom, panel.bottom)
    ) {
      setIsOpen(false);
    }
  }

  return (
    <Tooltip.Provider>
      <Tooltip.Root
        open={isOpen}
        onOpenChange={open => {
          if (!pinned.current) setIsOpen(open);
        }}
        delayDuration={100}
      >
        <Tooltip.Trigger
          asChild
          ref={trigger}
          onPointerLeave={dismissOnPointerExit}
          onPointerDown={() => {
            openBeforePress.current = isOpen;
          }}
          onClick={event => {
            event.preventDefault();
            if (pinnable) {
              pinned.current = !pinned.current;
              setIsOpen(pinned.current);
              return;
            }
            setIsOpen(event.detail ? !openBeforePress.current : !isOpen);
          }}
        >
          {children}
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            ref={surface}
            aria-label={description}
            side={side}
            align="start"
            sideOffset={4}
            collisionPadding={8}
            className={cx(
              'dark',
              tooltipStyle,
              pinnable && css({ userSelect: 'text', cursor: 'text' })
            )}
            onEscapeKeyDown={event => {
              pinned.current = false;
              event.stopPropagation();
            }}
            onPointerLeave={dismissOnPointerExit}
            onPointerDownOutside={event => {
              if (event.target instanceof Node && trigger.current?.contains(event.target)) {
                event.preventDefault();
                return;
              }
              pinned.current = false;
            }}
          >
            {content}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
