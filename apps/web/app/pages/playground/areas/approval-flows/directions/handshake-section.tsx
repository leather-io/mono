import { Children, Fragment, type ReactNode, isValidElement } from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { ArrowDownIcon } from '@leather.io/ui';

import { ApprovalAccountPickerButton } from '../pattern/approval-account-picker-sheet';
import { ApprovalArgumentRow } from '../pattern/approval-argument-row';
import { ApprovalChoiceList } from '../pattern/approval-choice';
import {
  type ApprovalAssetDirection,
  type ApprovalGuaranteeKind,
  type DirectionSectionProps,
  isWhatMovesLabel,
} from '../pattern/approval-direction';
import { ApprovalFingerprint } from '../pattern/approval-fingerprint';
import { ApprovalAccountPicker } from '../pattern/approval-identity';
import { ApprovalInteractionIndicator } from '../pattern/approval-interaction-indicator';
import { ApprovalCaution, ApprovalGuarantee, ApprovalNote } from '../pattern/approval-notices';
import {
  ApprovalAssetRow,
  ApprovalDisclosureRow,
  ApprovalFeeRow,
  ApprovalRecipientRow,
  ApprovalRow,
} from '../pattern/approval-rows';
import { ApprovalSigners } from '../pattern/approval-signers';
import {
  approvalCompactRowsStyle,
  approvalContentInsetStyle,
  approvalSectionGapStyle,
  approvalSpacingValue,
} from '../pattern/approval-spacing';
import { approvalFieldDividers } from '../pattern/approval-surface';
import { ApprovalSwitchRow } from '../pattern/approval-switch-row';
import { ApprovalPanel } from '../pattern/approval-tray';
import { HandshakeLabelRow } from './handshake-primitives';
import {
  HandshakeAction,
  handshakeInteractiveSurface,
  handshakeOutline,
  isHandshakeAction,
} from './handshake-rows';
import { tactilePress, useTactileRise } from './tactile-motion';

const outgoingLabelPattern = /^(You send|You pay|You lock|Leaves)/;
const weakKinds: ApprovalGuaranteeKind[] = ['unrestricted', 'open'];
const looseTypes: unknown[] = [
  ApprovalNote,
  ApprovalPanel,
  ApprovalCaution,
  ApprovalSigners,
  ApprovalFingerprint,
];
const standaloneInteractiveTypes: unknown[] = [
  ApprovalAccountPicker,
  ApprovalAccountPickerButton,
  ApprovalChoiceList,
  ApprovalDisclosureRow,
  ApprovalSwitchRow,
];
const sectionSpacing = {
  ...approvalContentInsetStyle,
  paddingBlockStart: `var(--approval-section-before, ${approvalSpacingValue('section')})`,
  paddingBlockEnd: approvalSpacingValue('section'),
};
const sectionBoundary = css({
  '--approval-note-inset': '0px',
  '[data-approval-section] + &': {
    '--approval-section-before': '0px',
    '&[data-external-heading]': {
      '--approval-section-before': 'token(spacing.space.03)',
    },
  },
  '[data-approval-callout] + &': {
    '--approval-section-before': 'var(--approval-screen-inset, token(spacing.space.05))',
  },

  '--approval-updated-inset': '60px',
  '& [data-approval-zone=updated]': { mt: 'space.02', pb: '0' },
});
const groupUpdatedInset = css({ '--approval-updated-inset': '44px' });

interface FragmentElementProps {
  children?: ReactNode;
}

interface AssetElementProps {
  label?: string;
  direction?: ApprovalAssetDirection;
}

interface GuaranteeElementProps {
  kind?: unknown;
  isStandalone?: unknown;
}

interface ActionElementProps {
  action?: ReactNode;
  onEdit?(): void;
}

function flatten(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap(child => {
    if (isValidElement<FragmentElementProps>(child) && child.type === Fragment) {
      return flatten(child.props.children);
    }
    return [child];
  });
}

function isOfType(child: ReactNode, types: unknown[]) {
  return isValidElement(child) && types.includes(child.type);
}

function isAsset(child: ReactNode) {
  return isValidElement(child) && child.type === ApprovalAssetRow;
}

function isRecipient(child: ReactNode) {
  return isValidElement(child) && child.type === ApprovalRecipientRow;
}

function isOutgoingAsset(child: ReactNode) {
  if (!isValidElement<AssetElementProps>(child) || child.type !== ApprovalAssetRow) return false;
  if (child.props.direction === 'out') return true;
  if (child.props.direction === 'in') return false;
  return child.props.label !== undefined && outgoingLabelPattern.test(child.props.label);
}

