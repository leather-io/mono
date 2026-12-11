import type { ComponentProps, ReactNode } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';
import { link } from 'leather-styles/recipes';

import { ArrowRotateClockwiseIcon } from '../../icons/arrow-rotate-clockwise-icon.web';
import { CheckmarkCircleIcon } from '../../icons/checkmark-circle-icon.web';
import { CheckmarkIcon } from '../../icons/checkmark-icon.web';
import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { NumberedListIcon } from '../../icons/numbered-list-icon.web';
import { ShieldIcon } from '../../icons/shield-icon.web';
import { Callout } from '../callout/callout.web';
import { Pressable } from '../pressable/pressable.web';
import { ApprovalExplanation } from './approval-explanation.web';
import { StatementLane } from './approval-primitives.web';
import { approvalSpacingValue } from './approval-spacing.web';
import type { ApprovalGuaranteeKind, ApprovalPermissionKind } from './approval-types.web';

const guaranteeLabel: Record<ApprovalGuaranteeKind, string> = {
  strict: 'Strict',
  'account-only': 'Your account only',
  unrestricted: 'Unrestricted',
  final: 'Outputs final',
  open: 'Outputs can change',
  staking: 'Staking action',
};

interface ApprovalGuaranteeIconProps {
  kind: ApprovalGuaranteeKind;
}

function ApprovalGuaranteeIcon({ kind }: ApprovalGuaranteeIconProps) {
  if (kind === 'staking') {
    return <ArrowRotateClockwiseIcon variant="small" color="ink.text-subdued" />;
  }
  return <NumberedListIcon variant="small" color="ink.text-subdued" />;
}

interface ApprovalGuaranteeProps {
  kind: ApprovalGuaranteeKind;
  isStandalone?: boolean;
  children: ReactNode;
}

export function ApprovalGuarantee({ kind, children }: ApprovalGuaranteeProps) {
  const label = guaranteeLabel[kind];
  const isWeak = kind === 'unrestricted' || kind === 'open';
  if (isWeak) return <ApprovalCaution title={label}>{children}</ApprovalCaution>;
  return (
    <Flex gap="space.02" alignItems="flex-start" data-approval-zone="guarantee">
      <StatementLane>
        <ApprovalGuaranteeIcon kind={kind} />
      </StatementLane>
      <styled.p textStyle="caption.01" color="ink.text-subdued" textWrapStyle="pretty">
        <styled.span color="ink.text-primary">{label}.</styled.span> {children}
      </styled.p>
    </Flex>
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

interface ApprovalCheckRowProps {
  icon: ReactNode;
  title: string;
  caption?: ReactNode;
}

export function ApprovalCheckRow({ icon, title, caption }: ApprovalCheckRowProps) {
  return (
    <Flex gap="space.02" alignItems="flex-start" py="space.02">
      <StatementLane>{icon}</StatementLane>
      <CheckText title={title} caption={caption} />
    </Flex>
  );
}

interface ApprovalCheckProps {
  title: string;
  caption?: ReactNode;
}

export function ApprovalCheck({ title, caption }: ApprovalCheckProps) {
  return (
    <ApprovalCheckRow
      icon={<CheckmarkCircleIcon variant="small" color="green.action-primary-default" />}
      title={title}
      caption={caption}
    />
  );
}

interface ApprovalPermissionProps {
  children: string;
  kind?: ApprovalPermissionKind;
}

export function ApprovalPermission({ children, kind = 'can' }: ApprovalPermissionProps) {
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

interface ApprovalNoteProps {
  children: ReactNode;
  icon?: 'info' | 'shield';
}

export function ApprovalNote({ children, icon = 'info' }: ApprovalNoteProps) {
  return (
    <Flex
      gap="space.02"
      alignItems="flex-start"
      style={{ paddingInline: `var(--approval-note-inset, ${approvalSpacingValue('inset')})` }}
      py="space.02"
    >
      <Box pt="2px" flexShrink={0} lineHeight={0}>
        {icon === 'shield' ? (
          <ShieldIcon variant="small" color="ink.text-subdued" />
        ) : (
          <InfoCircleIcon variant="small" color="ink.text-subdued" />
        )}
      </Box>
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        {children}
      </styled.span>
    </Flex>
  );
}

type ApprovalCalloutProps = Omit<ComponentProps<typeof Callout>, 'icon'>;

export function ApprovalCallout({ variant = 'default', ...props }: ApprovalCalloutProps) {
  function variantIcon() {
    if (variant === 'default') return <InfoCircleIcon variant="small" />;
    if (variant === 'warning' || variant === 'error') return <ErrorTriangleIcon variant="small" />;
    return undefined;
  }

  return (
    <Callout
      {...props}
      variant={variant}
      icon={variantIcon()}
      data-approval-callout=""
      css={{
        '& > div': { paddingInline: 'var(--approval-screen-inset, token(spacing.space.05))' },
      }}
    />
  );
}

interface ApprovalInlineActionProps {
  label: string;
  isInline?: boolean;
  onSelect?(): void;
}

export function ApprovalInlineAction({ label, isInline, onSelect }: ApprovalInlineActionProps) {
  const action = (
    <Pressable
      type="button"
      className={link({ size: 'sm', variant: 'underlined' })}
      cursor="pointer"
      onClick={onSelect}
    >
      {label}
    </Pressable>
  );
  if (isInline) return action;
  return (
    <styled.span display="block" mt="space.03">
      {action}
    </styled.span>
  );
}

interface ApprovalCautionProps {
  title: string;
  children?: ReactNode;
  details?: ReactNode;
  source?: string;
  tone?: 'caution' | 'blocking';
}

export function ApprovalCaution({
  title,
  children,
  details,
  source,
  tone = 'caution',
}: ApprovalCautionProps) {
  const hasFootnote = tone !== 'blocking' && details;
  return (
    <ApprovalCallout
      data-approval-zone="caution"
      variant={tone === 'blocking' ? 'error' : 'warning'}
      title={title}
    >
      {children}
      {source && <styled.span> Reported by {source}.</styled.span>}
      {details &&
        (hasFootnote ? (
          <ApprovalExplanation label="Why this matters">{details}</ApprovalExplanation>
        ) : (
          <styled.span display="block" mt="space.01">
            {details}
          </styled.span>
        ))}
    </ApprovalCallout>
  );
}
