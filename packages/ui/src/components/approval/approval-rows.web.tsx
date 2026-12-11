import { type ReactNode, isValidElement, useId } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { CopyIcon } from '../../icons/copy-icon.web';
import { useClipboard } from '../../utils/use-clipboard.web';
import { IconButton } from '../icon-button/icon-button.web';
import { Pressable } from '../pressable/pressable.web';
import { splitContractId, splitTrailingZeros } from './approval-format.web';
import {
  ApprovalActionCue,
  ApprovalLabelRow,
  ApprovalLabeledRow,
  approvalPressableRow,
} from './approval-primitives.web';
import { approvalFieldPaddingStyle } from './approval-spacing.web';
import { approvalDimmedDigits } from './approval-surface.web';
import type { ApprovalLines } from './approval-types.web';

interface ApprovalExactAmountProps {
  value: string;
  symbol: string;
}

export function ApprovalExactAmount({ value, symbol }: ApprovalExactAmountProps) {
  const { significant, trailing } = splitTrailingZeros(value);
  return (
    <styled.span unicodeBidi="isolate">
      <styled.span unicodeBidi="isolate">
        {significant}
        {trailing && <styled.span className={approvalDimmedDigits}>{trailing}</styled.span>}
      </styled.span>{' '}
      <styled.span unicodeBidi="isolate">{symbol}</styled.span>
    </styled.span>
  );
}

interface ApprovalIdentifierProps {
  children: ReactNode;
  principal?: boolean;
}

export function ApprovalIdentifier({ children, principal }: ApprovalIdentifierProps) {
  if (principal && typeof children === 'string') {
    const { address, name } = splitContractId(children);
    return (
      <styled.code
        textStyle="code"
        fontSize="12px"
        color="ink.text-primary"
        overflowWrap="anywhere"
        whiteSpace="break-spaces"
        unicodeBidi="isolate"
      >
        <styled.span unicodeBidi="isolate">{address}</styled.span>
        {name !== undefined && (
          <>
            <wbr />
            <styled.span unicodeBidi="isolate">.{name}</styled.span>
          </>
        )}
      </styled.code>
    );
  }
  return (
    <styled.code
      textStyle="code"
      fontSize="12px"
      color="ink.text-primary"
      wordBreak="break-all"
      whiteSpace="break-spaces"
      unicodeBidi="isolate"
    >
      {children}
    </styled.code>
  );
}

interface ApprovalLinesTextProps {
  lines: ApprovalLines;
}

function ApprovalLinesText({ lines }: ApprovalLinesTextProps) {
  if (!Array.isArray(lines)) return lines;
  return lines.map((line, index) => (
    <styled.span key={index} display="block">
      {line}
    </styled.span>
  ));
}

function isCopyAction(action: ReactNode) {
  return isValidElement(action) && action.type === ApprovalCopyAction;
}

interface ApprovalRowProps {
  label: ReactNode;
  value: ReactNode;
  caption?: ApprovalLines;
  action?: ReactNode;
  onAction?(): void;
}

export function ApprovalRow({ label, value, caption, action, onAction }: ApprovalRowProps) {
  const labelId = useId();
  const actionId = useId();
  const contentId = useId();
  const content = (
    <Stack id={contentId} gap="0" minWidth={0}>
      <Box textStyle="label.02" minWidth={0} overflowWrap="anywhere">
        {value}
      </Box>
      {caption && (
        <styled.span
          textStyle="caption.01"
          color="ink.text-subdued"
          textWrapStyle="pretty"
          overflowWrap="anywhere"
        >
          <ApprovalLinesText lines={caption} />
        </styled.span>
      )}
    </Stack>
  );
  if (onAction && action && !isCopyAction(action))
    return (
      <Pressable
        type="button"
        className={approvalPressableRow}
        aria-labelledby={`${actionId} ${labelId}`}
        aria-describedby={contentId}
        onClick={onAction}
      >
        <ApprovalLabeledRow px="space.04" py="space.03" minHeight="36px">
          <ApprovalLabelRow
            label={label}
            trailing={action}
            labelId={labelId}
            trailingId={actionId}
          />
          {content}
        </ApprovalLabeledRow>
      </Pressable>
    );
  return (
    <ApprovalLabeledRow px="0" style={approvalFieldPaddingStyle} minHeight="36px">
      <ApprovalLabelRow label={label} trailing={action} />
      {content}
    </ApprovalLabeledRow>
  );
}

interface ApprovalContractRowProps {
  label: string;
  contractId: string;
  caption?: string;
}

export function ApprovalContractRow({ label, contractId, caption }: ApprovalContractRowProps) {
  const { address, name } = splitContractId(contractId);
  return (
    <ApprovalRow
      label={label}
      value={<ApprovalIdentifier>{name}</ApprovalIdentifier>}
      caption={
        <>
          <styled.span unicodeBidi="isolate">{address}</styled.span>
          {caption && ` · ${caption}`}
        </>
      }
    />
  );
}

interface ApprovalRowActionProps {
  label: string;
}

export function ApprovalRowAction({ label }: ApprovalRowActionProps) {
  return <ApprovalActionCue label={label} />;
}

function copyStatus(hasCopied: boolean, hasCopyFailed: boolean) {
  if (hasCopied) return 'Copied to clipboard';
  if (hasCopyFailed) return 'Copy failed';
  return undefined;
}

interface ApprovalCopyActionProps {
  value: string;
  caption?: string;
  label?: string;
}

export function ApprovalCopyAction({ value, caption, label = 'Copy' }: ApprovalCopyActionProps) {
  const { onCopy, hasCopied, hasCopyFailed } = useClipboard(value);

  return (
    <Flex alignItems="center" gap="space.03" minWidth={0}>
      {caption && (
        <styled.span
          textStyle="caption.01"
          color="ink.text-subdued"
          minWidth={0}
          overflowWrap="anywhere"
        >
          {caption}
        </styled.span>
      )}
      <IconButton
        type="button"
        aria-label={label}
        icon={hasCopied ? <CheckmarkIcon variant="small" /> : <CopyIcon variant="small" />}
        onClick={() => void onCopy()}
      />
      <styled.span srOnly aria-live="polite">
        {copyStatus(hasCopied, hasCopyFailed)}
      </styled.span>
    </Flex>
  );
}
