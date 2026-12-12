import {
  Children,
  type ComponentProps,
  Fragment,
  type ReactNode,
  isValidElement,
  useId,
} from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { ArrowDownIcon } from '../../icons/arrow-down-icon.web';
import { Pressable } from '../pressable/pressable.web';
import { ApprovalArgumentRow } from './approval-argument-row.web';
import { ApprovalChoiceList } from './approval-choice.web';
import { ApprovalFingerprint } from './approval-fingerprint.web';
import { hasVisibleCharacter } from './approval-format.web';
import { ApprovalAccountPicker } from './approval-identity.web';
import { ApprovalInteractionIndicator } from './approval-interaction-indicator.web';
import { ApprovalCaution, ApprovalGuarantee, ApprovalNote } from './approval-notices.web';
import { ApprovalLabelRow, approvalPressableRow } from './approval-primitives.web';
import {
  ApprovalAssetRow,
  ApprovalContractRow,
  ApprovalCopyAction,
  ApprovalFeeRow,
  ApprovalRecipientRow,
  ApprovalRow,
} from './approval-rows.web';
import { ApprovalSigners } from './approval-signers.web';
import {
  approvalCompactRowsStyle,
  approvalContentInsetStyle,
  approvalSectionGapStyle,
  approvalSpacingValue,
} from './approval-spacing.web';
import { approvalFieldDividers, approvalGroupSurface } from './approval-surface.web';
import { ApprovalSwitchRow } from './approval-switch-row.web';
import { useTactileRise } from './approval-tactile-motion.web';
import { ApprovalPanel } from './approval-tray.web';
import type { ApprovalGuaranteeKind } from './approval-types.web';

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
  ApprovalChoiceList,
  ApprovalSwitchRow,
];
const fieldTypes: unknown[] = [ApprovalRow, ApprovalContractRow, ApprovalArgumentRow];
const noDisclosureLabel = 'Details';
const limitsLabel = 'Limits';
const sectionSpacing = {
  ...approvalContentInsetStyle,
  paddingBlockStart: `var(--approval-section-before, ${approvalSpacingValue('section')})`,
  paddingBlockEnd: approvalSpacingValue('section'),
};
const sectionBoundary = css({
  overflowWrap: 'anywhere',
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

  '--approval-updated-inset': 'max(0px, min(60px, calc(100% - 60px)))',
  '& [data-approval-zone=updated]': { mt: 'space.02', pb: '0' },
  '& button': { scrollMarginBlock: 'token(spacing.space.01)' },
});
const groupUpdatedInset = css({
  '--approval-updated-inset': 'max(0px, min(44px, calc(100% - 60px)))',
});
const groupInset = css({
  paddingInline: 'clamp(0px, calc((100% - 70px) / 2), token(spacing.space.04))',
});
const groupDividerClip = css({ overflowX: 'clip' });
const disclosureTrigger = css({ minHeight: '44px', px: 'space.04', py: 'space.02' });

type AssetRowProps = ComponentProps<typeof ApprovalAssetRow>;
type GuaranteeProps = ComponentProps<typeof ApprovalGuarantee>;
type RowProps = ComponentProps<typeof ApprovalRow>;
type FeeRowProps = ComponentProps<typeof ApprovalFeeRow>;

