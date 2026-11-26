import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

import { token } from 'leather-styles/tokens';

import { eagleRotation, eagleTranslation, feePoseAnimations } from './fee-pose-frames';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const animationTiming = { dur: '6s', repeatCount: 'indefinite', calcMode: 'spline' };

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(reducedMotionQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function readReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches;
}

function readServerReducedMotion() {
  return true;
}

interface FeePoseIconProps {
  speed: keyof typeof feePoseAnimations;
  playing: boolean;
}

export function FeePoseIcon({ speed, playing }: FeePoseIconProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    readReducedMotion,
    readServerReducedMotion
  );
  const { restPath, values, keyTimes, keySplines } = feePoseAnimations[speed];
  const isEagle = speed === 'fast';
  const timing = { ...animationTiming, keyTimes, keySplines };

  useLayoutEffect(() => {
    const svg = svgRef.current;
    svg?.pauseAnimations?.();
    svg?.setCurrentTime?.(0);
  }, [reducedMotion]);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (playing && !reducedMotion) {
      svg?.unpauseAnimations?.();
    } else {
      svg?.pauseAnimations?.();
    }
  }, [playing, reducedMotion]);

  return (
    <svg
      ref={svgRef}
      width={32}
      height={32}
      viewBox="0 0 32 32"
      fill="none"
      color={token('colors.ink.action-primary-default')}
      aria-hidden="true"
    >
      <g>
        {!reducedMotion && isEagle && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values={eagleTranslation}
            {...timing}
          />
        )}
        <path
          d={restPath}
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap={isEagle ? 'round' : undefined}
        >
          {!reducedMotion && <animate attributeName="d" values={values} {...timing} />}
          {!reducedMotion && isEagle && (
            <animateTransform
              attributeName="transform"
              type="rotate"
              values={eagleRotation}
              {...timing}
            />
          )}
        </path>
      </g>
    </svg>
  );
}
