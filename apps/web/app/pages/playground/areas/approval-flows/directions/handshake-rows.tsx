import { type ReactNode, isValidElement } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import {
  Badge,
  BlockchainActivityIndicatorIcon,
  CheckmarkIcon,
  InfoCircleIcon,
  ShieldIcon,
  Switch,
  UserIcon,
} from '@leather.io/ui';

import { ChoiceIndicator } from '../pattern/approval-choice';
import type {
  DirectionAccountPickerProps,
  DirectionAssetRowProps,
  DirectionCheckRowProps,
  DirectionChoiceProps,
  DirectionDisclosureRowProps,
  DirectionFeeFootnoteProps,
  DirectionFeeRowProps,
  DirectionGuaranteeProps,
  DirectionPermissionProps,
  DirectionRecipientRowProps,
  DirectionRowProps,
  DirectionSwitchRowProps,
} from '../pattern/approval-direction';
import { ApprovalEstimateLabel, ApproxAmount } from '../pattern/approval-estimate';
import { ApprovalFeeIcon } from '../pattern/approval-fee-speed';
import { truncateMiddle } from '../pattern/approval-format';
import { AccountAvatar, RequesterIcon } from '../pattern/approval-identity';
import { ApprovalIdentityContextLabel } from '../pattern/approval-identity-context';
import { ApprovalInteractionIndicator } from '../pattern/approval-interaction-indicator';
import { ApprovalCaution, ApprovalGuaranteeIcon } from '../pattern/approval-notices';
import { ApprovalRecipientNameBlock } from '../pattern/approval-recipient-name';
import { ApprovalCopyAction, ApprovalLinesText, ApprovalRowAction } from '../pattern/approval-rows';
import { approvalFieldPaddingStyle } from '../pattern/approval-spacing';
import {
  HandshakeActionCue,
  HandshakeLabelRow,
  HandshakeLabeledRow,
  HandshakeTile,
  HandshakeValueRow,
  handshakeFilledRow,
  handshakeOutline,
} from './handshake-primitives';

export { handshakeInteractiveSurface, handshakeOutline } from './handshake-primitives';

interface StatementLaneProps {
  children: ReactNode;
}

function StatementLane({ children }: StatementLaneProps) {
  return (
    <Box width="16px" flexShrink={0} pt="2px" lineHeight={0}>
      {children}
    </Box>
  );
}

interface ActionLabelProps {
  label?: unknown;
}

export function isHandshakeAction(action: ReactNode) {
  return (
    isValidElement(action) &&
    (action.type === ApprovalRowAction || action.type === ApprovalCopyAction)
  );
}

interface HandshakeActionProps {
  action: ReactNode;
}