function isGuarantee(child: ReactNode) {
  return isValidElement(child) && child.type === ApprovalGuarantee;
}

function isWeakGuarantee(child: ReactNode) {
  return (
    isValidElement<GuaranteeElementProps>(child) &&
    child.type === ApprovalGuarantee &&
    weakKinds.some(kind => kind === child.props.kind)
  );
}

function isStrongGuarantee(child: ReactNode) {
  return isGuarantee(child) && !isWeakGuarantee(child);
}

function isAttachedGuarantee(child: ReactNode) {
  return (
    isStrongGuarantee(child) &&
    isValidElement<GuaranteeElementProps>(child) &&
    !child.props.isStandalone
  );
}

function hasAction(child: ReactNode) {
  if (!isValidElement<ActionElementProps>(child)) return false;
  if (child.type === ApprovalFeeRow && child.props.onEdit) return true;
  return (
    (child.type === ApprovalFeeRow || child.type === ApprovalRow) &&
    isHandshakeAction(child.props.action)
  );
}

function isInteractive(child: ReactNode) {
  return hasAction(child) || isOfType(child, standaloneInteractiveTypes);
}

function isLoose(child: ReactNode) {
  return isOfType(child, looseTypes);
}

interface RiseProps {
  order: number;
  children: ReactNode;
}

function Rise({ order, children }: RiseProps) {
  const ref = useTactileRise<HTMLDivElement>(order);
  return (
    <Box ref={ref} minWidth={0}>
      {children}
    </Box>
  );
}

interface CardProps {
  order: number;
  children: ReactNode;
}

const amountCardInset = 'space.04';

function AmountCard({ order, children }: CardProps) {
  return (
    <Rise order={order}>
      <Box
        className={cx(handshakeOutline, groupUpdatedInset)}
        px={amountCardInset}
        py={amountCardInset}
        minWidth={0}
      >
        {children}
      </Box>
    </Rise>
  );
}

interface LimitsProps {
  children: ReactNode[];
}

function LimitsFooter({ children }: LimitsProps) {
  return (
    <Stack
      gap="space.03"
      borderTopWidth={1}
      borderColor="ink.border-default"
      pt={amountCardInset}
      data-approval-limits="attached"
    >
      {children}
    </Stack>
  );
}

interface LimitsCardProps extends LimitsProps {
  order?: number;
}

function LimitsCard({ order, children }: LimitsCardProps) {
  if (children.length === 0) return null;
  const card = (
    <Stack
      gap="space.03"
      className={cx(handshakeOutline, groupUpdatedInset)}
      px={amountCardInset}
      py={amountCardInset}
      minWidth={0}
      data-approval-limits="card"
    >
      <HandshakeLabelRow label="Limits" />
      {children}
    </Stack>
  );
  return order === undefined ? card : <Rise order={order}>{card}</Rise>;
}

function RecipientConnector() {
  return (
    <Box position="relative" height="8px" zIndex={1} aria-hidden>
      <Flex
        position="absolute"
        left="50%"
        top="50%"
        transform="translate(-50%, -50%)"
        width="36px"
        height="36px"
        alignItems="center"
        justifyContent="center"
        borderRadius="round"
        borderWidth={1}
        borderColor="ink.border-default"
        bg="ink.background-primary"
      >
        <ArrowDownIcon variant="small" color="ink.text-subdued" />
      </Flex>
    </Box>
  );
}

interface ReadOnlyGroupProps {
  order?: number;
  children: ReactNode[];
}

function ReadOnlyGroup({ order, children }: ReadOnlyGroupProps) {
  if (children.length === 0) return null;
  const isFieldList = children.every(child => isOfType(child, [ApprovalRow, ApprovalArgumentRow]));
  const group = (
    <Stack
      gap={isFieldList ? '0' : 'space.01'}
      className={cx(handshakeOutline, groupUpdatedInset, isFieldList && approvalFieldDividers)}
      style={children.length > 1 ? approvalCompactRowsStyle : undefined}
      px="space.04"
      py="space.02"
      minWidth={0}
      css={{ '& [data-state=loading]': { bgColor: 'ink.border-default' } }}
    >
      {children.map((child, index) => (
        <Box key={index} minWidth={0}>
          {child}
        </Box>
      ))}
    </Stack>
  );
  return order === undefined ? group : <Rise order={order}>{group}</Rise>;
}

interface InteractiveGroupProps {
  children: ReactNode[];
}

function InteractiveGroup({ children }: InteractiveGroupProps) {
  return (
    <Stack style={approvalSectionGapStyle} minWidth={0}>
      {children.map((child, index) => (
        <Box key={index} minWidth={0}>
          {child}
        </Box>
      ))}
    </Stack>
  );
}

