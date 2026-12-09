import type { ReactNode } from 'react';

import { type RecipeVariantProps, cva } from 'leather-styles/css';
import { type HTMLStyledProps, styled } from 'leather-styles/jsx';

const badgeRecipe = cva({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 'space.01',
    borderRadius: 'round',
    maxWidth: 'fit-content',
    textStyle: 'label.03',
    px: 'space.02',
    '&[data-badge-icon]': { paddingInlineStart: 'var(--badge-block-inset)' },
    py: 'var(--badge-block-inset)',
  },
  variants: {
    size: {
      sm: { '--badge-block-inset': '2px' },
      md: { '--badge-block-inset': '{spacing.space.01}' },
    },
    variant: {
      default: {
        bg: 'ink.background-secondary',
        border: '1px solid {colors.ink.border-transparent}',
        color: 'ink.text-subdued',
      },
      error: {
        bg: 'red.background-primary',
        border: '1px solid {colors.red.border}',
        color: 'red.action-primary-default',
      },
      info: {
        bg: 'blue.background-primary',
        border: '1px solid {colors.blue.border}',
        color: 'blue.action-primary-default',
      },
      success: {
        bg: 'green.background-primary',
        border: '1px solid {colors.green.border}',
        color: 'green.action-primary-default',
      },
      warning: {
        bg: 'yellow.background-primary',
        border: '1px solid {colors.yellow.border}',
        color: 'yellow.action-primary-default',
      },
    },

    outlined: { true: { bg: 'transparent' } },
    textColor: { primary: { color: 'ink.text-primary' } },
  },
  defaultVariants: {
    size: 'sm',
    variant: 'default',
  },
});

type BadgeVariants = RecipeVariantProps<typeof badgeRecipe>;

interface BadgeOwnProps {
  icon?: ReactNode;
  label: string;
}

export type BadgeProps = BadgeOwnProps & BadgeVariants & HTMLStyledProps<'div'>;

export function Badge({ icon, label, outlined, size, textColor, variant, ...props }: BadgeProps) {
  return (
    <styled.div
      className={badgeRecipe({ outlined, size, textColor, variant })}
      data-badge-icon={icon ? '' : undefined}
      {...props}
    >
      {icon}
      {label}
    </styled.div>
  );
}
