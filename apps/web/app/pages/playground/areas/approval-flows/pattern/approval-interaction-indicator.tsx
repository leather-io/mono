import { styled } from 'leather-styles/jsx';

import { ChevronDownIcon, ChevronRightIcon, EllipsisHIcon, ExternalLinkIcon } from '@leather.io/ui';

import motion from './approval-motion.module.css';

export type ApprovalPresentation = 'inline' | 'overlay' | 'view';

interface ApprovalInteractionIndicatorProps {
  presentation: ApprovalPresentation;
  isExpanded?: boolean;
  isExternal?: boolean;
}

function interactionIcon({ presentation, isExternal }: ApprovalInteractionIndicatorProps) {
  if (isExternal) return ExternalLinkIcon;
  if (presentation === 'overlay') return EllipsisHIcon;
  if (presentation === 'view') return ChevronRightIcon;
  return ChevronDownIcon;
}

export function ApprovalInteractionIndicator({
  presentation,
  isExpanded,
  isExternal,
}: ApprovalInteractionIndicatorProps) {
  const Icon = interactionIcon({ presentation, isExternal });
  return (
    <styled.span
      display="inline-flex"
      lineHeight={0}
      flexShrink={0}
      className={presentation === 'inline' && !isExternal ? motion.disclosureCue : undefined}
      data-expanded={isExpanded}
      data-approval-cue={isExternal ? 'external' : presentation}
      aria-hidden
    >
      <Icon variant="small" color="ink.text-subdued" />
    </styled.span>
  );
}
