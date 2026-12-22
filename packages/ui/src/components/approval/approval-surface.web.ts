import { css } from 'leather-styles/css';
import { token } from 'leather-styles/tokens';

import { approvalInset, approvalSectionGap } from './approval-spacing.web';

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

export const approvalFocusRing = css({
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '2px',
  },
});

export const approvalInsetFocusRing = css({
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '-2px',
  },
});

export const approvalNoOutline = css({ outline: 'none' });

export const approvalInkFocusRing = css({
  _focusVisible: { outline: '2px solid', outlineColor: 'ink.text-primary' },
});

export const approvalSectionMark = { 'data-approval-section': '' };
export const approvalExternalHeadingMark = { 'data-external-heading': '' };
export const approvalCalloutMark = { 'data-approval-callout': '' };

export const approvalSectionBeforeStyle = {
  paddingBlockStart: `var(--approval-section-before, ${approvalSectionGap})`,
};

export const approvalSectionBoundary = css({
  overflowWrap: 'anywhere',
  '--approval-note-inset': '0px',
  '[data-approval-section] + &': {
    '--approval-section-before': '0px',
    '&[data-external-heading]': {
      '--approval-section-before': 'token(spacing.space.03)',
    },
  },
  '[data-approval-callout] + &': {
    '--approval-section-before': 'token(spacing.space.05)',
  },

  '& button': { scrollMarginBlock: 'token(spacing.space.01)' },
});

export const approvalFlushNextSection = css({
  '& + [data-approval-section]': { '--approval-section-before': '0px' },
});

export const approvalNoteInsetStyle = {
  paddingInline: `var(--approval-note-inset, ${approvalInset})`,
};

export const approvalFieldPaddingStyle = {
  paddingBlockStart: `var(--approval-field-padding-start, ${token.var('spacing.space.02')})`,
  paddingBlockEnd: `var(--approval-field-padding-end, ${token.var('spacing.space.02')})`,
};

export const approvalHiddenFieldDividers = css({
  '--approval-field-divider-color': 'token(colors.ink.border-transparent)',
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
