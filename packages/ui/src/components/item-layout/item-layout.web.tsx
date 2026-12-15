import { type ReactNode, isValidElement } from 'react';

import { Box, Flex, HStack, Stack, styled } from 'leather-styles/jsx';
import { type SpacingToken } from 'leather-styles/tokens';

import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { ChevronDownIcon } from '../../icons/chevron-down-icon.web';
import { ChevronRightIcon } from '../../icons/chevron-right-icon.web';
import { Flag } from '../flag/flag.web';
import { pressableCaptionStyles, pressableChevronStyles } from '../pressable/pressable.web';

function componentWithFallback(component: ReactNode, fallback: ReactNode) {
  if (!component) return null;
  if (isValidElement(component)) return component;
  return fallback;
}

interface ItemLayoutProps {
  captionLeft: ReactNode;
  captionRight?: ReactNode;
  chevronDirection?: 'down' | 'right';
  columnGap?: SpacingToken;
  gap?: SpacingToken;
  img?: ReactNode;
  isDisabled?: boolean;
  isSelected?: boolean;
  showChevron?: boolean;
  titleLeft: ReactNode;
  titleRight?: ReactNode;
  wrap?: boolean;
}
export function ItemLayout({
  captionLeft,
  captionRight,
  chevronDirection = 'right',
  columnGap = 'space.00',
  gap = 'space.00',
  img,
  isSelected,
  showChevron,
  titleLeft,
  titleRight,
  wrap,
}: ItemLayoutProps) {
  const content = (
    <Flex
      alignItems="center"
      justifyContent="space-between"
      width="100%"
      columnGap={columnGap}
      rowGap={wrap ? gap : columnGap}
      flexWrap={wrap ? 'wrap' : undefined}
    >
      <Stack
        alignItems="start"
        flexGrow={2}
        gap={gap}
        minWidth={0}
        overflow="hidden"
        textOverflow="ellipsis"
        whiteSpace="nowrap"
      >
        <HStack gap="space.01" maxWidth="100%" minWidth={0} overflow="hidden">
          {componentWithFallback(
            titleLeft,
            <styled.span
              textStyle="label.02"
              maxWidth={{ base: '175px', md: 'unset' }}
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {titleLeft}
            </styled.span>
          )}
          {isSelected && (
            <Box height="20px">
              <CheckmarkIcon variant="small" />
            </Box>
          )}
        </HStack>
        {componentWithFallback(
          captionLeft,
          <styled.span className={pressableCaptionStyles} textStyle="caption.01">
            {captionLeft}
          </styled.span>
        )}
      </Stack>
      <HStack
        gap={showChevron ? 'space.02' : gap}
        flexShrink={0}
        flexGrow={wrap ? 1 : undefined}
        justifyContent={wrap ? 'flex-end' : undefined}
      >
        <Stack alignItems="end" gap={gap}>
          {componentWithFallback(
            titleRight,
            <styled.span textStyle="label.02">{titleRight}</styled.span>
          )}
          {componentWithFallback(
            captionRight,
            <styled.span className={pressableCaptionStyles} textStyle="caption.01">
              {captionRight}
            </styled.span>
          )}
        </Stack>
        {showChevron && chevronDirection === 'down' && (
          <ChevronDownIcon className={pressableChevronStyles} variant="small" />
        )}
        {showChevron && chevronDirection === 'right' && (
          <ChevronRightIcon className={pressableChevronStyles} variant="small" />
        )}
      </HStack>
    </Flex>
  );

  if (img)
    return (
      <Flag width="100%" img={img}>
        {content}
      </Flag>
    );

  return content;
}
