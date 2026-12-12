import type { CSSProperties } from 'react';

import { token } from 'leather-styles/tokens';

type ApprovalSpacingToken =
  | 'space.01'
  | 'space.02'
  | 'space.03'
  | 'space.04'
  | 'space.05'
  | 'space.06';

type ApprovalSpacingRole = 'compact' | 'standalone' | 'section' | 'inset';

interface ApprovalSpacingField {
  variable: `--approval-${string}`;
  defaultToken: ApprovalSpacingToken;
}

const approvalSpacingFields: Record<ApprovalSpacingRole, ApprovalSpacingField> = {
  compact: {
    variable: '--approval-compact-gap',
    defaultToken: 'space.02',
  },
  standalone: {
    variable: '--approval-standalone-gap',
    defaultToken: 'space.03',
  },
  section: {
    variable: '--approval-section-gap',
    defaultToken: 'space.03',
  },
  inset: {
    variable: '--approval-screen-inset',
    defaultToken: 'space.05',
  },
};

export function approvalSpacingValue(role: ApprovalSpacingRole) {
  const { variable, defaultToken } = approvalSpacingFields[role];
  return `var(${variable}, ${token.var(`spacing.${defaultToken}`)})`;
}

interface ApprovalSpacingStyle extends CSSProperties {
  [variable: `--approval-${string}`]: string;
}

export const approvalScreenInsetStyle: ApprovalSpacingStyle = {
  '--approval-screen-inset': token.var('spacing.space.05'),
};
export const approvalContentInsetStyle = { paddingInline: approvalSpacingValue('inset') };
export const approvalSectionGapStyle = { rowGap: approvalSpacingValue('section') };
export const approvalCompactRowsStyle: ApprovalSpacingStyle = {
  '--approval-label-value-gap': approvalSpacingValue('compact'),
};

export const approvalFieldPaddingStyle = {
  paddingBlockStart: `var(--approval-field-padding-start, ${token.var('spacing.space.02')})`,
  paddingBlockEnd: `var(--approval-field-padding-end, ${token.var('spacing.space.02')})`,
};