interface LabelledItemProps {
  label?: unknown;
}

function singleItemLabel(items: ReactNode[]) {
  if (items.length !== 1) return undefined;
  const [item] = items;
  if (!isValidElement<LabelledItemProps>(item)) return undefined;
  if (item.type === ApprovalAccountPicker || item.type === ApprovalAccountPickerButton) {
    return 'Account';
  }
  if (
    !isOfType(item, [
      ApprovalAssetRow,
      ApprovalRecipientRow,
      ApprovalFeeRow,
      ApprovalRow,
      ApprovalDisclosureRow,
    ])
  ) {
    return undefined;
  }
  const label = item.props.label;
  if (typeof label === 'string') return label === 'To' ? 'Recipient' : label;
  if (item.type === ApprovalFeeRow) return 'Network fee';
  if (item.type === ApprovalRecipientRow) return 'Recipient';
  return undefined;
}

function sectionHeadingLabel(label: string | undefined, trailing: ReactNode, items: ReactNode[]) {
  if (isWhatMovesLabel(label)) return undefined;
  if (!label || trailing) return label;
  const itemLabel = singleItemLabel(items);
  return itemLabel?.trim().toLowerCase() === label.trim().toLowerCase() ? undefined : label;
}

interface HeadingProps {
  label?: string;
  trailing?: ReactNode;
}

function Heading({ label, trailing }: HeadingProps) {
  if (!label && !trailing) return null;
  return (
    <Flex
      alignItems="center"
      justifyContent="space-between"
      gap="space.02"
      pb="space.02"
      minHeight="24px"
    >
      {label && (
        <styled.h2
          display="flex"
          alignItems="center"
          gap="space.01"
          textStyle="label.03"
          color="ink.text-subdued"
        >
          {label}
        </styled.h2>
      )}
      {trailing && <HandshakeAction action={trailing} />}
    </Flex>
  );
}

type FlowKind = 'single' | 'interactive' | 'read-only';

interface FlowBlock {
  kind: FlowKind;
  rows: ReactNode[];
}

function flowKind(child: ReactNode): FlowKind {
  if (isInteractive(child)) return 'interactive';
  if (isLoose(child) || isWeakGuarantee(child)) return 'single';
  return 'read-only';
}

function groupFlow(items: ReactNode[]) {
  return items.reduce<FlowBlock[]>((blocks, child) => {
    const kind = flowKind(child);
    const last = blocks.at(-1);
    if (kind !== 'single' && last && last.kind === kind) {
      return [...blocks.slice(0, -1), { kind, rows: [...last.rows, child] }];
    }
    return [...blocks, { kind, rows: [child] }];
  }, []);
}

function renderFlow(items: ReactNode[], startOrder?: number) {
  return groupFlow(items).map((block, index) => {
    if (block.kind === 'single') return <Box key={index}>{block.rows}</Box>;
    if (block.kind === 'interactive') {
      return <InteractiveGroup key={index}>{block.rows}</InteractiveGroup>;
    }
    return (
      <ReadOnlyGroup key={index} order={startOrder === undefined ? undefined : startOrder + index}>
        {block.rows}
      </ReadOnlyGroup>
    );
  });
}

