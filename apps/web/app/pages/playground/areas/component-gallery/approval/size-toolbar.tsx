import type { ReactNode } from 'react';

import { Flex } from 'leather-styles/jsx';

import { Button } from '@leather.io/ui';

import { shellHeights, shellWidths } from './approval-gallery-fixtures';

interface SizeToolbarProps {
  width: string | undefined;
  height?: string;
  hasWideGap?: boolean;
  hasTextBelow?: boolean;
  children?: ReactNode;
  onWidthChange(width: string): void;
  onHeightChange?(height: string): void;
}

export function SizeToolbar({
  width,
  height,
  hasWideGap,
  hasTextBelow,
  children,
  onWidthChange,
  onHeightChange,
}: SizeToolbarProps) {
  return (
    <Flex
      gap={hasWideGap ? 'space.03' : 'space.02'}
      flexWrap="wrap"
      alignItems="center"
      mb={hasTextBelow ? 'space.03' : 'space.05'}
      color="ink.text-primary"
    >
      {shellWidths.map(option => (
        <Button
          key={option}
          size="sm"
          variant={width === option ? 'solid' : 'outline'}
          onClick={() => onWidthChange(option)}
        >
          {option}
        </Button>
      ))}
      {onHeightChange &&
        shellHeights.map(option => (
          <Button
            key={option}
            size="sm"
            variant={height === option ? 'solid' : 'outline'}
            onClick={() => onHeightChange(option)}
          >
            {option}
          </Button>
        ))}
      {children}
    </Flex>
  );
}
