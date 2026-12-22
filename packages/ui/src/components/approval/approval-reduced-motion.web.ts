const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export function readReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}
