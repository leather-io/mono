import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';

import { Pressable } from '../pressable/pressable.web';
import { ApprovalTooltip } from './approval-tooltip.web';

type ApprovalExplanationKind = 'caution' | 'estimate';

const explanationLabels: Record<ApprovalExplanationKind, string> = {
  caution: 'Why this matters',
  estimate: 'Estimate',
};

interface ApprovalExplanationProps {
  kind: ApprovalExplanationKind;
  children: ReactNode;
}

export function ApprovalExplanation({ kind, children }: ApprovalExplanationProps) {
  const isEstimate = kind === 'estimate';
  return (
    <ApprovalTooltip content={children}>
      <Pressable
        type="button"
        className={css({
          textStyle: isEstimate ? 'label.03' : 'caption.01',
          color: isEstimate ? 'blue.action-primary-default' : 'ink.text-primary',
          textDecoration: 'underline',
          textUnderlineOffset: '3px',
          px: isEstimate ? '0' : 'space.01',
          cursor: 'pointer',
          _focusVisible: { outline: '2px solid', outlineColor: 'ink.text-primary' },
        })}
      >
        {explanationLabels[kind]}
      </Pressable>
    </ApprovalTooltip>
  );
}
