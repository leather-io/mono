import {
  Children,
  type ComponentProps,
  Fragment,
  type ReactNode,
  createContext,
  isValidElement,
  useContext,
  useId,
} from 'react';

import { css, cx } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { ArrowDownIcon } from '../../icons/arrow-down-icon.web';
import { Pressable } from '../pressable/pressable.web';
import { hasVisibleCharacter } from './approval-format.shared';
import { ApprovalInteractionIndicator } from './approval-interaction-indicator.web';
import {
  ApprovalGuarantee,
  ApprovalWeakGuarantee,
  isWeakGuaranteeKind,
} from './approval-notices.web';
import { ApprovalLabelRow, approvalPressableRow } from './approval-primitives.web';
import { ApprovalAssetRow, ApprovalRecipientRow } from './approval-rows.web';
import {
  approvalCompactRowsStyle,
  approvalContentInsetStyle,
  approvalSectionGap,
  approvalSectionGapStyle,
} from './approval-spacing.web';
import { approvalFieldDividers, approvalGroupSurface } from './approval-surface.web';
import { useTactileRise } from './approval-tactile-motion.web';
import type { ApprovalGuaranteeKind } from './approval.types.shared';

const noDisclosureLabel = 'Details';
const limitsLabel = 'Limits';
const sectionSpacing = {
  ...approvalContentInsetStyle,
  paddingBlockStart: `var(--approval-section-before, ${approvalSectionGap})`,
  paddingBlockEnd: approvalSectionGap,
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
    '--approval-section-before': 'token(spacing.space.05)',
  },

  '& button': { scrollMarginBlock: 'token(spacing.space.01)' },
});
const groupInset = css({
  paddingInline: 'clamp(0px, calc((100% - 70px) / 2), token(spacing.space.04))',
});
const groupDividerClip = css({ overflowX: 'clip' });
const disclosureTrigger = css({ minHeight: '44px', px: 'space.04', py: 'space.02' });

type AssetRowProps = ComponentProps<typeof ApprovalAssetRow>;
type RecipientRowProps = ComponentProps<typeof ApprovalRecipientRow>;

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

const ApprovalRiseOrderContext = createContext<number | undefined>(undefined);

function withRiseOrder(items: ReactNode[]) {
  return items.map((child, index) => (
    <ApprovalRiseOrderContext.Provider key={index} value={index}>
      {child}
    </ApprovalRiseOrderContext.Provider>
  ));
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
      <Box className={cx(approvalGroupSurface, groupInset)} py={amountCardInset} minWidth={0}>
        {children}
      </Box>
    </Rise>
  );
}

interface LimitsFooterProps {
  children: ReactNode[];
}

function LimitsFooter({ children }: LimitsFooterProps) {
  return (
    <Stack gap="space.03" borderTopWidth={1} borderColor="ink.border-default" pt={amountCardInset}>
      {children}
    </Stack>
  );
}

interface ApprovalLimitsProps {
  children: ReactNode;
}

