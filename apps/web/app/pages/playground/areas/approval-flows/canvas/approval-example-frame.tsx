import type { ReactNode } from 'react';

import { Box } from 'leather-styles/jsx';

interface ApprovalExampleFrameProps {
  children: ReactNode;
}

export function ApprovalExampleFrame({ children }: ApprovalExampleFrameProps) {
  return (
    <Box
      data-approval-example-frame
      scrollMarginBlockEnd="space.04"
      width="100%"
      maxWidth="popupWidth"
      height="popupHeight"
      mx="auto"
      overflow="hidden"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="sm"
    >
      {children}
    </Box>
  );
}
