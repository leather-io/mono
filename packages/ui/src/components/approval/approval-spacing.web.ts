import { token } from 'leather-styles/tokens';

const approvalSectionGap = token.var('spacing.space.03');
export const approvalInset = token.var('spacing.space.05');

export const approvalContentInsetStyle = { paddingInline: approvalInset };
export const approvalLabelValueGapStyle = {
  rowGap: `var(--approval-label-value-gap, ${approvalSectionGap})`,
};
