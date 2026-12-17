import { type ReactNode, isValidElement } from 'react';

import { type ResponsiveValue } from '@shopify/restyle';
import { type Theme } from 'native';

import { isString } from '@leather.io/utils';

import { Box } from '../box/box.native';
import { Text } from '../text/text.native';

interface ItemLayoutProps {
  actionIcon?: ReactNode;
  captionLeft?: ReactNode;
  captionRight?: ReactNode;
  titleLeft: ReactNode;
  titleRight?: ReactNode;
  gap?: ResponsiveValue<keyof Theme['spacing'], Theme['breakpoints']>;
  wrap?: boolean;
}
export function ItemLayout({
  actionIcon,
  captionLeft,
  captionRight,
  titleLeft,
  titleRight,
  gap = '2',
  wrap,
}: ItemLayoutProps) {
  const hasRightElement = titleRight || captionRight;

  return (
    <Box
      flex={1}
      alignItems="center"
      flexDirection="row"
      justifyContent="space-between"
      gap={gap}
      flexWrap={wrap ? 'wrap' : undefined}
    >
      <Box
        alignItems="flex-start"
        flex={wrap ? undefined : 1}
        flexGrow={wrap ? 1 : undefined}
        flexBasis={wrap ? 'auto' : undefined}
        mr="3"
        overflow="hidden"
        gap={gap}
      >
        {isValidElement(titleLeft) ? titleLeft : <Text variant="label02">{titleLeft}</Text>}
        {captionLeft && isValidElement(captionLeft) && captionLeft}
        {captionLeft && isString(captionLeft) && (
          <Text variant="caption01" color="ink.text-subdued">
            {captionLeft}
          </Text>
        )}
      </Box>
      {hasRightElement && (
        <Box
          flex={wrap ? undefined : 1}
          flexShrink={wrap ? 0 : undefined}
          flexGrow={wrap ? 1 : undefined}
          alignItems="flex-end"
          gap={gap}
        >
          {isValidElement(titleRight) ? titleRight : <Text variant="label02">{titleRight}</Text>}
          {captionRight && isValidElement(captionRight) && captionRight}
          {captionRight && isString(captionRight) && (
            <Text variant="caption01" color="ink.text-subdued">
              {captionRight}
            </Text>
          )}
        </Box>
      )}
      {actionIcon}
    </Box>
  );
}
