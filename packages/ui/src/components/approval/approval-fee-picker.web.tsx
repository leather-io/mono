import { type ChangeEvent, type RefObject, useId } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import type { FeeSpeed } from '../fee-speed-icon/fee-speed-icon.types.shared';
import { Input } from '../input/input.web';
import { ApprovalChoice, ApprovalChoiceList } from './approval-choice.web';
import { ApprovalFeeIcon } from './approval-fee-speed.web';
import { hasVisibleCharacter } from './approval-format.shared';
import { ApprovalNote } from './approval-notices.web';
import { ApprovalExactAmount } from './approval-rows.web';
import { approvalContentInsetStyle } from './approval-spacing.web';
import { ApprovalTray } from './approval-tray.web';

const feePickerTitle = 'Network fee';
const feePickerMaxHeight = '90%';
const feeListLabel = 'How fast';
const applyLabel = 'Apply fee';
const noOptionsLabel = 'No fee options';

interface ApprovalFeeAmount {
  value: string;
  symbol: string;
}

interface ApprovalFeeCustomRate {
  label: string;
  value: string;
  hint?: string;
  isValid: boolean;
  onChange(value: string): void;
}

interface ApprovalFeeOption {
  id: string;
  speed: FeeSpeed;
  label: string;
  amount?: ApprovalFeeAmount;
  fiat?: string;
  caption?: string;
  rate?: string;
  customRate?: ApprovalFeeCustomRate;
  disabledReason?: string;
}

interface FeeCustomRateProps {
  customRate: ApprovalFeeCustomRate;
}

function isValidCustomRate(customRate: ApprovalFeeCustomRate) {
  return customRate.isValid === true;
}

function FeeCustomRate({ customRate }: FeeCustomRateProps) {
  const fieldId = useId();
  const hintId = useId();
  const hasError = !isValidCustomRate(customRate) && hasVisibleCharacter(customRate.value);
  return (
    <Stack gap="space.02">
      <Input.Root hasError={hasError}>
        <Input.Label htmlFor={fieldId}>{customRate.label}</Input.Label>
        <Input.Field
          id={fieldId}
          inputMode="decimal"
          aria-invalid={hasError || undefined}
          aria-describedby={customRate.hint ? hintId : undefined}
          value={customRate.value}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            customRate.onChange(event.target.value)
          }
        />
      </Input.Root>
      {customRate.hint && (
        <styled.p
          id={hintId}
          textStyle="caption.01"
          color={hasError ? 'red.text-primary' : 'ink.text-subdued'}
          overflowWrap="anywhere"
          unicodeBidi="isolate"
        >
          {customRate.hint}
        </styled.p>
      )}
    </Stack>
  );
}

interface FeeSummaryProps {
  option: ApprovalFeeOption;
}

function FeeSummary({ option }: FeeSummaryProps) {
  return (
    <Flex justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap="space.04">
      <Stack gap="0" minWidth={0}>
        <styled.span textStyle="label.02" overflowWrap="anywhere" unicodeBidi="isolate">
          {option.label}
        </styled.span>
        {option.rate && (
          <styled.span
            textStyle="caption.01"
            color="ink.text-subdued"
            overflowWrap="anywhere"
            unicodeBidi="isolate"
          >
            {option.rate}
          </styled.span>
        )}
      </Stack>
      <Stack gap="0" alignItems="flex-end" textAlign="right" minWidth={0} ml="auto">
        {option.amount && (
          <styled.span textStyle="label.02" overflowWrap="anywhere">
            <ApprovalExactAmount value={option.amount.value} symbol={option.amount.symbol} />
          </styled.span>
        )}
        {option.fiat && (
          <styled.span
            textStyle="caption.01"
            color="ink.text-subdued"
            overflowWrap="anywhere"
            unicodeBidi="isolate"
          >
            {option.fiat}
          </styled.span>
        )}
      </Stack>
    </Flex>
  );
}

interface ApprovalFeePickerProps {
  options: ApprovalFeeOption[];
  value: string;
  note?: string;
  returnFocusRef: RefObject<HTMLElement | null>;
  onValueChange(id: string): void;
  onApply(id: string): void;
  onDismiss(): void;
}

export function ApprovalFeePicker({
  options,
  value,
  note,
  returnFocusRef,
  onValueChange,
  onApply,
  onDismiss,
}: ApprovalFeePickerProps) {
  const chosen = options.find(option => option.id === value && option.disabledReason === undefined);
  const hasChoice =
    chosen !== undefined && (!chosen.customRate || isValidCustomRate(chosen.customRate));
  return (
    <ApprovalTray
      title={feePickerTitle}
      maxHeight={feePickerMaxHeight}
      returnFocusRef={returnFocusRef}
      summary={chosen && <FeeSummary option={chosen} />}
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
        {options.length > 0 && (
          <styled.p textStyle="label.03" color="ink.text-subdued" pb="space.03" aria-hidden>
            {feeListLabel}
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
            >
              {option.customRate && <FeeCustomRate customRate={option.customRate} />}
            </ApprovalChoice>
          ))}
        </ApprovalChoiceList>
      </Box>
      {note && hasVisibleCharacter(note) && <ApprovalNote>{note}</ApprovalNote>}
    </ApprovalTray>
  );
}
