import type { ReactNode } from 'react';

import { Stack, styled } from 'leather-styles/jsx';

import { approvalCompactRowsStyle } from './approval-spacing';
import { approvalFieldDividers } from './approval-surface';

export function ApprovalDetailGroups({ children }: { children: ReactNode }) {
  return (
    <Stack gap="space.05" style={approvalCompactRowsStyle} py="space.02">
      {children}
    </Stack>
  );
}

interface ApprovalDetailGroupProps {
  label: string;
  children: ReactNode;
}

export function ApprovalDetailGroup({ label, children }: ApprovalDetailGroupProps) {
  return (
    <Stack gap="space.02">
      <styled.h3 textStyle="label.02">{label}</styled.h3>
      <Stack gap="0" className={approvalFieldDividers}>
        {children}
      </Stack>
    </Stack>
  );
}
