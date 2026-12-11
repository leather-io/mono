import type { ReactNode } from 'react';

import type { FeeSpeed } from '../fee-speed-icon/fee-speed-icon.types.shared';
import { FeeSpeedIcon } from '../fee-speed-icon/fee-speed-icon.web';

const feeSpeedIconSize = 20;

interface ApprovalFeeIconProps {
  icon?: ReactNode;
  speed?: FeeSpeed;
  size?: number;
}

export function ApprovalFeeIcon({ icon, speed = 'custom', size }: ApprovalFeeIconProps) {
  if (icon) return icon;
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
