import { css } from 'leather-styles/css';

export const approvalGroupSurface = css({
  bg: 'ink.background-primary',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'md',
});

export const approvalFieldDividers = css({
  '& > :not(:last-child)': { '--approval-field-padding-end': 'token(spacing.space.04)' },
  '& > * + *': {
    '--approval-field-padding-start': 'token(spacing.space.04)',
    borderTopWidth: 1,
    borderColor: 'var(--approval-field-divider-color, token(colors.ink.border-default))',
  },
});

export const approvalDimmedDigits = css({
  color: 'color-mix(in srgb, currentColor 62%, token(colors.ink.background-primary))',
});
