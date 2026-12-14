import { type ReactNode, type Ref, isValidElement, useId } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { CopyIcon } from '../../icons/copy-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { UserIcon } from '../../icons/user-icon.web';
import { useClipboard } from '../../utils/use-clipboard.web';
import { BlockchainActivityIndicatorIcon } from '../activity/blockchain-activity-indicator-icon.web';
import { AddressDisplayer } from '../address-displayer/address-displayer.web';
import { Badge } from '../badge/badge.web';
import type { FeeSpeed } from '../fee-speed-icon/fee-speed-icon.types.shared';
import { IconButton } from '../icon-button/icon-button.web';
import { Pressable } from '../pressable/pressable.web';
import { ApprovalExplanation } from './approval-explanation.web';
import { ApprovalFeeIcon } from './approval-fee-speed.web';
import {
  hasVisibleCharacter,
  noAddressLabel,
  splitContractId,
  splitTrailingZeros,
} from './approval-format.web';
import {
  ApprovalHighlightedAddress,
  readHighlightedCharacters,
} from './approval-highlighted-address.web';
import {
  type ApprovalIdentityContext,
  ApprovalIdentityContextLabel,
} from './approval-identity-context.web';
import { ApprovalRequesterIcon } from './approval-identity.web';
import {
  ApprovalActionCue,
  ApprovalLabelRow,
  ApprovalLabeledRow,
  ApprovalTile,
  ApprovalValueRow,
  StatementLane,
  approvalPressableGroupedRow,
  approvalPressableRow,
} from './approval-primitives.web';
import {
  type ApprovalRecipientName,
  ApprovalRecipientNameBlock,
} from './approval-recipient-name.web';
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
  const contract =
    principal && typeof children === 'string' ? splitContractId(children) : undefined;
  return (
    <styled.code
      textStyle="code"
      fontSize="12px"
      color="ink.text-primary"
      overflowWrap={contract ? 'anywhere' : undefined}
      wordBreak={contract ? undefined : 'break-all'}
      whiteSpace="break-spaces"
      unicodeBidi="isolate"
    >
      {contract ? (
        <>
          <styled.span unicodeBidi="isolate">{contract.address}</styled.span>
          {contract.name !== undefined && (
            <>
              <wbr />
              <styled.span unicodeBidi="isolate">.{contract.name}</styled.span>
            </>
          )}
        </>
      ) : (
        children
      )}
    </styled.code>
  );
}

interface ApprovalLinesTextProps {
  lines: ApprovalLines;
}

