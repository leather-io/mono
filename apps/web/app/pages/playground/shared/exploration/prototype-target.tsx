import type { ReactNode } from 'react';

import { Box } from 'leather-styles/jsx';

interface PrototypeTargetProps {
  id: string;
  selector?: string;
  children: ReactNode;
}

export function PrototypeTarget({ id, selector, children }: PrototypeTargetProps) {
  return (
    <Box display="contents" data-proto-target={id} data-proto-select={selector}>
      {children}
    </Box>
  );
}

export interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function unionRect(elements: Element[]) {
  const rects = elements
    .map(element => element.getBoundingClientRect())
    .filter(rect => rect.width > 0 && rect.height > 0);
  if (rects.length === 0) return undefined;
  const top = Math.min(...rects.map(rect => rect.top));
  const left = Math.min(...rects.map(rect => rect.left));
  const right = Math.max(...rects.map(rect => rect.right));
  const bottom = Math.max(...rects.map(rect => rect.bottom));
  return { top, left, right, bottom };
}

function boxOf(element: Element) {
  const selector = element.getAttribute('data-proto-select');
  const selected = selector ? element.querySelector(selector) : null;
  if (selected) return unionRect([selected]);
  return unionRect([element]) ?? unionRect([...element.children]);
}

export function measureTarget(root: HTMLElement, id: string, scale: number) {
  const origin = root.getBoundingClientRect();
  for (const element of root.querySelectorAll(`[data-proto-target="${CSS.escape(id)}"]`)) {
    const box = boxOf(element);
    if (!box) continue;
    const top = Math.max(box.top, origin.top);
    const left = Math.max(box.left, origin.left);
    const bottom = Math.min(box.bottom, origin.bottom);
    const right = Math.min(box.right, origin.right);
    if (bottom - top < 2 || right - left < 2) continue;
    const rect: TargetRect = {
      top: (top - origin.top) / scale,
      left: (left - origin.left) / scale,
      width: (right - left) / scale,
      height: (bottom - top) / scale,
    };
    return rect;
  }
  return undefined;
}