interface FragmentElementProps {
  children?: ReactNode;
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

function hasDirection(child: ReactNode, direction: AssetRowProps['direction']) {
  return (
    isValidElement<AssetRowProps>(child) &&
    child.type === ApprovalAssetRow &&
    child.props.direction === direction
  );
}

function isOutgoingAsset(child: ReactNode) {
  return hasDirection(child, 'out');
}

function isGuarantee(child: ReactNode) {
  return isValidElement(child) && child.type === ApprovalGuarantee;
}

function isWeakGuarantee(child: ReactNode) {
  return (
    isValidElement<GuaranteeProps>(child) &&
    child.type === ApprovalGuarantee &&
    weakKinds.includes(child.props.kind)
  );
}

function isWarning(child: ReactNode) {
  return isWeakGuarantee(child) || (isValidElement(child) && child.type === ApprovalCaution);
}

function isStrongGuarantee(child: ReactNode) {
  return isGuarantee(child) && !isWeakGuarantee(child);
}

function isAttachedGuarantee(child: ReactNode) {
  return (
    isStrongGuarantee(child) && isValidElement<GuaranteeProps>(child) && !child.props.isStandalone
  );
}

function isCopyAction(action: ReactNode) {
  return isValidElement(action) && action.type === ApprovalCopyAction;
}

function isPressableRow(child: ReactNode) {
  if (!isValidElement<RowProps>(child) || child.type !== ApprovalRow) return false;
  const { action, onAction } = child.props;
  return Boolean(onAction) && Boolean(action) && !isCopyAction(action);
}

function isEditableFee(child: ReactNode) {
  return (
    isValidElement<FeeRowProps>(child) &&
    child.type === ApprovalFeeRow &&
    Boolean(child.props.onEdit)
  );
}

function isInteractive(child: ReactNode) {
  return (
    isPressableRow(child) || isEditableFee(child) || isOfType(child, standaloneInteractiveTypes)
  );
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
        className={cx(approvalGroupSurface, groupUpdatedInset, groupInset)}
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
    <Stack gap="space.03" borderTopWidth={1} borderColor="ink.border-default" pt={amountCardInset}>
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
      className={cx(approvalGroupSurface, groupUpdatedInset, groupInset)}
      py={amountCardInset}
      minWidth={0}
    >
      <ApprovalLabelRow label={limitsLabel} />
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
  const isFieldList = children.every(child => isOfType(child, fieldTypes));
  const group = (
    <Stack
      gap={isFieldList ? '0' : 'space.01'}
      className={cx(
        approvalGroupSurface,
        groupUpdatedInset,
        groupInset,
        groupDividerClip,
        isFieldList && approvalFieldDividers
      )}
      style={children.length > 1 ? approvalCompactRowsStyle : undefined}
      py="space.02"
      minWidth={0}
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

type ApprovalSectionHeadingLevel = 2 | 3;

interface HeadingTextProps {
  id: string;
  level: ApprovalSectionHeadingLevel;
  children: ReactNode;
}

function HeadingText({ id, level, children }: HeadingTextProps) {
  const Tag = level === 3 ? styled.h3 : styled.h2;
  return (
    <Tag
      id={id}
      textStyle="label.03"
      color="ink.text-subdued"
      minWidth={0}
      overflowWrap="anywhere"
      unicodeBidi="isolate"
    >
      {children}
    </Tag>
  );
}

interface HeadingProps {
  id: string;
  level: ApprovalSectionHeadingLevel;
  label?: string;
  trailing?: ReactNode;
}

function Heading({ id, level, label, trailing }: HeadingProps) {
  if (!label && !trailing) return null;
  return (
    <Flex
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      gap="space.02"
      pb="space.02"
      minHeight="24px"
    >
      {label && (
        <HeadingText id={id} level={level}>
          {label}
        </HeadingText>
      )}
      {trailing && (
        <Box minWidth={0} maxWidth="100%" marginLeft="auto" overflowWrap="anywhere">
          {trailing}
        </Box>
      )}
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

interface SectionFrameProps {
  label?: string;
  headingLevel: ApprovalSectionHeadingLevel;
  isHeadingHidden?: boolean;
  trailing?: ReactNode;
  children: ReactNode;
}

function SectionFrame({
  label,
  headingLevel,
  isHeadingHidden,
  trailing,
  children,
}: SectionFrameProps) {
  const headingId = useId();
  const shownLabel = isHeadingHidden ? undefined : label;
  return (
    <styled.section
      data-approval-section=""
      data-external-heading={shownLabel ? '' : undefined}
      aria-labelledby={shownLabel ? headingId : undefined}
      aria-label={shownLabel ? undefined : label}
      style={sectionSpacing}
      className={sectionBoundary}
    >
      <Heading id={headingId} level={headingLevel} label={shownLabel} trailing={trailing} />
      <Stack style={approvalSectionGapStyle}>{children}</Stack>
    </styled.section>
  );
}

interface MovementsProps {
  items: ReactNode[];
  isSwap?: boolean;
}

function Movements({ items, isSwap }: MovementsProps) {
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
    isSwap && outs.length === 1 && targets.length === 1 && hasDirection(incoming, 'in');
  const hasAnchor = isSwapPair || outs.length === 1;
  const attached = hasAnchor ? strong.filter(isAttachedGuarantee) : [];
  const detached = strong.filter(child => !attached.includes(child));
  return (
    <>
      {weak.map((child, index) => (
        <Box key={index}>{child}</Box>
      ))}
      {isSwapPair ? (
        <AmountCard order={0}>
          <Stack gap={amountCardInset} style={approvalCompactRowsStyle}>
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
    </>
  );
}

interface DisclosureSectionProps {
  label: string;
  headingLevel: ApprovalSectionHeadingLevel;
  summary?: string;
  isOpen: boolean;
  items: ReactNode[];
  onToggle(): void;
}

function DisclosureSection({
  label,
  headingLevel,
  summary,
  isOpen,
  items,
  onToggle,
}: DisclosureSectionProps) {
  const headingId = useId();
  const contentId = useId();
  const Tag = headingLevel === 3 ? styled.h3 : styled.h2;
  const warnings = items.filter(isWarning);
  const hidden = items.filter(child => !isWarning(child));
  const blockStyle = { ...approvalSectionGapStyle, paddingTop: approvalSpacingValue('section') };
  return (
    <styled.section
      data-approval-section=""
      aria-labelledby={headingId}
      style={sectionSpacing}
      className={sectionBoundary}
    >
      <Tag>
        <Pressable
          type="button"
          className={cx(approvalPressableRow, disclosureTrigger)}
          aria-expanded={isOpen}
          aria-controls={isOpen ? contentId : undefined}
          onClick={onToggle}
        >
          <Flex alignItems="center" justifyContent="space-between" gap="space.03">
            <Flex alignItems="center" columnGap="space.02" flexWrap="wrap" minWidth={0}>
              <styled.span
                id={headingId}
                textStyle="label.02"
                minWidth={0}
                overflowWrap="anywhere"
                unicodeBidi="isolate"
              >
                {label}
              </styled.span>
              {!isOpen && summary && (
                <styled.span
                  textStyle="caption.01"
                  color="ink.text-subdued"
                  minWidth={0}
                  overflowWrap="anywhere"
                  unicodeBidi="isolate"
                >
                  {summary}
                </styled.span>
              )}
            </Flex>
            <ApprovalInteractionIndicator isExpanded={isOpen} />
          </Flex>
        </Pressable>
      </Tag>
      {warnings.length > 0 && (
        <Stack style={blockStyle}>
          {warnings.map((child, index) => (
            <Box key={index}>{child}</Box>
          ))}
        </Stack>
      )}
      {isOpen && (
        <Stack id={contentId} style={blockStyle}>
          {renderFlow(hidden.filter(child => !isStrongGuarantee(child)))}
          {hidden.filter(isStrongGuarantee)}
        </Stack>
      )}
    </styled.section>
  );
}

interface ApprovalSectionBaseProps {
  label?: string;
  headingLevel?: ApprovalSectionHeadingLevel;
  children: ReactNode;
}

interface ApprovalPlainSectionProps extends ApprovalSectionBaseProps {
  isSwap?: boolean;
  isHeadingHidden?: boolean;
  trailing?: ReactNode;
  summary?: undefined;
  isOpen?: undefined;
  onToggle?: undefined;
}

interface ApprovalCollapsibleSectionProps extends ApprovalSectionBaseProps {
  summary?: string;
  isOpen: boolean;
  onToggle(): void;
  isSwap?: undefined;
  isHeadingHidden?: undefined;
  trailing?: undefined;
}

type ApprovalSectionProps = ApprovalPlainSectionProps | ApprovalCollapsibleSectionProps;

export function ApprovalSection({
  label,
  headingLevel = 2,
  isSwap,
  isHeadingHidden,
  trailing,
  summary,
  isOpen,
  onToggle,
  children,
}: ApprovalSectionProps) {
  const items = flatten(children);
  const shownLabel = label !== undefined && hasVisibleCharacter(label) ? label : undefined;
  if (items.length === 0) return null;
  if (onToggle) {
    return (
      <DisclosureSection
        label={shownLabel ?? noDisclosureLabel}
        headingLevel={headingLevel}
        summary={summary !== undefined && hasVisibleCharacter(summary) ? summary : undefined}
        isOpen={Boolean(isOpen)}
        items={items}
        onToggle={onToggle}
      />
    );
  }
  const hasMovements = items.some(child => isAsset(child) || isRecipient(child));
  return (
    <SectionFrame
      label={shownLabel}
      headingLevel={headingLevel}
      isHeadingHidden={isHeadingHidden}
      trailing={trailing}
    >
      {hasMovements ? (
        <Movements items={items} isSwap={isSwap} />
      ) : (
        <>
          {renderFlow(
            items.filter(child => !isStrongGuarantee(child)),
            0
          )}
          <LimitsCard>{items.filter(isStrongGuarantee)}</LimitsCard>
        </>
      )}
    </SectionFrame>
  );
}
