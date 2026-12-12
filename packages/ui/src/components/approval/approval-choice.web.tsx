import { type ReactNode, createContext, useContext, useId } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { RadioGroup } from '../radio-group/radio-group.web';
import { hasVisibleCharacter } from './approval-format.web';
import {
  ApprovalLabeledRow,
  ApprovalTile,
  ApprovalValueRow,
  approvalFilledRow,
  approvalPressableGroupedRow,
} from './approval-primitives.web';
import { ApprovalExactAmount, ApprovalLinesText } from './approval-rows.web';
import { approvalSectionGapStyle } from './approval-spacing.web';

interface ApprovalChoiceSelection {
  value: string;
}

const ApprovalChoiceContext = createContext<ApprovalChoiceSelection | null>(null);

const unnamedChoiceLabel = 'Unnamed option';
const choiceChildrenInset = '60px';

interface ApprovalChoiceListProps {
  label: string;
  value: string;
  children: ReactNode;
  onValueChange(value: string): void;
}

export function ApprovalChoiceList({
  label,
  value,
  children,
  onValueChange,
}: ApprovalChoiceListProps) {
  return (
    <ApprovalChoiceContext.Provider value={{ value }}>
      <RadioGroup.Root
        asChild
        value={value}
        orientation="vertical"
        aria-label={label}
        onValueChange={onValueChange}
      >
        <Stack gap="0" style={approvalSectionGapStyle}>
          {children}
        </Stack>
      </RadioGroup.Root>
    </ApprovalChoiceContext.Provider>
  );
}

interface ApprovalChoiceIndicatorProps {
  isSelected: boolean;
}

export function ApprovalChoiceIndicator({ isSelected }: ApprovalChoiceIndicatorProps) {
  return (
    <Flex
      width="20px"
      height="20px"
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
      borderRadius="round"
      borderWidth={2}
      borderColor={isSelected ? 'ink.action-primary-default' : 'ink.border-default'}
      aria-hidden
    >
      {isSelected && (
        <Box width="10px" height="10px" borderRadius="round" bg="ink.action-primary-default" />
      )}
    </Flex>
  );
}

interface ApprovalChoiceAmount {
  value: string;
  symbol: string;
}

interface ApprovalChoiceBaseProps {
  value: string;
  label: string;
  caption?: string | string[];
  amount?: ApprovalChoiceAmount;
  amountCaption?: string;
  children?: ReactNode;
}

interface ApprovalChoiceIconProps extends ApprovalChoiceBaseProps {
  icon?: ReactNode;
  avatar?: undefined;
}

interface ApprovalChoiceAvatarProps extends ApprovalChoiceBaseProps {
  avatar: ReactNode;
  icon?: undefined;
}

type ApprovalChoiceProps = ApprovalChoiceIconProps | ApprovalChoiceAvatarProps;

export function ApprovalChoice({
  value,
  label,
  icon,
  avatar,
  caption,
  amount,
  amountCaption,
  children,
}: ApprovalChoiceProps) {
  const selection = useContext(ApprovalChoiceContext);
  const labelId = useId();
  const detailId = useId();
  if (!selection) return null;
  const isSelected = selection.value === value;
  const leading = avatar ?? (icon && <ApprovalTile>{icon}</ApprovalTile>);
  const hasDetail = Boolean(leading || amount || amountCaption || caption);
  return (
    <Stack gap="0" className={approvalFilledRow}>
      <RadioGroup.Item
        value={value}
        className={approvalPressableGroupedRow}
        aria-labelledby={labelId}
        aria-describedby={hasDetail ? detailId : undefined}
      >
        <ApprovalLabeledRow px="space.04" py="space.03">
          <Flex alignItems="flex-start" gap="space.03" minWidth={0}>
            <styled.span
              id={labelId}
              flex="1"
              minWidth={0}
              textStyle="label.02"
              color="ink.text-primary"
              overflowWrap="anywhere"
              unicodeBidi="isolate"
            >
              {hasVisibleCharacter(label) ? label : unnamedChoiceLabel}
            </styled.span>
            <ApprovalChoiceIndicator isSelected={isSelected} />
          </Flex>
          {hasDetail && (
            <Box id={detailId} minWidth={0}>
              <ApprovalValueRow icon={leading} centerIcon={Boolean(avatar)}>
                <Stack gap="0" flex="1" minWidth={0}>
                  {amount && (
                    <styled.span
                      textStyle="label.02"
                      color="ink.text-primary"
                      overflowWrap="anywhere"
                    >
                      <ApprovalExactAmount value={amount.value} symbol={amount.symbol} />
                    </styled.span>
                  )}
                  {amountCaption && (
                    <styled.span
                      textStyle="caption.02"
                      color="ink.text-subdued"
                      overflowWrap="anywhere"
                    >
                      {amountCaption}
                    </styled.span>
                  )}
                  {caption && (
                    <styled.span
                      textStyle="caption.01"
                      color="ink.text-subdued"
                      overflowWrap="anywhere"
                    >
                      <ApprovalLinesText lines={caption} />
                    </styled.span>
                  )}
                </Stack>
              </ApprovalValueRow>
            </Box>
          )}
        </ApprovalLabeledRow>
      </RadioGroup.Item>
      {isSelected && children && (
        <Box
          px="space.04"
          pb="space.03"
          style={{ paddingLeft: leading ? choiceChildrenInset : undefined }}
        >
          {children}
        </Box>
      )}
    </Stack>
  );
}
