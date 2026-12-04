import { type ReactNode } from 'react';

import { styled } from 'leather-styles/jsx';

interface AccountTypeBadgeProps {
  children: ReactNode;
  label: string;
  compact?: boolean;
  dataTestId?: string;
}

export function AccountTypeBadge({ children, label, compact, dataTestId }: AccountTypeBadgeProps) {
  return (
    <styled.span
      position="absolute"
      bottom="-6px"
      right={compact ? '-3px' : '-4px'}
      display="flex"
      alignItems="center"
      justifyContent="center"
      lineHeight={0}
      boxSize={compact ? '18px' : '22px'}
      borderRadius="5px"
      bg="ink.text-primary"
      borderWidth="2px"
      borderStyle="solid"
      borderColor="ink.background-primary"
      role="img"
      aria-label={label}
      data-testid={dataTestId}
    >
      {children}
    </styled.span>
  );
}
