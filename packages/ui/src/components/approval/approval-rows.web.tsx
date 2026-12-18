import { type ReactNode, type Ref, useId } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { isDefined, splitTrailingZeros } from '@leather.io/utils';

import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { CopyIcon } from '../../icons/copy-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { UserIcon } from '../../icons/user-icon.web';
import { useClipboard } from '../../utils/use-clipboard.web';
import { BlockchainActivityIndicatorIcon } from '../activity/blockchain-activity-indicator-icon.web';
import { AddressDisplayer } from '../address-displayer/address-displayer.web';
import type { FeeSpeed } from '../fee-speed-icon/fee-speed-icon.types.shared';
import { IconButton } from '../icon-button/icon-button.web';
import { Pressable } from '../pressable/pressable.web';
import { ApprovalBadge } from './approval-badge.web';
import { ApprovalExplanation } from './approval-explanation.web';
import { ApprovalFeeIcon } from './approval-fee-speed.web';
import {
  hasVisibleCharacter,
  isPrintableAscii,
  noAddressLabel,
  showHiddenCharacters,
  splitContractId,
} from './approval-format.shared';
import { ApprovalHighlightedAddress } from './approval-highlighted-address.web';
import { ApprovalIdentityContextLabel } from './approval-identity-context.web';
import { ApprovalRequesterIcon } from './approval-identity.web';
import { ApprovalInfoBadge } from './approval-info-badge.web';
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
import { approvalDimmedDigits, approvalFieldPaddingStyle } from './approval-surface.web';
import { readHighlightedCharacters } from './approval-text.utils.shared';
import type { ApprovalIdentityContext, ApprovalLines } from './approval.types.shared';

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
  const shown = typeof children === 'string' ? showHiddenCharacters(children) : children;
  const contract = principal && typeof shown === 'string' ? splitContractId(shown) : undefined;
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
        shown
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

function withAppSource(label: ReactNode, isSetByApp?: boolean) {
  if (!isSetByApp) return label;
  return (
    <Flex as="span" alignItems="center" flexWrap="wrap" minWidth={0} gap="space.01">
      {label}
      <ApprovalBadge label="Set by app" />
    </Flex>
  );
}

interface ApprovalRowAction {
  label: string;
  onPress(): void;
}

interface ApprovalRowBaseProps {
  isSetByApp?: boolean;
  label: ReactNode;
  value: ReactNode;
  caption?: ApprovalLines;
}

interface ApprovalPlainRowProps extends ApprovalRowBaseProps {
  trailing?: ReactNode;
  action?: undefined;
}

interface ApprovalPressableRowProps extends ApprovalRowBaseProps {
  action: ApprovalRowAction;
  trailing?: undefined;
}

type ApprovalRowProps = ApprovalPlainRowProps | ApprovalPressableRowProps;

export function ApprovalRow({
  label,
  value,
  caption,
  trailing,
  action,
  isSetByApp,
}: ApprovalRowProps) {
  const title = withAppSource(label, isSetByApp);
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
  if (action)
    return (
      <Pressable
        type="button"
        className={approvalPressableRow}
        aria-labelledby={`${actionId} ${labelId}`}
        aria-describedby={contentId}
        onClick={action.onPress}
      >
        <ApprovalLabeledRow px="space.04" py="space.03" minHeight="36px">
          <ApprovalLabelRow
            label={title}
            trailing={<ApprovalActionCue label={action.label} />}
            labelId={labelId}
            trailingId={actionId}
          />
          {content}
        </ApprovalLabeledRow>
      </Pressable>
    );
  return (
    <ApprovalLabeledRow px="0" style={approvalFieldPaddingStyle} minHeight="36px">
      <ApprovalLabelRow label={title} trailing={trailing} />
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
  return <ApprovalExplanation kind="estimate">{source.explanation}</ApprovalExplanation>;
}

interface ApprovalUpdatedLabelProps {
  label: string;
  updated?: ReactNode;
}

function ApprovalUpdatedLabel({ label, updated }: ApprovalUpdatedLabelProps) {
  if (!updated) return label;
  return (
    <styled.span minWidth={0} paddingInlineEnd="6.25em" lineHeight="18px">
      <styled.span unicodeBidi="isolate">{label}</styled.span>
      <styled.span
        data-approval-zone="updated"
        display="inline-flex"
        verticalAlign="top"
        height="1lh"
        alignItems="center"
        width="6.25em"
        paddingInlineStart="space.01"
        marginInlineEnd="-6.25em"
        position="relative"
        zIndex={1}
      >
        <ApprovalInfoBadge label="Updated" detail={updated} />
      </styled.span>
    </styled.span>
  );
}

type ApprovalAssetBound = 'exact-item' | 'exact' | 'at-least' | 'everything' | 'once-approved';

const assetBoundLabels: Record<ApprovalAssetBound, string> = {
  'exact-item': 'Exactly this item',
  exact: 'Exactly',
  'at-least': 'At least',
  everything: 'Everything',
  'once-approved': 'Only once approved',
};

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
  isSetByApp?: boolean;
  icon: ReactNode;
  label: string;
  bound?: ApprovalAssetBound;
  caption?: string;
  amount: ReactNode;
  fiat?: string;
  direction: ApprovalAssetDirection;
  estimateSource?: EstimateSource;
  updated?: ReactNode;
}

