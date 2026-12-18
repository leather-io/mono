import type { ComponentProps } from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { AddressDisplayer } from '../address-displayer/address-displayer.web';
import { hasVisibleCharacter, isPrintableAscii, noAddressLabel } from './approval-format.shared';
import { ApprovalLabelRow, ApprovalLabeledRow } from './approval-primitives.web';
import { ApprovalExactAmount } from './approval-rows.web';
import { ApprovalStatusLabel } from './approval-status-label.web';

type ApprovalLegTone = ComponentProps<typeof ApprovalStatusLabel>['tone'];
type LegIconColor = ComponentProps<typeof ErrorTriangleIcon>['color'];
type ApprovalLegSide = 'input' | 'output';
type ApprovalLegOwner = 'yours' | 'change' | 'external';
type ApprovalLegScript = 'data' | 'unreadable';
type ApprovalLegFlag = 'unverified' | 'script-path' | 'inscription-or-rune';

interface LegTag {
  label: string;
  tone: ApprovalLegTone;
}

interface LegFlagText {
  label?: string;
  detail: string;
  tone: 'warning' | 'error';
}

const ownerTags: Record<ApprovalLegOwner, LegTag> = {
  yours: { label: 'Yours', tone: 'success' },
  change: { label: 'Change', tone: 'success' },
  external: { label: 'External', tone: 'neutral' },
};
const scriptTags: Record<ApprovalLegScript, LegTag> = {
  data: { label: 'Data', tone: 'info' },
  unreadable: { label: 'Unreadable', tone: 'error' },
};
const scriptTexts: Record<ApprovalLegScript, string> = {
  data: 'OP_RETURN',
  unreadable: 'Script with no address',
};
const sideLabels: Record<ApprovalLegSide, string> = { input: 'Input', output: 'Output' };
const flagTexts: Record<ApprovalLegFlag, LegFlagText> = {
  unverified: { detail: 'Amount and owner not confirmed by Leather', tone: 'error' },
  'script-path': {
    label: 'Script path',
    detail: 'Your key signs one of its spending paths',
    tone: 'warning',
  },
  'inscription-or-rune': { detail: 'May hold an inscription or rune', tone: 'warning' },
};
const unreadableTexts: Record<ApprovalLegSide, LegFlagText> = {
  input: {
    label: 'Unreadable script',
    detail: 'Leather can’t tell who owns this input.',
    tone: 'error',
  },
  output: {
    label: 'Unreadable script',
    detail: 'Not yours and not change. Counted in what you send.',
    tone: 'error',
  },
};
const unverifiedTag: LegTag = { label: 'Can’t verify', tone: 'error' };
const flagPrefix = 'Warning: ';
const flagIconColors: Record<LegFlagText['tone'], LegIconColor> = {
  warning: 'yellow.text-primary',
  error: 'red.text-primary',
};
const noAmountLabel = 'Not confirmed';

interface ApprovalLegAmount {
  value: string;
  symbol: string;
}

interface ApprovalLegBaseProps {
  index: number;
  amount?: ApprovalLegAmount;
  caption?: string;
  flags?: ApprovalLegFlag[];
}

interface ApprovalInputLegProps extends ApprovalLegBaseProps {
  side: 'input';
  owner: 'yours' | 'external';
  address: string;
  script?: undefined;
}

interface ApprovalOutputLegProps extends ApprovalLegBaseProps {
  side: 'output';
  owner: ApprovalLegOwner;
  address: string;
  script?: undefined;
}

interface ApprovalDataLegProps extends ApprovalLegBaseProps {
  side: 'output';
  script: 'data';
  owner?: undefined;
  address?: undefined;
}

interface ApprovalUnreadableLegProps extends ApprovalLegBaseProps {
  side: ApprovalLegSide;
  script: 'unreadable';
  owner?: undefined;
  address?: undefined;
}

type ApprovalLegRowProps =
  | ApprovalInputLegProps
  | ApprovalOutputLegProps
  | ApprovalDataLegProps
  | ApprovalUnreadableLegProps;

interface LegFlagLineProps {
  flag: LegFlagText;
}

