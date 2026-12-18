import { type ReactNode, useId } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { Switch } from '../switch/switch.web';
import { approvalFilledRow } from './approval-primitives.web';

const switchRowTextMinWidth = '96px';

interface ApprovalSwitchRowProps {
  title: string;
  isChecked: boolean;
  caption?: string;
  icon?: ReactNode;
  onCheckedChange(isChecked: boolean): void;
}

export function ApprovalSwitchRow({
  title,
  isChecked,
  caption,
  icon,
  onCheckedChange,
}: ApprovalSwitchRowProps) {
  const switchId = useId();
  const captionId = useId();
  return (
    <Flex
      position="relative"
      alignItems="center"
      flexWrap="wrap"
      gap="space.03"
      px="space.04"
      py="space.03"
      className={approvalFilledRow}
      css={{
        '&:has([role=switch]:focus-visible)': {
          outline: '2px solid {colors.blue.action-primary-default}',
          outlineOffset: '2px',
        },
      }}
    >
      {icon && (
        <Box flexShrink={0} lineHeight={0}>
          {icon}
        </Box>
      )}
      <Stack gap="0" flex="1" minWidth={0} style={{ flexBasis: switchRowTextMinWidth }}>
        <styled.label
          htmlFor={switchId}
          _after={{ content: '""', position: 'absolute', inset: 0 }}
          minWidth={0}
          textStyle="label.02"
          cursor="pointer"
          overflowWrap="anywhere"
          unicodeBidi="isolate"
        >
          {title}
        </styled.label>
        {caption && (
          <styled.span
            id={captionId}
            textStyle="caption.01"
            color="ink.text-subdued"
            overflowWrap="anywhere"
          >
            {caption}
          </styled.span>
        )}
      </Stack>
      <Box position="relative" flexShrink={0} lineHeight={0}>
        <Switch.Root
          id={switchId}
          aria-describedby={caption ? captionId : undefined}
          checked={isChecked}
          onCheckedChange={onCheckedChange}
        >
          <Switch.Thumb />
        </Switch.Root>
      </Box>
    </Flex>
  );
}
