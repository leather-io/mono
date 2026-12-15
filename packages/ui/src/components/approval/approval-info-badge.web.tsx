import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';

import { Pressable } from '../pressable/pressable.web';
import { ApprovalBadge } from './approval-badge.web';
import { ApprovalTooltip } from './approval-tooltip.web';

interface ApprovalInfoBadgeProps {
  label: string;
  detail?: ReactNode;
  description?: string;
  variant?: 'info' | 'warning';
}

export function ApprovalInfoBadge({
  label,
  detail,
  description,
  variant = 'info',
}: ApprovalInfoBadgeProps) {
  const badge = <ApprovalBadge label={label} variant={variant} hasInfo={Boolean(detail)} />;
  if (!detail) return badge;
  return (
    <ApprovalTooltip content={detail} description={description}>
      <Pressable
        type="button"
        aria-label={label}
        className={css({
          display: 'inline-flex',
          flexShrink: 0,
          minHeight: '24px',
          my: '-2px',
          alignItems: 'center',
          borderRadius: 'round',
          cursor: 'pointer',
          _focusVisible: { outline: '2px solid', outlineColor: 'ink.text-primary' },
        })}
      >
        {badge}
      </Pressable>
    </ApprovalTooltip>
  );
}
