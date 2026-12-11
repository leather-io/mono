import type { ReactNode } from 'react';

import { styled } from 'leather-styles/jsx';

import { ApprovalExplanation } from './approval-explanation.web';

export interface EstimateSource {
  name: string;
  explanation: string;
}

interface ApproxAmountProps {
  children: ReactNode;
}

export function ApproxAmount({ children }: ApproxAmountProps) {
  return (
    <>
      <styled.span pr="2px">≈</styled.span>
      {children}
    </>
  );
}

interface ApprovalEstimateLabelProps {
  source: EstimateSource;
}

export function ApprovalEstimateLabel({ source }: ApprovalEstimateLabelProps) {
  return <ApprovalExplanation label="Estimate">{source.explanation}</ApprovalExplanation>;
}
