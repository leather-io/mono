import { styled } from 'leather-styles/jsx';

import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  EllipsisHIcon,
  ExternalLinkIcon,
} from '@leather.io/ui';

export type ApprovalPresentation = 'inline' | 'overlay' | 'view';

interface ApprovalInteractionIndicatorProps {
  presentation: ApprovalPresentation;
  isExpanded?: boolean;
  isExternal?: boolean;
}

function interactionIcon({
  presentation,
  isExpanded,
  isExternal,
}: ApprovalInteractionIndicatorProps) {
  if (isExternal) return ExternalLinkIcon;
  if (presentation === 'overlay') return EllipsisHIcon;
  if (presentation === 'view') return ChevronRightIcon;
  return isExpanded ? ChevronUpIcon : ChevronDownIcon;
}

export function ApprovalInteractionIndicator({
  presentation,
  isExpanded,
  isExternal,
}: ApprovalInteractionIndicatorProps) {
  const Icon = interactionIcon({ presentation, isExpanded, isExternal });
  return (
    <styled.span
      display="inline-flex"
      lineHeight={0}
      flexShrink={0}
      data-approval-cue={isExternal ? 'external' : presentation}
      aria-hidden
    >
      <Icon variant="small" color="ink.text-subdued" />
    </styled.span>
  );
}
