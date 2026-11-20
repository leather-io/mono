import { type ReactNode, useState } from 'react';

import { Box, Flex } from 'leather-styles/jsx';

import { Button, FeeSpeedIcon } from '@leather.io/ui';

import { ApprovalChoice, ApprovalChoiceList } from './approval-choice';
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
          {options.map(option => (
            <ApprovalChoice
              key={option.speed}
              label={option.label}
              icon={<FeeSpeedIcon speed={option.speed} />}
              value={option.amount}
              valueCaption={option.fiat}
              caption={option.caption}
              isSelected={option.speed === draft}
              isDisabled={option.isDisabled}
              onSelect={() => setDraft(option.speed)}
            />
          ))}
        </ApprovalChoiceList>
      </Box>
    </ApprovalTray>
  );
}
