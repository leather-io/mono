import type { ComponentProps } from 'react';

import { styled } from 'leather-styles/jsx';

import { CheckmarkCircleIcon } from '../../icons/checkmark-circle-icon.web';
import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { ApprovalStatusLabel } from './approval-status-label.web';
import type { ApprovalIdentityContext, ApprovalRequesterContext } from './approval.types.shared';

interface ApprovalIdentityContextProps {
  context: ApprovalIdentityContext;
}

const contextTone = {
  clear: 'success',
  neutral: 'neutral',
  caution: 'warning',
  blocked: 'error',
} satisfies Record<ApprovalIdentityContext['status'], 'success' | 'neutral' | 'warning' | 'error'>;

interface IdentityContextIconProps {
  status: ApprovalIdentityContext['status'];
  size?: number;
}

type ContextIconColor = ComponentProps<typeof InfoCircleIcon>['color'];

interface ContextIcon {
  Icon: typeof InfoCircleIcon;
  color: ContextIconColor;
}

const contextIcons: Record<ApprovalIdentityContext['status'], ContextIcon> = {
  clear: { Icon: CheckmarkCircleIcon, color: 'green.action-primary-default' },
  neutral: { Icon: InfoCircleIcon, color: 'ink.text-subdued' },
  caution: { Icon: ErrorTriangleIcon, color: 'yellow.action-primary-default' },
  blocked: { Icon: ErrorTriangleIcon, color: 'red.action-primary-default' },
};

export function IdentityContextIcon({ status, size = 16 }: IdentityContextIconProps) {
  const { Icon, color } = contextIcons[status];
  return <Icon variant="small" width={size} height={size} color={color} />;
}

export function ApprovalIdentityContextLabel({ context }: ApprovalIdentityContextProps) {
  return (
    <ApprovalStatusLabel tone={contextTone[context.status]}>
      <IdentityContextIcon status={context.status} />
      {context.label}
    </ApprovalStatusLabel>
  );
}

interface ApprovalIdentityContextMarkProps {
  context?: ApprovalRequesterContext;
}

export function ApprovalIdentityContextMark({ context }: ApprovalIdentityContextMarkProps) {
  return (
    <styled.span
      display="inline-flex"
      alignItems="center"
      flexShrink={0}
      lineHeight={0}
      mt="space.01"
      aria-hidden
    >
      <IdentityContextIcon status={context?.status ?? 'neutral'} size={12} />
    </styled.span>
  );
}
