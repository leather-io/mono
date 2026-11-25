import type { FocusEvent, ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Box } from 'leather-styles/jsx';
import { token } from 'leather-styles/tokens';

const previewGutter = token('spacing.space.04');
const previewFrameStyles = css({
  '--approval-preview-overlay-height': `max(0px, calc(100dvh - var(--canvas-toolbar-height, 0px) - 2 * ${previewGutter}))`,
  scrollMarginBlockEnd: 'space.04',
});

function revealPreviewOverlay(event: FocusEvent<HTMLDivElement>) {
  if (!(event.target instanceof HTMLElement)) return;
  const frame = event.currentTarget;
  const overlay = event.target.closest('[role=dialog]');
  if (!(overlay instanceof HTMLElement) || !frame.contains(overlay)) return;
  if (event.relatedTarget instanceof Node && overlay.contains(event.relatedTarget)) return;

  requestAnimationFrame(() => {
    if (!overlay.isConnected) return;
    const bottom = frame.getBoundingClientRect().bottom;
    const top = bottom - overlay.offsetHeight;
    const toolbar = document.querySelector('[data-canvas-sticky]');
    const toolbarBottom = toolbar?.getBoundingClientRect().bottom ?? 0;
    const gutter = Number.parseFloat(previewGutter);
    if (top >= toolbarBottom + gutter && bottom <= window.innerHeight - gutter) return;
    frame.scrollIntoView({ block: 'end', inline: 'nearest', behavior: 'instant' });
  });
}

interface ApprovalExampleFrameProps {
  children: ReactNode;
}

export function ApprovalExampleFrame({ children }: ApprovalExampleFrameProps) {
  return (
    <Box
      data-approval-example-frame
      className={previewFrameStyles}
      width="100%"
      maxWidth="popupWidth"
      height="popupHeight"
      mx="auto"
      overflow="hidden"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="sm"
      onFocusCapture={revealPreviewOverlay}
    >
      {children}
    </Box>
  );
}
