import type { ReactNode } from 'react';

import { IdentityContextIcon } from './approval-identity-context.web';
import { ApprovalCheckRow } from './approval-notices.web';
import type { ApprovalIdentityContext } from './approval.types.shared';

interface ApprovalSourceCheckProps {
  status: ApprovalIdentityContext['status'];
  title: string;
  caption?: ReactNode;
}

export function ApprovalSourceCheck({ status, title, caption }: ApprovalSourceCheckProps) {
  return (
    <ApprovalCheckRow
      icon={<IdentityContextIcon status={status} />}
      title={title}
      caption={caption}
    />
  );
}
