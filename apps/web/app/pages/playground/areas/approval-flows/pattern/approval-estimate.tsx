import type { ReactNode } from 'react';

import { Flex, styled } from 'leather-styles/jsx';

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

export function ApprovalEstimateLabel() {
  return (
    <styled.span textStyle="label.03" color="blue.action-primary-default">
      Estimate
    </styled.span>
  );
}

interface ApprovalEstimateSourceProps {
  source: string;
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
      <ApprovalEstimateLabel />
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        from {source}
      </styled.span>
    </Flex>
  );
}