export function ApprovalAssetRow({
  icon,
  label,
  bound,
  caption,
  amount,
  fiat,
  direction,
  estimateSource,
  updated,
  isSetByApp,
}: ApprovalAssetRowProps) {
  const boundLabel = bound && assetBoundLabels[bound];
  const shownCaption = estimateSource
    ? [boundLabel, caption].filter(isDefined).join(' · ')
    : caption;
  const fiatLine = estimateSource ? estimateLine(fiat, estimateSource.name) : fiat;
  const indicator = assetDirectionIndicator(direction);
  const isolatedAmount = <styled.span unicodeBidi="isolate">{amount}</styled.span>;
  return (
    <ApprovalLabeledRow>
      <ApprovalLabelRow
        label={withAppSource(<ApprovalUpdatedLabel label={label} updated={updated} />, isSetByApp)}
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
        trailing={estimateSource ? <ApprovalEstimateLabel source={estimateSource} /> : boundLabel}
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
          {shownCaption && (
            <styled.span
              textStyle="caption.01"
              color="ink.text-subdued"
              textWrapStyle="pretty"
              overflowWrap="anywhere"
            >
              {shownCaption}
            </styled.span>
          )}
        </Stack>
      </ApprovalValueRow>
    </ApprovalLabeledRow>
  );
}

interface ApprovalAddressHighlight {
  start: number;
  length: number;
}

interface ApprovalRecipientRowBaseProps {
  context?: ApprovalIdentityContext;
  address: string;
  label?: string;
  name?: ApprovalRecipientName;
  caption?: ApprovalLines;
  avatar?: ReactNode;
}

interface ApprovalAddressRecipientRowProps extends ApprovalRecipientRowBaseProps {
  addressHighlight?: ApprovalAddressHighlight;
  isContract?: false;
}

interface ApprovalContractRecipientRowProps extends ApprovalRecipientRowBaseProps {
  isContract: true;
  addressHighlight?: undefined;
}

type ApprovalRecipientRowProps =
  | ApprovalAddressRecipientRowProps
  | ApprovalContractRecipientRowProps;

export function ApprovalRecipientRow({
  address,
  addressHighlight,
  isContract,
  label = 'Recipient',
  name,
  caption,
  avatar,
  context,
}: ApprovalRecipientRowProps) {
  const hasAddress = hasVisibleCharacter(address);
  const hasShownName =
    name !== undefined &&
    hasAddress &&
    hasVisibleCharacter(name.value) &&
    (name.kind !== 'bns' || isPrintableAscii(name.value));
  const shownName = hasShownName ? name : undefined;
  const highlighted = addressHighlight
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
            {isContract && <ApprovalIdentifier principal>{address}</ApprovalIdentifier>}
            {highlighted === undefined && !isContract && (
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

interface ApprovalFeeRowBaseProps {
  isSetByApp?: boolean;
  amount: ReactNode;
  label?: string;
  fiat?: string;
  summary?: ReactNode;
  caption?: ApprovalLines;
  updated?: ReactNode;
  footnote?: ReactNode;
  editTriggerRef?: Ref<HTMLButtonElement>;
  onEdit?(): void;
}

interface ApprovalOwnFeeRowProps extends ApprovalFeeRowBaseProps {
  icon?: ReactNode;
  speed?: FeeSpeed;
  payerOrigin?: undefined;
}

interface ApprovalPaidFeeRowProps extends ApprovalFeeRowBaseProps {
  payerOrigin: string;
  icon?: undefined;
  speed?: undefined;
}

type ApprovalFeeRowProps = ApprovalOwnFeeRowProps | ApprovalPaidFeeRowProps;

export function ApprovalFeeRow({
  amount,
  icon,
  speed,
  payerOrigin,
  label = 'Network fee',
  fiat,
  summary,
  caption,
  updated,
  footnote,
  editTriggerRef,
  onEdit,
  isSetByApp,
}: ApprovalFeeRowProps) {
  const descriptionId = useId();
  const isGrouped = Boolean(footnote || (updated && onEdit));
  const isPadded = Boolean(onEdit) || isGrouped;
  const rowPadding = isPadded ? 'space.03' : 'space.02';
  const notes = Array.isArray(caption) ? caption : [caption].filter(Boolean);
  const triggerProps = {
    ref: editTriggerRef,
    'aria-label': 'Change fee',
    'aria-describedby': descriptionId,
    onClick: onEdit,
  };
  const change = onEdit && <ApprovalActionCue label="Change" />;
  const row = (
    <ApprovalLabeledRow position="relative" py={rowPadding} px={isPadded ? 'space.04' : '0'}>
      <ApprovalLabelRow
        label={withAppSource(<ApprovalUpdatedLabel label={label} updated={updated} />, isSetByApp)}
        trailing={
          updated && onEdit ? (
            <Pressable
              {...triggerProps}
              type="button"
              aria-haspopup="dialog"
              className={approvalPressableGroupedRow}
              position="static"
              _after={{ content: '""', position: 'absolute', inset: 0 }}
            >
              {change}
            </Pressable>
          ) : (
            change
          )
        }
      />
      <ApprovalValueRow
        icon={
          payerOrigin !== undefined ? (
            <ApprovalRequesterIcon origin={payerOrigin} />
          ) : (
            <ApprovalTile>
              <ApprovalFeeIcon icon={icon} speed={speed} size={24} />
            </ApprovalTile>
          )
        }
      >
        <Stack id={updated ? descriptionId : undefined} gap="0" flex="1" minWidth={0}>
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
  const feeRow =
    onEdit && !updated ? (
      <Pressable
        {...triggerProps}
        type="button"
        className={isGrouped ? approvalPressableGroupedRow : approvalPressableRow}
        aria-haspopup="dialog"
      >
        <Box id={descriptionId}>{row}</Box>
      </Pressable>
    ) : (
      row
    );
  if (!isGrouped) return feeRow;
  return (
    <Stack
      gap="0"
      bg="ink.background-secondary"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="md"
    >
      {feeRow}
      {footnote && (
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
      )}
    </Stack>
  );
}
