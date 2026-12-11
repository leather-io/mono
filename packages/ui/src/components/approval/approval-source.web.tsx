import type { ReactNode } from 'react';

import { Box } from 'leather-styles/jsx';

import { CheckmarkCircleIcon } from '../../icons/checkmark-circle-icon.web';
import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { ApprovalCheckRow } from './approval-notices.web';

type ApprovalSourceStatus = 'clear' | 'neutral' | 'caution' | 'blocked';

interface SourceStatusIconProps {
  status: ApprovalSourceStatus;
}

function SourceStatusIcon({ status }: SourceStatusIconProps) {
  if (status === 'clear') {
    return <CheckmarkCircleIcon variant="small" color="green.action-primary-default" />;
  }
  if (status === 'caution') {
    return <ErrorTriangleIcon variant="small" color="yellow.action-primary-default" />;
  }
  if (status === 'blocked') {
    return <ErrorTriangleIcon variant="small" color="red.action-primary-default" />;
  }
  return <InfoCircleIcon variant="small" color="ink.text-subdued" />;
}

interface ApprovalSourceCheckProps {
  status: ApprovalSourceStatus;
  title: string;
  caption?: ReactNode;
}

export function ApprovalSourceCheck({ status, title, caption }: ApprovalSourceCheckProps) {
  return (
    <Box data-source-status={status}>
      <ApprovalCheckRow
        icon={<SourceStatusIcon status={status} />}
        title={title}
        caption={caption}
      />
    </Box>
  );
}
