import type { CSSProperties } from 'react';

import { token } from 'leather-styles/tokens';

const approvalCompactGap = token.var('spacing.space.02');

export const approvalSectionGap = token.var('spacing.space.03');
export const approvalInset = token.var('spacing.space.05');

interface ApprovalSpacingStyle extends CSSProperties {
  [variable: `--approval-${string}`]: string;
}

export const approvalContentInsetStyle = { paddingInline: approvalInset };
export const approvalSectionGapStyle = { rowGap: approvalSectionGap };
export const approvalCompactRowsStyle: ApprovalSpacingStyle = {
  '--approval-label-value-gap': approvalCompactGap,
};

export const approvalFieldPaddingStyle = {
  paddingBlockStart: `var(--approval-field-padding-start, ${token.var('spacing.space.02')})`,
  paddingBlockEnd: `var(--approval-field-padding-end, ${token.var('spacing.space.02')})`,
};
