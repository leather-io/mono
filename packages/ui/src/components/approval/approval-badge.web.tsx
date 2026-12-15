import { styled } from 'leather-styles/jsx';

import { EllipsisHIcon } from '../../icons/ellipsis-h-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { Badge } from '../badge/badge.web';

type ApprovalBadgeProps =
  | {
      label: string;
      variant?: 'default' | 'info' | 'warning' | 'success';
      transparent?: boolean;
      hasInfo?: boolean;
      more?: false;
    }
  | { more: true; label?: never; variant?: never; transparent?: never; hasInfo?: never };

export function ApprovalBadge({
  label,
  variant = 'default',
  hasInfo,
  more,
  transparent,
}: ApprovalBadgeProps) {
  return (
    <Badge
      as="span"
      size="xs"
      variant={variant}
      outlined={transparent}
      data-approval-badge={variant}
      flexShrink={0}
      data-more={more || undefined}
      css={{
        '&[data-approval-badge=info]': { color: 'blue.text-primary' },
        '&[data-approval-badge=warning]': { color: 'yellow.text-primary' },
        '&[data-approval-badge=success]': { color: 'green.text-primary' },
        '&[data-more]': { paddingInline: 'space.01' },
      }}
      icon={hasInfo && <InfoCircleIcon variant="small" aria-hidden />}
      label={
        more ? (
          <EllipsisHIcon variant="small" aria-hidden />
        ) : (
          <styled.span transform="translateY(0.25px)">{label}</styled.span>
        )
      }
    />
  );
}
