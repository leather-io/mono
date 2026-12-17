import { useId, useLayoutEffect, useRef, useState } from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { hasVisibleCharacter } from './approval-format.shared';
import { useApprovalShellParts } from './approval-shell.web';
import { approvalGroupSurface, approvalVisibleScrollbar } from './approval-surface.web';

const focusRing = css({
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '-2px',
  },
});
const panelScroller = css({
  minWidth: 0,
  whiteSpace: 'break-spaces',
  overflowWrap: 'anywhere',
  unicodeBidi: 'isolate',
});
const defaultPanelMaxHeight = '176px';
const noPanelTextLabel = 'No visible text';
const panelScrollHint = 'Scroll to read all';
const panelScrollerLabel = 'Scrollable text';

interface ApprovalPanelProps {
  children: string;
  maxHeight?: string;
  isMono?: boolean;
  label?: string;
}

export function ApprovalPanel({
  children,
  maxHeight = defaultPanelMaxHeight,
  isMono,
  label,
}: ApprovalPanelProps) {
  const labelId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { hasScroller } = useApprovalShellParts();
  const [isOverflowing, setIsOverflowing] = useState(false);
  const hasText = hasVisibleCharacter(children);
  const isCapped = !hasScroller;

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !isCapped) return undefined;
    setIsOverflowing(scroller.scrollHeight > scroller.clientHeight);
    const observer = new ResizeObserver(() =>
      setIsOverflowing(scroller.scrollHeight > scroller.clientHeight)
    );
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [children, isCapped]);

  const isScrolling = isCapped && isOverflowing;

  return (
    <Stack
      gap="space.02"
      px="space.04"
      py="space.03"
      minWidth={0}
      className={approvalGroupSurface}
      role={label ? 'group' : undefined}
      aria-labelledby={label ? labelId : undefined}
    >
      {(label || isScrolling) && (
        <Flex alignItems="center" justifyContent="space-between" gap="space.03" flexWrap="wrap">
          {label && (
            <styled.span
              id={labelId}
              textStyle="label.03"
              color="ink.text-subdued"
              minWidth={0}
              overflowWrap="anywhere"
            >
              {label}
            </styled.span>
          )}
          {isScrolling && (
            <styled.span textStyle="caption.01" color="ink.text-subdued" marginLeft="auto">
              {panelScrollHint}
            </styled.span>
          )}
        </Flex>
      )}
      <Box
        ref={scrollerRef}
        style={isCapped ? { maxHeight } : undefined}
        overflowY={isCapped ? 'auto' : undefined}
        textStyle={isMono ? 'code' : 'body.02'}
        color={hasText ? 'ink.text-primary' : 'ink.text-subdued'}
        role={isScrolling ? 'group' : undefined}
        aria-label={isScrolling ? panelScrollerLabel : undefined}
        tabIndex={isScrolling ? 0 : undefined}
        className={cx(panelScroller, approvalVisibleScrollbar, focusRing)}
      >
        {hasText ? children : noPanelTextLabel}
      </Box>
    </Stack>
  );
}