function ChangesSection({ label, trailing, children, isSwap }: DirectionSectionProps) {
  const items = flatten(children);
  const headingLabel = sectionHeadingLabel(label, trailing, items);
  const outs = items.filter(isOutgoingAsset);
  const targets = [
    ...items.filter(isRecipient),
    ...items.filter(child => isAsset(child) && !isOutgoingAsset(child)),
  ];
  const weak = items.filter(isWeakGuarantee);
  const strong = items.filter(isStrongGuarantee);
  const rest = items.filter(child => !isAsset(child) && !isRecipient(child) && !isGuarantee(child));
  const cards = [...outs, ...targets];
  const [incoming] = targets;
  const lastOutIndex = outs.length - 1;
  const connectsToRecipient = !isSwap && outs.length > 0 && isRecipient(incoming);
  const isSwapPair =
    isSwap &&
    outs.length === 1 &&
    targets.length === 1 &&
    isValidElement<AssetElementProps>(incoming) &&
    incoming.type === ApprovalAssetRow &&
    incoming.props.direction === 'in';
  const hasAnchor = isSwapPair || outs.length > 0;
  const attached = hasAnchor ? strong.filter(isAttachedGuarantee) : [];
  const detached = strong.filter(child => !attached.includes(child));
  return (
    <styled.section
      data-approval-section={label ?? ''}
      data-external-heading={headingLabel ? '' : undefined}
      aria-label={headingLabel ? undefined : label}
      style={sectionSpacing}
      className={sectionBoundary}
    >
      <Heading label={headingLabel} trailing={trailing} />
      <Stack style={approvalSectionGapStyle}>
        {weak.map((child, index) => (
          <Box key={index}>{child}</Box>
        ))}
        {isSwapPair ? (
          <AmountCard order={0}>
            <Stack
              gap={amountCardInset}
              style={approvalCompactRowsStyle}
              data-approval-swap-movements=""
            >
              {outs[0]}
              <Box borderTopWidth={1} borderColor="ink.border-default" pt={amountCardInset}>
                {incoming}
              </Box>
              {attached.length > 0 && <LimitsFooter>{attached}</LimitsFooter>}
            </Stack>
          </AmountCard>
        ) : (
          cards.length > 0 && (
            <Stack gap="0" isolation="isolate">
              {outs.map((child, index) => (
                <Box
                  key={`out-${index}`}
                  style={{ paddingTop: index === 0 ? 0 : approvalSpacingValue('section') }}
                >
                  <AmountCard order={index}>
                    {index === lastOutIndex && attached.length > 0 ? (
                      <Stack gap={amountCardInset}>
                        {child}
                        <LimitsFooter>{attached}</LimitsFooter>
                      </Stack>
                    ) : (
                      child
                    )}
                  </AmountCard>
                </Box>
              ))}
              {connectsToRecipient && (
                <Box position="relative" zIndex={1}>
                  <Rise order={outs.length}>
                    <RecipientConnector />
                  </Rise>
                </Box>
              )}
              {targets.map((child, index) => (
                <Box
                  key={`target-${index}`}
                  style={{
                    paddingTop:
                      index === 0 && (connectsToRecipient || !outs.length)
                        ? 0
                        : approvalSpacingValue('section'),
                  }}
                >
                  <AmountCard order={outs.length + 1 + index}>{child}</AmountCard>
                </Box>
              ))}
            </Stack>
          )
        )}
        <LimitsCard>{detached}</LimitsCard>
        {renderFlow(rest, isSwapPair ? 1 : cards.length + 1)}
      </Stack>
    </styled.section>
  );
}

function DisclosureSection({ label, summary, isOpen, onToggle, children }: DirectionSectionProps) {
  const items = flatten(children);
  return (
    <styled.section
      data-approval-section={label ?? ''}
      style={sectionSpacing}
      className={sectionBoundary}
    >
      <styled.button
        type="button"
        display="flex"
        width="100%"
        alignItems="center"
        justifyContent="space-between"
        gap="space.03"
        px="space.04"
        minHeight="44px"
        textAlign="left"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={cx(handshakeInteractiveSurface, tactilePress)}
      >
        <Flex alignItems="center" gap="space.02" minWidth={0}>
          <styled.span textStyle="label.02" flexShrink={0}>
            {label}
          </styled.span>
          {!isOpen && summary && (
            <styled.span textStyle="caption.01" color="ink.text-subdued" truncate>
              {summary}
            </styled.span>
          )}
        </Flex>
        <ApprovalInteractionIndicator presentation="inline" isExpanded={isOpen} />
      </styled.button>
      {isOpen && (
        <Stack style={{ ...approvalSectionGapStyle, paddingTop: approvalSpacingValue('section') }}>
          {renderFlow(items.filter(child => !isStrongGuarantee(child)))}
          {items.filter(isStrongGuarantee)}
        </Stack>
      )}
    </styled.section>
  );
}

function GroupSection({ label, trailing, children }: DirectionSectionProps) {
  const items = flatten(children);
  const headingLabel = sectionHeadingLabel(label, trailing, items);
  return (
    <styled.section
      data-approval-section={label ?? ''}
      data-external-heading={headingLabel ? '' : undefined}
      aria-label={headingLabel ? undefined : label}
      style={sectionSpacing}
      className={sectionBoundary}
    >
      <Heading label={headingLabel} trailing={trailing} />
      <Stack style={approvalSectionGapStyle}>
        {renderFlow(
          items.filter(child => !isStrongGuarantee(child)),
          0
        )}
        <LimitsCard>{items.filter(isStrongGuarantee)}</LimitsCard>
      </Stack>
    </styled.section>
  );
}

export function HandshakeSection(props: DirectionSectionProps) {
  if (props.collapsible && props.label) return <DisclosureSection {...props} />;
  if (flatten(props.children).some(child => isAsset(child) || isRecipient(child))) {
    return <ChangesSection {...props} />;
  }
  return <GroupSection {...props} />;
}
