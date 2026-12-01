import type { ReactNode } from 'react';

import { Flex, styled } from 'leather-styles/jsx';

import { ApprovalExplanation } from './approval-explanation';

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

interface ApprovalEstimateSourceProps {
  source: EstimateSource;
}

export function ApprovalEstimateLabel({ source }: ApprovalEstimateSourceProps) {
  return <ApprovalExplanation label="Estimate">{source.explanation}</ApprovalExplanation>;
}

export function ApprovalEstimateSource({ source }: ApprovalEstimateSourceProps) {
  return (
    <Flex
      as="span"
      alignItems="center"
      gap="space.02"
      flexWrap="wrap"
      pt="2px"
      data-approval-zone="estimate"
    >
      <ApprovalEstimateLabel source={source} />
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        from {source.name}
      </styled.span>
    </Flex>
  );
}
