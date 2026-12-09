import { styled } from 'leather-styles/jsx';

import { CheckmarkCircleIcon, ErrorTriangleIcon, InfoCircleIcon } from '@leather.io/ui';

import { ApprovalStatusLabel } from './approval-status-label';

export interface ApprovalIdentityContext {
  status: 'clear' | 'neutral' | 'caution' | 'blocked';
  label: string;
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

function IdentityContextIcon({ context }: ApprovalIdentityContextProps) {
  if (context.status === 'clear') {
    return <CheckmarkCircleIcon variant="small" color="green.action-primary-default" />;
  }
  if (context.status === 'caution') {
    return <ErrorTriangleIcon variant="small" color="yellow.action-primary-default" />;
  }
  if (context.status === 'blocked') {
    return <ErrorTriangleIcon variant="small" color="red.action-primary-default" />;
  }
  return <InfoCircleIcon variant="small" color="ink.text-subdued" />;
}

export function ApprovalIdentityContextLabel({ context }: ApprovalIdentityContextProps) {
  return (
    <ApprovalStatusLabel
      title={context.description}
      tone={contextTone[context.status]}
      data-identity-context={context.status}
    >
      <IdentityContextIcon context={context} />
      {context.label}
    </ApprovalStatusLabel>
  );
}

export function ApprovalIdentityContextMark({ context }: ApprovalIdentityContextProps) {
  return (
    <styled.span
      display="inline-flex"
      alignItems="center"
      flexShrink={0}
      lineHeight={0}
      role="img"
      aria-label={`${context.label}. ${context.description}`}
      title={`${context.label}. ${context.description}`}
      data-identity-context={context.status}
    >
      <IdentityContextIcon context={context} />
    </styled.span>
  );
}