export function ApprovalLinesText({ lines }: ApprovalLinesTextProps) {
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

export function isRowPressable(action: ReactNode, onAction?: () => void) {
  return Boolean(onAction) && Boolean(action) && !isCopyAction(action);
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
  if (onAction && isRowPressable(action, onAction))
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

export { ApprovalActionCue as ApprovalRowAction };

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

interface EstimateSource {
  name: string;
  explanation: string;
}

interface ApproxAmountProps {
  children: ReactNode;
}

function ApproxAmount({ children }: ApproxAmountProps) {
  return (
    <>
      <styled.span pr="2px">≈</styled.span>
      {children}
    </>
  );
}

interface ApprovalEstimateLabelProps {
  source: EstimateSource;
}

function ApprovalEstimateLabel({ source }: ApprovalEstimateLabelProps) {
  return <ApprovalExplanation label="Estimate">{source.explanation}</ApprovalExplanation>;
}

interface ApprovalUpdatedNoteProps {
  note: ReactNode;
  isPadded?: boolean;
}

function ApprovalUpdatedNote({ note, isPadded }: ApprovalUpdatedNoteProps) {
  return (
    <Flex
      alignItems="center"
      gap="space.02"
      flexWrap="wrap"
      mt="-space.01"
      pb="space.02"
      data-approval-zone="updated"
      pl={
        isPadded
          ? 'min(var(--approval-updated-inset, 60px), 40%)'
          : 'var(--approval-updated-inset, 44px)'
      }
    >
      <Badge label="Updated" variant="info" textColor="primary" flexShrink={0} />
      <styled.span
        textStyle="caption.01"
        color="ink.text-subdued"
        minWidth={0}
        overflowWrap="anywhere"
      >
        {note}
      </styled.span>
    </Flex>
  );
}

const qualifierHeads = [
  'Exactly this item',
  'Exactly',
  'At least',
  'Everything',
  'Only once approved',
];

function capitalize(text: string) {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

interface SplitQualifier {
  meta?: string;
  caption?: string;
}

function splitQualifier(qualifier?: string): SplitQualifier {
  if (!qualifier) return {};
  const head = qualifierHeads.find(item => qualifier === item || qualifier.startsWith(`${item}, `));
  if (!head) return { caption: qualifier };
  const rest = qualifier.slice(head.length + 2);
  return { meta: head, caption: rest ? capitalize(rest) : undefined };
}

type ApprovalAssetDirection = 'out' | 'in' | 'neutral';

const assetDirectionIconSize = 13;
const assetDirectionIconStyle = {
  '& svg': { color: 'inherit' },
  '& [fill="#12100F" i]': { fill: 'currentColor' },
  '& svg path:not([fill="#12100F" i])': { fill: 'ink.background-primary' },
};

function assetDirectionIndicator(direction: ApprovalAssetDirection) {
  if (direction === 'out') return 'sent';
  if (direction === 'in') return 'received';
  return undefined;
}

function estimateLine(fiat: string | undefined, source: string) {
  return fiat ? `${fiat} · from ${source}` : `From ${source}`;
}

interface ApprovalAssetRowProps {
  icon: ReactNode;
  label: string;
  qualifier?: string;
  amount: ReactNode;
  fiat?: string;
  direction: ApprovalAssetDirection;
  estimateSource?: EstimateSource;
  updated?: ReactNode;
}

export function ApprovalAssetRow({
  icon,
  label,
  qualifier,
  amount,
  fiat,
  direction,
  estimateSource,
  updated,
}: ApprovalAssetRowProps) {
  const { meta, caption } = estimateSource ? { caption: qualifier } : splitQualifier(qualifier);
  const fiatLine = estimateSource ? estimateLine(fiat, estimateSource.name) : fiat;
  const indicator = assetDirectionIndicator(direction);
  const isolatedAmount = <styled.span unicodeBidi="isolate">{amount}</styled.span>;
  const row = (
    <ApprovalLabeledRow>
      <ApprovalLabelRow
        label={label}
        icon={
          indicator && (
            <styled.span display="inline-flex" css={assetDirectionIconStyle}>
              <BlockchainActivityIndicatorIcon
                indicator={indicator}
                size={assetDirectionIconSize}
              />
            </styled.span>
          )
        }
        trailing={estimateSource ? <ApprovalEstimateLabel source={estimateSource} /> : meta}
      />
      <ApprovalValueRow icon={icon}>
        <Stack gap="0" flex="1" minWidth={0}>
          <styled.span
            textStyle="label.02"
            color={direction === 'in' ? 'green.action-primary-default' : 'ink.text-primary'}
            overflowWrap="anywhere"
            minWidth={0}
          >
            {estimateSource ? <ApproxAmount>{isolatedAmount}</ApproxAmount> : isolatedAmount}
          </styled.span>
          {fiatLine && (
            <styled.span textStyle="caption.02" color="ink.text-subdued" overflowWrap="anywhere">
              {fiatLine}
            </styled.span>
          )}
          {caption && (
            <styled.span
              textStyle="caption.01"
              color="ink.text-subdued"
              textWrapStyle="pretty"
              overflowWrap="anywhere"
            >
              {caption}
            </styled.span>
          )}
        </Stack>
      </ApprovalValueRow>
    </ApprovalLabeledRow>
  );
  if (!updated) return row;
  return (
    <Stack gap="0">
      {row}
      <ApprovalUpdatedNote note={updated} />
    </Stack>
  );
}

interface ApprovalAddressHighlight {
  start: number;
  length: number;
}

interface ApprovalRecipientRowProps {
  context?: ApprovalIdentityContext;
  address: string;
  addressHighlight?: ApprovalAddressHighlight;
  label?: string;
  name?: ApprovalRecipientName;
  caption?: ApprovalLines;
  avatar?: ReactNode;
}

export function ApprovalRecipientRow({
  address,
  addressHighlight,
  label = 'Recipient',
  name,
  caption,
  avatar,
  context,
}: ApprovalRecipientRowProps) {
  const hasAddress = hasVisibleCharacter(address);
  const shownName = name && hasAddress && hasVisibleCharacter(name.value) ? name : undefined;
  const highlighted =
    addressHighlight && !address.includes('.')
      ? readHighlightedCharacters(address, addressHighlight.start, addressHighlight.length)
      : undefined;
  if (!hasAddress) {
    return (
      <ApprovalLabeledRow>
        <ApprovalLabelRow label={label} />
        <ApprovalValueRow
          icon={
            <ApprovalTile>
              <UserIcon variant="small" />
            </ApprovalTile>
          }
        >
          <styled.span textStyle="label.02">{noAddressLabel}</styled.span>
        </ApprovalValueRow>
      </ApprovalLabeledRow>
    );
  }
  return (
    <ApprovalLabeledRow>
      <ApprovalLabelRow
        label={label}
        trailing={context && <ApprovalIdentityContextLabel context={context} />}
      />
      <ApprovalValueRow
        icon={
          avatar ?? (
            <ApprovalTile>
              <UserIcon variant="small" />
            </ApprovalTile>
          )
        }
      >
        <Stack gap={shownName ? 'space.02' : 'space.01'} flex="1" minWidth={0}>
          {shownName && <ApprovalRecipientNameBlock name={shownName} />}
          <Box minWidth={0} overflowWrap="anywhere" textStyle="label.02">
            {addressHighlight && highlighted !== undefined && (
              <ApprovalHighlightedAddress
                address={address}
                start={addressHighlight.start}
                highlighted={highlighted}
              />
            )}
            {highlighted === undefined && address.includes('.') && (
              <ApprovalIdentifier principal>{address}</ApprovalIdentifier>
            )}
            {highlighted === undefined && !address.includes('.') && (
              <AddressDisplayer address={address} whiteSpace="break-spaces" unicodeBidi="isolate" />
            )}
          </Box>
          {caption && (
            <styled.span textStyle="caption.01" color="ink.text-subdued" overflowWrap="anywhere">
              <ApprovalLinesText lines={caption} />
            </styled.span>
          )}
        </Stack>
      </ApprovalValueRow>
    </ApprovalLabeledRow>
  );
}

function isRequesterIcon(icon: ReactNode) {
  return isValidElement(icon) && icon.type === ApprovalRequesterIcon;
}

interface ApprovalFeeRowProps {
  amount: ReactNode;
  icon?: ReactNode;
  speed?: FeeSpeed;
  label?: string;
  fiat?: string;
  caption?: ApprovalLines;
  updated?: ReactNode;
  footnote?: ReactNode;
  editTriggerRef?: Ref<HTMLButtonElement>;
  onEdit?(): void;
}

export function ApprovalFeeRow({
  amount,
  icon,
  speed,
  label = 'Network fee',
  fiat,
  caption,
  updated,
  footnote,
  editTriggerRef,
  onEdit,
}: ApprovalFeeRowProps) {
  const descriptionId = useId();
  const isGrouped = Boolean(footnote);
  const isPadded = Boolean(onEdit) || isGrouped;
  const [summary, ...notes] = Array.isArray(caption) ? caption : [caption];
  const row = (
    <ApprovalLabeledRow py={isPadded ? 'space.03' : 'space.02'} px={isPadded ? 'space.04' : '0'}>
      <ApprovalLabelRow label={label} trailing={onEdit && <ApprovalActionCue label="Change" />} />
      <ApprovalValueRow
        icon={
          isRequesterIcon(icon) ? (
            icon
          ) : (
            <ApprovalTile>
              <ApprovalFeeIcon icon={icon} speed={speed} size={24} />
            </ApprovalTile>
          )
        }
      >
        <Stack gap="0" flex="1" minWidth={0}>
          <styled.span textStyle="label.02" overflowWrap="anywhere">
            {amount}
          </styled.span>
          {(fiat || summary) && (
            <styled.span textStyle="caption.02" color="ink.text-subdued" overflowWrap="anywhere">
              {fiat}
              {fiat && summary ? ' · ' : null}
              {summary}
            </styled.span>
          )}
          {notes.length > 0 && (
            <styled.span textStyle="caption.02" color="ink.text-subdued" overflowWrap="anywhere">
              <ApprovalLinesText lines={notes} />
            </styled.span>
          )}
        </Stack>
      </ApprovalValueRow>
    </ApprovalLabeledRow>
  );
  const value = onEdit ? (
    <Pressable
      type="button"
      ref={editTriggerRef}
      className={isGrouped ? approvalPressableGroupedRow : approvalPressableRow}
      aria-label="Change fee"
      aria-describedby={descriptionId}
      aria-haspopup="dialog"
      onClick={onEdit}
    >
      <Box id={descriptionId}>{row}</Box>
    </Pressable>
  ) : (
    row
  );
  const feeRow = updated ? (
    <Stack gap={onEdit ? 'space.03' : '0'}>
      {value}
      <ApprovalUpdatedNote note={updated} isPadded={isPadded} />
    </Stack>
  ) : (
    value
  );
  if (!footnote) return feeRow;
  return (
    <Stack
      gap="0"
      bg="ink.background-secondary"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="md"
    >
      {feeRow}
      <Flex
        gap="space.02"
        alignItems="flex-start"
        mx="space.04"
        py="space.03"
        borderTopWidth={1}
        borderColor="ink.border-default"
      >
        <StatementLane>
          <InfoCircleIcon variant="small" color="ink.text-subdued" />
        </StatementLane>
        <styled.p
          textStyle="caption.01"
          color="ink.text-subdued"
          textWrapStyle="pretty"
          minWidth={0}
          overflowWrap="anywhere"
        >
          {footnote}
        </styled.p>
      </Flex>
    </Stack>
  );
}
