import { css } from 'leather-styles/css';

export const approvalGroupSurface = css({
  bg: 'ink.background-primary',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'md',
});

export const approvalInteractiveTrigger = css({
  px: 'space.03',
  py: 'space.02',
  minHeight: '40px',
  borderRadius: 'md',
  bg: 'ink.component-background-default',
  '&:hover': {
    backgroundImage:
      'linear-gradient(token(colors.ink.component-background-hover), token(colors.ink.component-background-hover))',
  },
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

export const approvalVisibleScrollbar = css({
  '&::-webkit-scrollbar': { width: '8px' },
  '&::-webkit-scrollbar-thumb': { bg: 'ink.text-subdued', borderRadius: 'round' },
});
