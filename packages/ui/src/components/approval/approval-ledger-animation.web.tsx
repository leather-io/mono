import { useEffect, useRef } from 'react';

import Lottie, { type LottieRefCurrentProps } from 'lottie-react';

import animationData from '../../assets/ledger/plugged-in-cable-bright.lottie.json';
import { usePrefersReducedMotion } from './approval-reduced-motion.web';

const connectedFrame = 90;
const connectionSegment: [number, number] = [0, 93];
const fullBleedRendererSettings = {
  preserveAspectRatio: 'xMidYMid slice',
  viewBoxSize: '-1200 0 3278 480',
};

interface ApprovalLedgerAnimationProps {
  isAnimated: boolean;
}

export function ApprovalLedgerAnimation({ isAnimated }: ApprovalLedgerAnimationProps) {
  const player = useRef<LottieRefCurrentProps | null>(null);
  const isReducedMotion = usePrefersReducedMotion(true);
  const shouldPlay = isAnimated && !isReducedMotion;

  function updatePlayback() {
    if (shouldPlay) {
      player.current?.playSegments(connectionSegment, true);
    } else {
      player.current?.goToAndStop(connectedFrame, true);
    }
  }

  useEffect(updatePlayback, [shouldPlay]);

  return (
    <Lottie
      animationData={animationData}
      lottieRef={player}
      loop={shouldPlay}
      autoplay={false}
      onDOMLoaded={updatePlayback}
      rendererSettings={fullBleedRendererSettings}
      style={{ width: '100%', height: '100%' }}
    />
  );
}