export function ApprovalLimits({ children }: ApprovalLimitsProps) {
  if (flatten(children).length === 0) return null;
  return (
    <Stack
      gap="space.03"
      className={cx(approvalGroupSurface, groupInset)}
      py={amountCardInset}
      minWidth={0}
    >
      <ApprovalLabelRow label={limitsLabel} />
      {children}
    </Stack>
  );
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

interface GroupProps {
  isFieldList: boolean;
  children: ReactNode;
}

function Group({ isFieldList, children }: GroupProps) {
  const order = useContext(ApprovalRiseOrderContext);
  const rows = flatten(children);
  if (rows.length === 0) return null;
  const group = (
    <Stack
      gap={isFieldList ? '0' : 'space.01'}
      className={cx(
        approvalGroupSurface,
        groupInset,
        groupDividerClip,
        isFieldList && approvalFieldDividers
      )}
      style={rows.length > 1 ? approvalCompactRowsStyle : undefined}
      py="space.02"
      minWidth={0}
    >
      {rows.map((child, index) => (
        <Box key={index} minWidth={0}>
          {child}
        </Box>
      ))}
    </Stack>
  );
  return order === undefined ? group : <Rise order={order}>{group}</Rise>;
}

interface ApprovalGroupProps {
  children: ReactNode;
}

export function ApprovalFieldGroup({ children }: ApprovalGroupProps) {
  return <Group isFieldList>{children}</Group>;
}

export function ApprovalGroup({ children }: ApprovalGroupProps) {
  return <Group isFieldList={false}>{children}</Group>;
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

interface ApprovalMovementLimit {
  kind: ApprovalGuaranteeKind;
  text: ReactNode;
  isStandalone?: boolean;
}

interface ApprovalMovementsProps {
  isSwap?: boolean;
  assets?: AssetRowProps[];
  recipients?: RecipientRowProps[];
  limits?: ApprovalMovementLimit[];
}

function renderLimits(limits: ApprovalMovementLimit[]) {
  return limits.map(({ kind, text }, index) =>
    isWeakGuaranteeKind(kind) ? (
      <ApprovalWeakGuarantee key={index} kind={kind}>
        {text}
      </ApprovalWeakGuarantee>
    ) : (
      <ApprovalGuarantee key={index} kind={kind}>
        {text}
      </ApprovalGuarantee>
    )
  );
}

export function ApprovalMovements({
  isSwap,
  assets = [],
  recipients = [],
  limits = [],
}: ApprovalMovementsProps) {
  const firstOrder = useContext(ApprovalRiseOrderContext) ?? 0;
  const outAssets = assets.filter(asset => asset.direction === 'out');
  const otherAssets = assets.filter(asset => asset.direction !== 'out');
  const outs = outAssets.map((asset, index) => <ApprovalAssetRow key={index} {...asset} />);
  const targets = [
    ...recipients.map((recipient, index) => (
      <ApprovalRecipientRow key={`recipient-${index}`} {...recipient} />
    )),
    ...otherAssets.map((asset, index) => <ApprovalAssetRow key={`asset-${index}`} {...asset} />),
  ];
  const weak = limits.filter(limit => isWeakGuaranteeKind(limit.kind));
  const strong = limits.filter(limit => !isWeakGuaranteeKind(limit.kind));
  const cardCount = outs.length + targets.length;
  const [incoming] = targets;
  const lastOutIndex = outs.length - 1;
  const connectsToRecipient = !isSwap && outs.length > 0 && recipients.length > 0;
  const isSwapPair =
    isSwap &&
    outs.length === 1 &&
    targets.length === 1 &&
    recipients.length === 0 &&
    otherAssets[0]?.direction === 'in';
  const hasAnchor = isSwapPair || outs.length === 1;
  const attached = hasAnchor ? renderLimits(strong.filter(limit => !limit.isStandalone)) : [];
  const detached = renderLimits(strong.filter(limit => !hasAnchor || limit.isStandalone));
  return (
    <>
      {renderLimits(weak)}
      {isSwapPair ? (
        <AmountCard order={firstOrder}>
          <Stack gap={amountCardInset} style={approvalCompactRowsStyle}>
            {outs[0]}
            <Box borderTopWidth={1} borderColor="ink.border-default" pt={amountCardInset}>
              {incoming}
            </Box>
            {attached.length > 0 && <LimitsFooter>{attached}</LimitsFooter>}
          </Stack>
        </AmountCard>
      ) : (
        cardCount > 0 && (
          <Stack gap="0" isolation="isolate">
            {outs.map((child, index) => (
              <Box
                key={`out-${index}`}
                style={{ paddingTop: index === 0 ? 0 : approvalSectionGap }}
              >
                <AmountCard order={firstOrder + index}>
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
                <Rise order={firstOrder + outs.length}>
                  <RecipientConnector />
                </Rise>
              </Box>
            )}
            {targets.map((child, index) => (
              <Box
                key={`target-${index}`}
                style={{
                  paddingTop:
                    index === 0 && (connectsToRecipient || !outs.length) ? 0 : approvalSectionGap,
                }}
              >
                <AmountCard order={firstOrder + outs.length + 1 + index}>{child}</AmountCard>
              </Box>
            ))}
          </Stack>
        )
      )}
      <ApprovalLimits>{detached}</ApprovalLimits>
    </>
  );
}

interface DisclosureSectionProps {
  label: string;
  headingLevel: ApprovalSectionHeadingLevel;
  summary?: string;
  isOpen: boolean;
  warnings: ReactNode[];
  children: ReactNode;
  onToggle(): void;
}

function DisclosureSection({
  label,
  headingLevel,
  summary,
  isOpen,
  warnings,
  children,
  onToggle,
}: DisclosureSectionProps) {
  const headingId = useId();
  const contentId = useId();
  const Tag = headingLevel === 3 ? styled.h3 : styled.h2;
  const blockStyle = { ...approvalSectionGapStyle, paddingTop: approvalSectionGap };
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
          {children}
        </Stack>
      )}
    </styled.section>
  );
}

function readShownLabel(label?: string) {
  return label !== undefined && hasVisibleCharacter(label) ? label : undefined;
}

interface ApprovalSectionProps {
  label?: string;
  headingLevel?: ApprovalSectionHeadingLevel;
  isHeadingHidden?: boolean;
  trailing?: ReactNode;
  children: ReactNode;
}

export function ApprovalSection({
  label,
  headingLevel = 2,
  isHeadingHidden,
  trailing,
  children,
}: ApprovalSectionProps) {
  const items = flatten(children);
  if (items.length === 0) return null;
  return (
    <SectionFrame
      label={readShownLabel(label)}
      headingLevel={headingLevel}
      isHeadingHidden={isHeadingHidden}
      trailing={trailing}
    >
      {withRiseOrder(items)}
    </SectionFrame>
  );
}

interface ApprovalCollapsibleSectionProps {
  label?: string;
  headingLevel?: ApprovalSectionHeadingLevel;
  summary?: string;
  warnings?: ReactNode;
  isOpen: boolean;
  children: ReactNode;
  onToggle(): void;
}

export function ApprovalCollapsibleSection({
  label,
  headingLevel = 2,
  summary,
  warnings,
  isOpen,
  children,
  onToggle,
}: ApprovalCollapsibleSectionProps) {
  const items = flatten(children);
  const shownWarnings = flatten(warnings);
  if (items.length === 0 && shownWarnings.length === 0) return null;
  return (
    <DisclosureSection
      label={readShownLabel(label) ?? noDisclosureLabel}
      headingLevel={headingLevel}
      summary={summary !== undefined && hasVisibleCharacter(summary) ? summary : undefined}
      isOpen={isOpen}
      warnings={shownWarnings}
      onToggle={onToggle}
    >
      {items}
    </DisclosureSection>
  );
}
