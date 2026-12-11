import type { ReactNode } from 'react';

import { Box } from 'leather-styles/jsx';

interface StatementLaneProps {
  children: ReactNode;
}

export function StatementLane({ children }: StatementLaneProps) {
  return (
    <Box width="16px" flexShrink={0} pt="2px" lineHeight={0}>
      {children}
    </Box>
  );
}
