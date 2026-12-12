import type { RefObject } from 'react';

import { Box, styled } from 'leather-styles/jsx';

import type { FeeSpeed } from '../fee-speed-icon/fee-speed-icon.types.shared';
import { ApprovalChoice, ApprovalChoiceList } from './approval-choice.web';
import { ApprovalFeeIcon } from './approval-fee-speed.web';
import { approvalContentInsetStyle } from './approval-spacing.web';
import { ApprovalTray } from './approval-tray.web';

const feePickerTitle = 'Choose network fee';
const feePickerMaxHeight = '90%';
const feeListLabel = 'Fee speed';
const applyLabel = 'Apply fee';
const noOptionsLabel = 'No fee options';

interface ApprovalFeeAmount {
  value: string;
  symbol: string;
}

interface ApprovalFeeOption {
  id: string;
  speed: FeeSpeed;
  label: string;
  amount: ApprovalFeeAmount;
  fiat?: string;
  caption?: string;
  disabledReason?: string;
}

interface ApprovalFeePickerProps {
  options: ApprovalFeeOption[];
  value: string;
  returnFocusRef: RefObject<HTMLElement | null>;
  onValueChange(id: string): void;
  onApply(id: string): void;
  onDismiss(): void;
}

export function ApprovalFeePicker({
  options,
  value,
  returnFocusRef,
  onValueChange,
  onApply,
  onDismiss,
}: ApprovalFeePickerProps) {
  const hasChoice = options.some(
    option => option.id === value && option.disabledReason === undefined
  );
  return (
    <ApprovalTray
      title={feePickerTitle}
      maxHeight={feePickerMaxHeight}
      returnFocusRef={returnFocusRef}
      action={{
        label: applyLabel,
        isDisabled: !hasChoice,
        onClick() {
          if (hasChoice) onApply(value);
        },
      }}
      onDismiss={onDismiss}
    >
      <Box style={approvalContentInsetStyle} py="space.01" minWidth={0}>
        {options.length === 0 && (
          <styled.p textStyle="body.02" color="ink.text-secondary" py="space.03">
            {noOptionsLabel}
          </styled.p>
        )}
        <ApprovalChoiceList label={feeListLabel} value={value} onValueChange={onValueChange}>
          {options.map((option, index) => (
            <ApprovalChoice
              key={index}
              value={option.id}
              label={option.label}
              icon={<ApprovalFeeIcon speed={option.speed} />}
              amount={option.amount}
              amountCaption={option.fiat}
              caption={option.caption}
              disabledReason={option.disabledReason}
            />
          ))}
        </ApprovalChoiceList>
      </Box>
    </ApprovalTray>
  );
}
