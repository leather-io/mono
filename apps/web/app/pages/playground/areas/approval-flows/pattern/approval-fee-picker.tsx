import { type ReactNode, useState } from 'react';

import { Box, Flex, styled } from 'leather-styles/jsx';

import { Button, FeeSpeedIcon, ItemLayout } from '@leather.io/ui';

import {
  HandshakeTile,
  handshakeFilledRow,
  handshakeOutline,
} from '../directions/handshake-primitives';
import { ApprovalChoiceList, ChoiceIndicator } from './approval-choice';
import type { ApprovalFeeSpeed } from './approval-direction';
import { approvalContentInsetStyle } from './approval-spacing';
import { ApprovalTray } from './approval-tray';

interface ApprovalFeeOption {
  speed: ApprovalFeeSpeed;
  label: string;
  amount: ReactNode;
  fiat?: string;
  caption?: string;
  isDisabled?: boolean;
}

interface ApprovalFeePickerProps {
  options: ApprovalFeeOption[];
  selectedSpeed: ApprovalFeeSpeed;
  onSelect(speed: ApprovalFeeSpeed): void;
  onDismiss(): void;
}

export function ApprovalFeePicker({
  options,
  selectedSpeed,
  onSelect,
  onDismiss,
}: ApprovalFeePickerProps) {
  const [draft, setDraft] = useState(selectedSpeed);
  const selected = options.find(option => option.speed === draft && !option.isDisabled);
  return (
    <ApprovalTray
      title="Choose network fee"
      maxHeight="90%"
      onDismiss={onDismiss}
      footer={
        <Flex gap="space.02">
          <Button variant="outline" flex="1" onClick={onDismiss}>
            Cancel
          </Button>
          <Button
            flex="1"
            disabled={!selected}
            onClick={() => {
              if (selected) onSelect(selected.speed);
            }}
          >
            Apply fee
          </Button>
        </Flex>
      }
    >
      <Box style={approvalContentInsetStyle} minWidth={0}>
        <ApprovalChoiceList label="Fee speed">
          {options.map(option => {
            const isSelected = option.speed === draft;
            const textColor = option.isDisabled ? 'ink.text-non-interactive' : 'ink.text-primary';
            return (
              <styled.button
                key={option.speed}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={option.isDisabled}
                display="flex"
                alignItems="center"
                width="100%"
                gap="space.02"
                px={{ base: 'space.02', md: 'space.03' }}
                py="space.03"
                textAlign="left"
                cursor={option.isDisabled ? 'not-allowed' : 'pointer'}
                className={option.isDisabled ? handshakeOutline : handshakeFilledRow}
                onClick={() => setDraft(option.speed)}
              >
                <Box flex={1} minWidth={0}>
                  <ItemLayout
                    img={
                      <HandshakeTile>
                        <FeeSpeedIcon speed={option.speed} />
                      </HandshakeTile>
                    }
                    titleLeft={
                      <styled.span textStyle="label.02" color={textColor}>
                        {option.label}
                      </styled.span>
                    }
                    captionLeft={option.caption}
                    titleRight={
                      <styled.span textStyle="label.02" color={textColor}>
                        {option.amount}
                      </styled.span>
                    }
                    captionRight={option.fiat}
                    columnGap="space.02"
                    wrap
                  />
                </Box>
                <ChoiceIndicator isSelected={isSelected} isDisabled={option.isDisabled} />
              </styled.button>
            );
          })}
        </ApprovalChoiceList>
      </Box>
    </ApprovalTray>
  );
}
