import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

import { token } from 'leather-styles/tokens';

import {
  eagleRestTransform,
  eagleRotation,
  eagleTranslation,
  feePoseAnimations,
} from './fee-pose-frames';
import { rabbitPoseParts } from './fee-rabbit-poses';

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
  speed: 'standard' | 'fast';
  playing: boolean;
}

export function FeePoseIcon({ speed, playing }: FeePoseIconProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    readReducedMotion,
    readServerReducedMotion
  );
  const { keyTimes, keySplines } = feePoseAnimations.fast;
  const isEagle = speed === 'fast';
  const timing = { ...animationTiming, keyTimes, keySplines };
  const parts = isEagle ? [feePoseAnimations.fast] : rabbitPoseParts;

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
      viewBox={isEagle ? '0 0 32 32' : '0 -2 32 32'}
      fill="none"
      color={token('colors.ink.action-primary-default')}
      aria-hidden="true"
    >
      {isEagle && !reducedMotion && (
        <g fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
          {['M7 22l-2 -4', 'M28 13l-1.5 -3'].map((line, index) => (
            <path key={line} d={line} opacity="0">
              <animateTransform
                attributeName="transform"
                type="translate"
                values="1.5 3;-1.5 -3"
                dur="0.7s"
                begin={`${index * 0.35}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                values="0;0.4;0;0"
                keyTimes="0;0.2;0.7;1"
                dur="0.7s"
                begin={`${index * 0.35}s`}
                repeatCount="indefinite"
              />
            </path>
          ))}
        </g>
      )}
      <g>
        {!reducedMotion && isEagle && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values={eagleTranslation}
            {...timing}
          />
        )}
        {parts.map(part => (
          <path
            key={part.restPath}
            transform={isEagle ? eagleRestTransform : undefined}
            d={part.restPath}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {!reducedMotion && (
              <animate
                attributeName="d"
                values={part.values}
                {...animationTiming}
                keyTimes={part.keyTimes}
                keySplines={part.keySplines}
              />
            )}
            {!reducedMotion && isEagle && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                values={eagleRotation}
                {...timing}
              />
            )}
          </path>
        ))}
      </g>
    </svg>
  );
}