export function HandshakeAction({ action }: HandshakeActionProps) {
  if (isValidElement<ActionLabelProps>(action) && action.type === ApprovalRowAction) {
    const { label } = action.props;
    if (typeof label !== 'string') return action;
    return <HandshakeActionCue label={label} />;
  }
  return action;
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

const outgoingAssetLabel = /^(You send|You sent|You pay|You paid|You lock|Leaves)/;
const incomingAssetLabel = /^(You receive|You received|You get|You unlock|Arrives)/;
const assetDirectionIconSize = 13;
const assetDirectionIconStyle = {
  '& svg': { color: 'inherit' },
  '& [fill="#12100F" i]': { fill: 'currentColor' },
  '& svg path:not([fill="#12100F" i])': { fill: 'ink.background-primary' },
};

function assetDirectionIndicator({
  direction,
  label,
}: Pick<DirectionAssetRowProps, 'direction' | 'label'>) {
  if (direction === 'out' || (direction === 'neutral' && outgoingAssetLabel.test(label))) {
    return 'sent';
  }
  if (direction === 'in' || (direction === 'neutral' && incomingAssetLabel.test(label))) {
    return 'received';
  }
  return undefined;
}

function estimateLine(fiat: string | undefined, source: string) {
  return fiat ? `${fiat} · from ${source}` : `From ${source}`;
}

export function HandshakeAssetRow({
  icon,
  label,
  qualifier,
  amount,
  fiat,
  direction,
  estimateSource,
}: DirectionAssetRowProps) {
  const { meta, caption } = splitQualifier(qualifier);
  const fiatLine = estimateSource ? estimateLine(fiat, estimateSource.name) : fiat;
  const indicator = assetDirectionIndicator({ direction, label });
  return (
    <HandshakeLabeledRow data-approval-zone="asset">
      <HandshakeLabelRow
        label={label}
        icon={
          indicator && (
            <styled.span
              display="inline-flex"
              css={assetDirectionIconStyle}
              data-approval-asset-direction=""
            >
              <BlockchainActivityIndicatorIcon
                indicator={indicator}
                size={assetDirectionIconSize}
              />
            </styled.span>
          )
        }
        trailing={estimateSource ? <ApprovalEstimateLabel source={estimateSource} /> : meta}
      />
      <HandshakeValueRow icon={icon}>
        <Stack gap="0" flex="1" minWidth={0}>
          <styled.span
            textStyle="label.02"
            color={direction === 'in' ? 'green.action-primary-default' : 'ink.text-primary'}
            overflowWrap="anywhere"
            minWidth={0}
          >
            {estimateSource ? <ApproxAmount>{amount}</ApproxAmount> : amount}
          </styled.span>
          {fiatLine && (
            <styled.span textStyle="caption.02" color="ink.text-subdued">
              {fiatLine}
            </styled.span>
          )}
          {caption && (
            <styled.span textStyle="caption.01" color="ink.text-subdued" textWrapStyle="pretty">
              {caption}
            </styled.span>
          )}
        </Stack>
      </HandshakeValueRow>
    </HandshakeLabeledRow>
  );
}

interface HandshakeRecipientRowProps extends DirectionRecipientRowProps {
  metadata?: string;
}

export function HandshakeRecipientRow({
  address,
  label,
  name,
  caption,
  avatar,
  metadata,
  context,
}: HandshakeRecipientRowProps) {
  return (
    <HandshakeLabeledRow data-approval-zone="recipient">
      <HandshakeLabelRow
        label={label === 'To' ? 'Recipient' : label}
        trailing={context ? <ApprovalIdentityContextLabel context={context} /> : metadata}
      />
      <HandshakeValueRow
        icon={
          avatar ?? (
            <HandshakeTile>
              <UserIcon variant="small" />
            </HandshakeTile>
          )
        }
      >
        <Stack gap={name ? 'space.02' : 'space.01'} flex="1" minWidth={0}>
          {name && <ApprovalRecipientNameBlock name={name} showKind={!context} />}
          <Box textStyle="label.02" minWidth={0}>
            {address}
          </Box>
          {caption && (
            <styled.span textStyle="caption.01" color="ink.text-subdued">
              <ApprovalLinesText lines={caption} />
            </styled.span>
          )}
        </Stack>
      </HandshakeValueRow>
    </HandshakeLabeledRow>
  );
}

function isRequesterIcon(icon: ReactNode) {
  return isValidElement(icon) && icon.type === RequesterIcon;
}

function compactFeeCaption(caption: ReactNode) {
  if (typeof caption !== 'string') return caption;
  return caption.replace(/ · about (\d+) min(?:utes)?\b/g, ' (≈$1m)');
}

export function HandshakeFeeRow({
  label,
  amount,
  fiat,
  caption,
  action,
  icon,
  speed,
  isGrouped,
}: DirectionFeeRowProps) {
  const isInteractive = isHandshakeAction(action);
  const isPadded = isInteractive || isGrouped;
  const [summary, ...notes] = Array.isArray(caption) ? caption : [caption];
  return (
    <HandshakeLabeledRow
      py={isPadded ? 'space.03' : 'space.02'}
      px={isPadded ? 'space.04' : '0'}
      className={isInteractive && !isGrouped ? handshakeFilledRow : undefined}
      data-approval-zone="fee"
    >
      <HandshakeLabelRow label={label} trailing={action && <HandshakeAction action={action} />} />
      <HandshakeValueRow
        icon={
          isRequesterIcon(icon) ? (
            icon
          ) : (
            <HandshakeTile>
              <ApprovalFeeIcon icon={icon} speed={speed} size={24} />
            </HandshakeTile>
          )
        }
      >
        <Stack gap="0" flex="1" minWidth={0}>
          <styled.span textStyle="label.02" overflowWrap="anywhere">
            {amount}
          </styled.span>
          {(fiat || summary) && (
            <styled.span textStyle="caption.02" color="ink.text-subdued">
              {fiat}
              {fiat && summary ? ' · ' : null}
              {compactFeeCaption(summary)}
            </styled.span>
          )}
          {notes.length > 0 && (
            <styled.span textStyle="caption.02" color="ink.text-subdued">
              <ApprovalLinesText lines={notes} />
            </styled.span>
          )}
        </Stack>
      </HandshakeValueRow>
    </HandshakeLabeledRow>
  );
}

export function HandshakeFeeFootnote({ row, children }: DirectionFeeFootnoteProps) {
  return (
    <Stack
      gap="0"
      bg="ink.background-secondary"
      borderWidth={1}
      borderColor="ink.border-default"
      borderRadius="md"
      data-approval-zone="fee-group"
    >
      {row}
      <Flex
        gap="space.02"
        alignItems="flex-start"
        mx="space.04"
        py="space.03"
        borderTopWidth={1}
        borderColor="ink.border-default"
        data-approval-zone="fee-footnote"
      >
        <StatementLane>
          <InfoCircleIcon variant="small" color="ink.text-subdued" />
        </StatementLane>
        <styled.p textStyle="caption.01" color="ink.text-subdued" textWrapStyle="pretty">
          {children}
        </styled.p>
      </Flex>
    </Stack>
  );
}

export function HandshakeRow({ label, value, caption, action }: DirectionRowProps) {
  const isInteractive = isHandshakeAction(action);
  return (
    <HandshakeLabeledRow
      px={isInteractive ? 'space.04' : '0'}
      py={isInteractive ? 'space.03' : undefined}
      style={isInteractive ? undefined : approvalFieldPaddingStyle}
      minHeight="36px"
      className={isInteractive ? handshakeFilledRow : undefined}
    >
      <HandshakeLabelRow
        label={label === 'To' ? 'Recipient' : label}
        trailing={isInteractive ? <HandshakeAction action={action} /> : action}
      />
      <Stack gap="0" minWidth={0}>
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
    </HandshakeLabeledRow>
  );
}

interface CheckTextProps {
  title: string;
  caption?: ReactNode;
}

function CheckText({ title, caption }: CheckTextProps) {
  return (
    <Stack gap="0" minWidth={0}>
      <styled.span textStyle="label.02">{title}</styled.span>
      {caption && (
        <styled.span textStyle="caption.02" color="ink.text-subdued">
          {caption}
        </styled.span>
      )}
    </Stack>
  );
}

export function HandshakeCheckRow({ icon, title, caption }: DirectionCheckRowProps) {
  return (
    <Flex gap="space.02" alignItems="flex-start" py="space.02">
      <StatementLane>{icon}</StatementLane>
      <CheckText title={title} caption={caption} />
    </Flex>
  );
}

export function HandshakePermission({ kind, children }: DirectionPermissionProps) {
  return (
    <Flex gap="space.02" alignItems="flex-start" py="space.02">
      <StatementLane>
        {kind === 'can' ? (
          <CheckmarkIcon variant="small" color="ink.text-primary" />
        ) : (
          <ShieldIcon variant="small" color="ink.text-primary" />
        )}
      </StatementLane>
      <styled.span textStyle="body.02" minWidth={0}>
        {children}
      </styled.span>
    </Flex>
  );
}

export function HandshakeAccountPicker({
  account,
  caption,
  isConnected,
}: DirectionAccountPickerProps) {
  return (
    <HandshakeLabeledRow
      px="space.04"
      py="space.03"
      className={handshakeFilledRow}
      data-approval-zone="account-picker"
    >
      <HandshakeLabelRow label="Account" trailing={<HandshakeActionCue label="Change" />} />
      <HandshakeValueRow icon={<AccountAvatar account={account} size="lg" hasTile />} centerIcon>
        <Stack gap="0" flex="1" minWidth={0}>
          <Flex alignItems="center" gap="space.02" flexWrap="wrap">
            <styled.span textStyle="label.02">{account.name}</styled.span>
            {isConnected && <Badge label="Connected" variant="success" />}
          </Flex>
          <styled.span
            textStyle="caption.01"
            color="ink.text-subdued"
            overflowWrap="anywhere"
            title={account.address}
          >
            {caption === account.address ? truncateMiddle(account.address) : caption}
          </styled.span>
        </Stack>
      </HandshakeValueRow>
    </HandshakeLabeledRow>
  );
}

export function HandshakeDisclosureRow({
  label,
  caption,
  isExternal,
  presentation = 'overlay',
  isExpanded,
}: DirectionDisclosureRowProps) {
  return (
    <Flex
      alignItems="center"
      justifyContent="space-between"
      gap="space.03"
      px="space.04"
      py="space.03"
      minHeight="44px"
      className={handshakeFilledRow}
    >
      <Stack gap="0" minWidth={0}>
        <styled.span textStyle="label.02">{label}</styled.span>
        {caption && (
          <styled.span textStyle="caption.01" color="ink.text-subdued">
            {caption}
          </styled.span>
        )}
      </Stack>
      <ApprovalInteractionIndicator
        presentation={presentation}
        isExternal={isExternal}
        isExpanded={isExpanded}
      />
    </Flex>
  );
}

export function HandshakeSwitchRow({
  switchId,
  title,
  caption,
  icon,
  isChecked,
  onCheckedChange,
}: DirectionSwitchRowProps) {
  const captionId = caption ? `${switchId}-caption` : undefined;
  return (
    <Flex
      position="relative"
      alignItems="center"
      gap="space.03"
      px="space.04"
      py="space.03"
      className={handshakeFilledRow}
    >
      {icon && (
        <Box flexShrink={0} lineHeight={0}>
          {icon}
        </Box>
      )}
      <Stack gap="0" flex="1" minWidth={0}>
        <styled.label
          htmlFor={switchId}
          _after={{ content: '""', position: 'absolute', inset: 0 }}
          display="flex"
          minWidth={0}
          textStyle="label.02"
          cursor="pointer"
        >
          {title}
        </styled.label>
        {caption && (
          <styled.span id={captionId} textStyle="caption.01" color="ink.text-subdued">
            {caption}
          </styled.span>
        )}
      </Stack>
      <Box position="relative" flexShrink={0} lineHeight={0}>
        <Switch.Root
          id={switchId}
          aria-describedby={captionId}
          checked={isChecked}
          onCheckedChange={onCheckedChange}
        >
          <Switch.Thumb />
        </Switch.Root>
      </Box>
    </Flex>
  );
}

export function HandshakeChoice({
  label,
  icon,
  avatar,
  caption,
  badge,
  value,
  valueCaption,
  isSelected,
  isDisabled,
  children,
  onSelect,
}: DirectionChoiceProps) {
  const textColor = isDisabled ? 'ink.text-non-interactive' : 'ink.text-primary';
  const leading = avatar ?? (icon && <HandshakeTile>{icon}</HandshakeTile>);
  return (
    <Stack gap="0" className={isDisabled ? handshakeOutline : handshakeFilledRow}>
      <styled.button
        type="button"
        role="radio"
        aria-checked={isSelected}
        disabled={isDisabled}
        display="flex"
        width="100%"
        alignItems="flex-start"
        gap="space.03"
        px="space.04"
        py="space.03"
        textAlign="left"
        cursor={isDisabled ? 'not-allowed' : 'pointer'}
        onClick={onSelect}
      >
        <HandshakeLabeledRow flex="1">
          <HandshakeLabelRow
            label={
              <Flex alignItems="center" gap="space.02" flexWrap="wrap">
                <styled.span textStyle="label.02" color={textColor}>
                  {label}
                </styled.span>
                {badge}
              </Flex>
            }
            trailing={<ChoiceIndicator isSelected={isSelected} isDisabled={isDisabled} />}
          />
          {(leading || value || caption) && (
            <HandshakeValueRow icon={leading} centerIcon={Boolean(avatar)}>
              <Stack gap="0" flex="1" minWidth={0}>
                {value && (
                  <styled.span textStyle="label.02" color={textColor} overflowWrap="anywhere">
                    {value}
                  </styled.span>
                )}
                {valueCaption && (
                  <styled.span textStyle="caption.02" color="ink.text-subdued">
                    {valueCaption}
                  </styled.span>
                )}
                {caption && (
                  <styled.span textStyle="caption.01" color="ink.text-subdued">
                    <ApprovalLinesText lines={caption} />
                  </styled.span>
                )}
              </Stack>
            </HandshakeValueRow>
          )}
        </HandshakeLabeledRow>
      </styled.button>
      {isSelected && children && (
        <Box px="space.04" pb="space.03" style={{ paddingLeft: leading ? '60px' : undefined }}>
          {children}
        </Box>
      )}
    </Stack>
  );
}

export function HandshakeGuarantee({ kind, label, isWeak, children }: DirectionGuaranteeProps) {
  if (isWeak) return <ApprovalCaution title={label}>{children}</ApprovalCaution>;
  return (
    <Flex gap="space.02" alignItems="flex-start" data-approval-zone="guarantee">
      <StatementLane>
        <ApprovalGuaranteeIcon kind={kind} isWeak={false} />
      </StatementLane>
      <styled.p textStyle="caption.01" color="ink.text-subdued" textWrapStyle="pretty">
        <styled.span color="ink.text-primary">{label}.</styled.span> {children}
      </styled.p>
    </Flex>
  );
}
