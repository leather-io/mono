import { css } from 'leather-styles/css';

export const approvalGroupSurface = css({
  bg: 'ink.background-primary',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'md',
});

export const approvalFocusRing = css({
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '2px',
  },
});

export const approvalInkFocusRing = css({
  _focusVisible: { outline: '2px solid', outlineColor: 'ink.text-primary' },
});
