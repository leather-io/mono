import { useSyncExternalStore } from 'react';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

export function readReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

export function usePrefersReducedMotion(serverSnapshot: boolean) {
  return useSyncExternalStore(subscribeReducedMotion, readReducedMotion, () => serverSnapshot);
}