function LegFlagLine({ flag }: LegFlagLineProps) {
  return (
    <ApprovalStatusLabel tone={flag.tone} alignItems="flex-start" textStyle="caption.01">
      <styled.span display="inline-flex" flexShrink={0} lineHeight={0} pt="2px" aria-hidden>
        <ErrorTriangleIcon variant="small" color={flagIconColors[flag.tone]} />
      </styled.span>
      <styled.span minWidth={0} overflowWrap="anywhere">
        <styled.span srOnly>{flagPrefix}</styled.span>
        {flag.label && <styled.span fontWeight={500}>{flag.label}. </styled.span>}
        {flag.detail}
      </styled.span>
    </ApprovalStatusLabel>
  );
}

type ApprovalLegTarget =
  | Pick<ApprovalInputLegProps, 'side' | 'owner' | 'address' | 'script'>
  | Pick<ApprovalOutputLegProps, 'side' | 'owner' | 'address' | 'script'>
  | Pick<ApprovalDataLegProps, 'side' | 'owner' | 'address' | 'script'>
  | Pick<ApprovalUnreadableLegProps, 'side' | 'owner' | 'address' | 'script'>;

function readLegTag(leg: ApprovalLegTarget, isUnverified: boolean) {
  if (isUnverified) return unverifiedTag;
  if (leg.script) return scriptTags[leg.script];
  return ownerTags[leg.owner];
}

function readLegFlags(flags: ApprovalLegFlag[], leg: ApprovalLegTarget) {
  const known = flags.flatMap(flag => (Object.hasOwn(flagTexts, flag) ? [flagTexts[flag]] : []));
  return leg.script === 'unreadable' ? [unreadableTexts[leg.side], ...known] : known;
}

export function ApprovalLegRow({
  index,
  amount,
  caption,
  flags = [],
  ...leg
}: ApprovalLegRowProps) {
  const isUnverified = flags.includes('unverified');
  const tag = readLegTag(leg, isUnverified);
  const shownFlags = readLegFlags(flags, leg);
  const hasIndex = Number.isSafeInteger(index) && index >= 0;
  return (
    <ApprovalLabeledRow py="space.02">
      <ApprovalLabelRow
        label={<ApprovalStatusLabel tone={tag.tone}>{tag.label}</ApprovalStatusLabel>}
        trailing={
          <styled.span textStyle="caption.01" color="ink.text-subdued">
            {sideLabels[leg.side]}
            {hasIndex && ` #${index}`}
          </styled.span>
        }
      />
      <Stack gap="space.01" minWidth={0}>
        <styled.span textStyle="label.02" overflowWrap="anywhere">
          {amount &&
          !isUnverified &&
          isPrintableAscii(amount.value) &&
          isPrintableAscii(amount.symbol) ? (
            <ApprovalExactAmount value={amount.value} symbol={amount.symbol} />
          ) : (
            noAmountLabel
          )}
        </styled.span>
        <Box minWidth={0} overflowWrap="anywhere" textStyle="label.02">
          {leg.script && <styled.span textStyle="code">{scriptTexts[leg.script]}</styled.span>}
          {leg.address !== undefined && isPrintableAscii(leg.address) && (
            <AddressDisplayer
              address={leg.address}
              whiteSpace="break-spaces"
              unicodeBidi="isolate"
            />
          )}
          {leg.address !== undefined && !isPrintableAscii(leg.address) && (
            <styled.span textStyle="label.02">{noAddressLabel}</styled.span>
          )}
        </Box>
        {caption !== undefined && hasVisibleCharacter(caption) && (
          <styled.span
            textStyle="caption.01"
            color="ink.text-subdued"
            overflowWrap="anywhere"
            unicodeBidi="isolate"
          >
            {caption}
          </styled.span>
        )}
        {shownFlags.length > 0 && (
          <Flex direction="column" gap="space.01" minWidth={0}>
            {shownFlags.map((flag, flagIndex) => (
              <LegFlagLine key={flagIndex} flag={flag} />
            ))}
          </Flex>
        )}
      </Stack>
    </ApprovalLabeledRow>
  );
}
