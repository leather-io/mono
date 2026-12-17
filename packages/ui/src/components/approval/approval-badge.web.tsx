import { styled } from 'leather-styles/jsx';

import { EllipsisHIcon } from '../../icons/ellipsis-h-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { Badge } from '../badge/badge.web';

interface ApprovalBadgeProps {
  label: string;
  variant?: 'default' | 'info' | 'warning' | 'success';
  transparent?: boolean;
  hasInfo?: boolean;
}

export function ApprovalBadge({
  label,
  variant = 'default',
  hasInfo,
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
      css={{
        '&[data-approval-badge=info]': { color: 'blue.text-primary' },
        '&[data-approval-badge=warning]': { color: 'yellow.text-primary' },
        '&[data-approval-badge=success]': { color: 'green.text-primary' },
      }}
      icon={hasInfo && <InfoCircleIcon variant="small" aria-hidden />}
      label={<styled.span transform="translateY(0.25px)">{label}</styled.span>}
    />
  );
}

export function ApprovalMoreBadge() {
  return (
    <Badge
      as="span"
      size="xs"
      variant="default"
      data-approval-badge="default"
      flexShrink={0}
      data-more
      css={{ '&[data-more]': { paddingInline: 'space.01' } }}
      label={<EllipsisHIcon variant="small" aria-hidden />}
    />
  );
}
