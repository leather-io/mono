import type { ReactNode } from 'react';

import { Stack, styled } from 'leather-styles/jsx';

import { approvalCompactRowsStyle } from './approval-spacing.web';
import { approvalFieldDividers } from './approval-surface.web';

interface ApprovalDetailGroupsProps {
  children: ReactNode;
}

export function ApprovalDetailGroups({ children }: ApprovalDetailGroupsProps) {
  return (
    <Stack
      gap="space.05"
      style={approvalCompactRowsStyle}
      py="space.02"
      css={{
        '--approval-field-divider-color': 'token(colors.ink.border-transparent)',
        '& > * + * > h3': { paddingTop: 'space.02' },
        '& > * + *': {
          position: 'relative',
          _before: {
            content: '""',
            position: 'absolute',
            insetInline: 'calc(-1 * token(spacing.space.04))',
            top: 'calc(-1 * token(spacing.space.03))',
            borderTopWidth: 1,
            borderColor: 'ink.border-default',
            pointerEvents: 'none',
          },
        },
      }}
    >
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
      <styled.h3 textStyle="label.02" overflowWrap="anywhere">
        {label}
      </styled.h3>
      <Stack gap="0" className={approvalFieldDividers}>
        {children}
      </Stack>
    </Stack>
  );
}
