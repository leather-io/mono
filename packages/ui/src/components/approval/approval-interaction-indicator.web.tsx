import { css } from 'leather-styles/css';
import { styled } from 'leather-styles/jsx';

import { ChevronDownIcon } from '../../icons/chevron-down-icon.web';

const disclosureCue = css({
  '&[data-expanded=true]': { transform: 'rotate(180deg)' },
  _motionSafe: {
    'button:not(:focus-visible) &': {
      transition: 'transform 160ms cubic-bezier(0.77, 0, 0.175, 1)',
    },
  },
});

interface ApprovalInteractionIndicatorProps {
  isExpanded: boolean;
}

export function ApprovalInteractionIndicator({ isExpanded }: ApprovalInteractionIndicatorProps) {
  return (
    <styled.span
      display="inline-flex"
      lineHeight={0}
      flexShrink={0}
      className={disclosureCue}
      data-expanded={isExpanded}
      aria-hidden
    >
      <ChevronDownIcon variant="small" color="ink.text-subdued" />
    </styled.span>
  );
}
