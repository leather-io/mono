import type { ReactNode } from 'react';

import { CoinsStackIcon, FeeSpeedIcon } from '@leather.io/ui';

import type { ApprovalFeeSpeed } from './approval-direction';

const feeSpeedIconSize = 20;

interface ApprovalFeeIconProps {
  icon?: ReactNode;
  speed?: ApprovalFeeSpeed;
  size?: number;
}

export function ApprovalFeeIcon({ icon, speed, size }: ApprovalFeeIconProps) {
  if (icon) return icon;
  if (!speed) {
    return <CoinsStackIcon variant="small" color="ink.text-subdued" width={size} height={size} />;
  }
  return (
    <FeeSpeedIcon
      speed={speed}
      color="ink.text-primary"
      width={size ?? feeSpeedIconSize}
      height={size ?? feeSpeedIconSize}
      aria-hidden
    />
  );
}
