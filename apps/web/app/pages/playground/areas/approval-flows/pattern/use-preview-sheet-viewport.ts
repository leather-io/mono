import { useLayoutEffect, useRef } from 'react';

import { token } from 'leather-styles/tokens';

const gutter = Number.parseFloat(token('spacing.space.04'));
const minimumSheetHeight = 256;

function fitPreviewSheet(shell: HTMLElement, frame: Element) {
  const toolbar = document.querySelector('[data-canvas-sticky]');

  function update() {
    const bounds = shell.getBoundingClientRect();
    const top = (toolbar?.getBoundingClientRect().bottom ?? 0) + gutter;
    const bottom = window.innerHeight - gutter;
    const visibleHeight = Math.max(0, Math.min(bounds.bottom, bottom) - Math.max(bounds.top, top));
    const bottomInset = Math.max(0, bounds.bottom - bottom);
    shell.style.setProperty('--approval-preview-overlay-height', `${visibleHeight}px`);
    shell.style.setProperty('--approval-preview-overlay-bottom', `${bottomInset}px`);
    return { visibleHeight, viewportHeight: bottom - top };
  }

  const { visibleHeight, viewportHeight } = update();
  if (visibleHeight < Math.min(minimumSheetHeight, viewportHeight)) {
    frame.scrollIntoView({ block: 'end', inline: 'nearest', behavior: 'instant' });
    update();
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  const observer = new ResizeObserver(update);
  observer.observe(shell);
  if (toolbar) observer.observe(toolbar);

  return () => {
    observer.disconnect();
    window.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
    shell.style.removeProperty('--approval-preview-overlay-height');
    shell.style.removeProperty('--approval-preview-overlay-bottom');
  };
}

export function usePreviewSheetViewport(hasOverlay: boolean) {
  const shellRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    if (!hasOverlay || !shell) return;
    const frame = shell.closest('[data-approval-example-frame]');
    if (!frame) return;
    return fitPreviewSheet(shell, frame);
  }, [hasOverlay]);

  return shellRef;
}
