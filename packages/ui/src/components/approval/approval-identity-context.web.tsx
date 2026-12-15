import { styled } from 'leather-styles/jsx';

import { CheckmarkCircleIcon } from '../../icons/checkmark-circle-icon.web';
import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { ApprovalStatusLabel } from './approval-status-label.web';

export interface ApprovalIdentityContext {
  status: 'clear' | 'neutral' | 'caution' | 'blocked';
  label: string;
}

export interface ApprovalRequesterContext extends ApprovalIdentityContext {
  kind?: 'new-site';
  description: string;
}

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

export function IdentityContextIcon({ status, size = 16 }: IdentityContextIconProps) {
  if (status === 'clear') {
    return (
      <CheckmarkCircleIcon
        variant="small"
        width={size}
        height={size}
        color="green.action-primary-default"
      />
    );
  }
  if (status === 'caution') {
    return (
      <ErrorTriangleIcon
        variant="small"
        width={size}
        height={size}
        color="yellow.action-primary-default"
      />
    );
  }
  if (status === 'blocked') {
    return (
      <ErrorTriangleIcon
        variant="small"
        width={size}
        height={size}
        color="red.action-primary-default"
      />
    );
  }
  return <InfoCircleIcon variant="small" width={size} height={size} color="ink.text-subdued" />;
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
