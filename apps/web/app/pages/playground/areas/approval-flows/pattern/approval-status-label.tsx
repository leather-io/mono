import { styled } from 'leather-styles/jsx';

export const ApprovalStatusLabel = styled('span', {
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'space.01',
    textStyle: 'label.03',
  },
  variants: {
    tone: {
      neutral: { color: 'ink.text-subdued' },
      info: { color: 'blue.text-primary' },
      success: { color: 'green.text-primary' },
      warning: { color: 'yellow.text-primary' },
      error: { color: 'red.text-primary' },
    },
  },
  defaultVariants: { tone: 'neutral' },
});
