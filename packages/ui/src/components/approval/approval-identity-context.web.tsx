import { CheckmarkCircleIcon } from '../../icons/checkmark-circle-icon.web';
import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { ApprovalStatusLabel } from './approval-status-label.web';

export interface ApprovalIdentityContext {
  status: 'clear' | 'neutral' | 'caution';
  label: string;
}

interface ApprovalIdentityContextProps {
  context: ApprovalIdentityContext;
}

const contextTone = {
  clear: 'success',
  neutral: 'neutral',
  caution: 'warning',
} satisfies Record<ApprovalIdentityContext['status'], 'success' | 'neutral' | 'warning'>;

function IdentityContextIcon({ context }: ApprovalIdentityContextProps) {
  if (context.status === 'clear') {
    return <CheckmarkCircleIcon variant="small" color="green.action-primary-default" />;
  }
  if (context.status === 'caution') {
    return <ErrorTriangleIcon variant="small" color="yellow.action-primary-default" />;
  }
  return <InfoCircleIcon variant="small" color="ink.text-subdued" />;
}

export function ApprovalIdentityContextLabel({ context }: ApprovalIdentityContextProps) {
  return (
    <ApprovalStatusLabel tone={contextTone[context.status]}>
      <IdentityContextIcon context={context} />
      {context.label}
    </ApprovalStatusLabel>
  );
}
