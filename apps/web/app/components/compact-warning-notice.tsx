import { type ReactNode } from 'react';

import { Flex, styled } from 'leather-styles/jsx';

import { ErrorTriangleIcon } from '@leather.io/ui';

interface CompactWarningNoticeProps {
  label: string;
  children: ReactNode;
  variant?: 'soft' | 'outline' | 'plain';
  size?: 'sm' | 'md';
}

export function CompactWarningNotice({
  label,
  children,
  variant = 'soft',
  size = 'md',
}: CompactWarningNoticeProps) {
  const isSmall = size === 'sm';
  const inset = isSmall ? 'space.02' : 'space.03';
  return (
    <Flex
      role="note"
      aria-label={label}
      width="fit-content"
      alignItems="center"
      gap={isSmall ? 'space.01' : 'space.02'}
      bg={variant === 'soft' ? 'ink.background-secondary' : undefined}
      border={variant === 'outline' ? 'default' : undefined}
      borderRadius="sm"
      px={variant === 'plain' ? '0' : inset}
      py="space.02"
      textStyle={isSmall ? 'caption.02' : 'caption.01'}
      color="ink.text-primary"
    >
      <Flex flexShrink={0} aria-hidden>
        <ErrorTriangleIcon
          variant="small"
          width={isSmall ? 12 : undefined}
          height={isSmall ? 12 : undefined}
        />
      </Flex>
      <styled.p>{children}</styled.p>
    </Flex>
  );
}
