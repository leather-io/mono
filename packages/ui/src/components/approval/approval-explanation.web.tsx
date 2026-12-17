import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';

import { Pressable } from '../pressable/pressable.web';
import { ApprovalTooltip } from './approval-tooltip.web';

interface ApprovalExplanationProps {
  label: 'Why this matters' | 'Estimate';
  children: ReactNode;
}

export function ApprovalExplanation({ label, children }: ApprovalExplanationProps) {
  return (
    <ApprovalTooltip content={children}>
      <Pressable
        type="button"
        className={css({
          textStyle: label === 'Estimate' ? 'label.03' : 'caption.01',
          color: label === 'Estimate' ? 'blue.action-primary-default' : 'ink.text-primary',
          textDecoration: 'underline',
          textUnderlineOffset: '3px',
          px: label === 'Estimate' ? '0' : 'space.01',
          cursor: 'pointer',
          _focusVisible: { outline: '2px solid', outlineColor: 'ink.text-primary' },
        })}
      >
        {label}
      </Pressable>
    </ApprovalTooltip>
  );
}
