import { type ReactNode, type Ref, useEffect, useRef, useState } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import {
  Avatar,
  Badge,
  Favicon,
  GlobeIcon,
  LeatherLettermarkIcon,
  LedgerIcon,
  UserIcon,
  VaultIcon,
} from '@leather.io/ui';

import { ApprovalAccountIcon } from './approval-account-icon';
import { type DirectionAccountPickerProps, useApprovalDirection } from './approval-direction';
import { displayOrigin, splitOrigin, truncateMiddle } from './approval-format';
import { approvalIconTile, approvalInteractiveRow } from './approval-surface';
import type { ApprovalAccount, ApprovalNetwork, ApprovalRequester } from './approval-types';

type AccountAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const accountAvatarBoxSizes: Record<AccountAvatarSize, number> = {
  xs: 16,
  sm: 24,
  md: 32,
  lg: 40,
  xl: 48,
};

const accountAvatarIconSizes: Record<AccountAvatarSize, number> = {
  xs: 8,
  sm: 14,
  md: 16,
  lg: 24,
  xl: 24,
};

const accountCornerRadii: Record<AccountAvatarSize, number> = {
  xs: 6,
  sm: 8,
  md: 13,
  lg: 16,
  xl: 18,
};

function accountSquirclePath(size: AccountAvatarSize) {
  const width = accountAvatarBoxSizes[size] - 1;
  const half = width / 2;
  const radius = accountCornerRadii[size];
  const diagonal = (radius * Math.tan(Math.PI / 8)) / Math.SQRT2;
  const straight = half - 2 * diagonal;
  const control = straight - Math.min((2 * radius - 2 * diagonal) / 3, (straight * 5) / 6);
  const near = half - control;
  const far = half + control;
  const inner = width - diagonal;

  return [
    `M ${half} 0 C ${far} 0 ${inner - diagonal} 0 ${inner} ${diagonal}`,
    `S ${width} ${near} ${width} ${half}`,
    `C ${width} ${far} ${width} ${inner - diagonal} ${inner} ${inner}`,
    `S ${far} ${width} ${half} ${width}`,
    `C ${near} ${width} ${2 * diagonal} ${width} ${diagonal} ${inner}`,
    `S 0 ${far} 0 ${half}`,
    `C 0 ${near} 0 ${2 * diagonal} ${diagonal} ${diagonal} S ${near} 0 ${half} 0 Z`,
  ].join(' ');
}

interface AccountAvatarProps {
  account: ApprovalAccount;
  size?: AccountAvatarSize;
  hasTile?: boolean;
}

export function AccountAvatar({ account, size = 'sm', hasTile }: AccountAvatarProps) {
  const boxSize = accountAvatarBoxSizes[size];
  const iconSize = accountAvatarIconSizes[size];
  return (
    <Flex
      position="relative"
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
      isolation="isolate"
      lineHeight={0}
      style={{ width: boxSize, height: boxSize }}
    >
      <styled.svg
        aria-hidden="true"
        position="absolute"
        inset="0"
        zIndex={-1}
        width="100%"
        height="100%"
        fill={hasTile ? 'ink.background-primary' : 'none'}
        stroke="ink.border-default"
      >
        <path transform="translate(0.5 0.5)" d={accountSquirclePath(size)} />
      </styled.svg>
      {account.vault ? (
        <VaultIcon
          variant="small"
          color="ink.text-primary"
          width={`${iconSize}px`}
          height={`${iconSize}px`}
        />
      ) : (
        <ApprovalAccountIcon icon={account.icon} size={iconSize} />
      )}
      {account.signer === 'ledger' && size !== 'xs' && (
        <Box
          position="absolute"
          bottom="-3px"
          right="-3px"
          bg="ink.action-primary-default"
          borderRadius="xs"
          p="1px"
          lineHeight={0}
        >
          <LedgerIcon variant="small" color="ink.background-primary" width="10px" height="10px" />
        </Box>
      )}
    </Flex>
  );
}

interface RecipientAvatarProps {
  size?: 'sm' | 'md';
}

export function RecipientAvatar({ size = 'md' }: RecipientAvatarProps) {
  return (
    <Avatar
      size={size}
      icon={<UserIcon variant="small" />}
      className={approvalIconTile}
      flexShrink={0}
    />
  );
}

interface NetworkChipProps {
  network: ApprovalNetwork;
}

export function NetworkChip({ network }: NetworkChipProps) {
  const isMainnet = network.id === 'mainnet';
  if (isMainnet) {
    return (
      <styled.span textStyle="caption.01" color="ink.text-subdued" flexShrink={0}>
        {network.name}
      </styled.span>
    );
  }
  return <Badge label={network.name} variant="warning" flexShrink={0} />;
}

function connectionNote(requester: ApprovalRequester) {
  return requester.connection === 'not-connected' ? 'Not connected to this site' : undefined;
}

interface RequesterContextNoteOptions {
  includeConnection?: boolean;
}

export function requesterContextNote(
  requester: ApprovalRequester,
  { includeConnection = true }: RequesterContextNoteOptions = {}
) {
  const connection = includeConnection ? connectionNote(requester) : undefined;
  const notes = [
    requester.frameOrigin ? `Inside ${displayOrigin(requester.origin)}` : undefined,
    requester.transport === 'walletconnect' ? 'Through WalletConnect' : connection,
  ].filter(note => note !== undefined);
  return notes.length > 0 ? notes.join(' · ') : undefined;
}

const originEllipsis = '…';

type OriginAlign = 'start' | 'center';

function measuredWidth(element: Element | null) {
  return element ? element.getBoundingClientRect().width : 0;
}

function sumWidths(widths: number[]) {
  return widths.reduce((total, width) => total + width, 0);
}

function keptLabelCount(labelWidths: number[], fixed: number, ellipsis: number, available: number) {
  if (fixed + sumWidths(labelWidths) <= available) return labelWidths.length;
  for (let kept = labelWidths.length - 1; kept > 0; kept -= 1) {
    if (fixed + ellipsis + sumWidths(labelWidths.slice(-kept)) <= available) return kept;
  }
  return 0;
}

interface OriginNameProps {
  origin: string;
  align?: OriginAlign;
}

export function OriginName({ origin, align = 'start' }: OriginNameProps) {
  const { scheme, subdomainLabels, registrable } = splitOrigin(origin);
  const containerRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const [keptCount, setKeptCount] = useState(subdomainLabels.length);
  const labelCount = subdomainLabels.length;

  useEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure || labelCount === 0) return undefined;
    function fit() {
      if (!container || !measure) return;
      const labelWidths = Array.from(measure.querySelectorAll('[data-origin-label]')).map(
        measuredWidth
      );
      const fixed = measuredWidth(measure.querySelector('[data-origin-fixed]'));
      const ellipsis = measuredWidth(measure.querySelector('[data-origin-ellipsis]'));
      setKeptCount(keptLabelCount(labelWidths, fixed, ellipsis, measuredWidth(container)));
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    return () => observer.disconnect();
  }, [origin, labelCount]);

  const keptLabels = subdomainLabels.slice(labelCount - keptCount);
  const isCut = keptCount < labelCount;
  return (
    <styled.span
      ref={containerRef}
      position="relative"
      display="flex"
      width="100%"
      minWidth={0}
      overflow="hidden"
      justifyContent={align === 'center' ? 'center' : 'flex-start'}
      textStyle="label.02"
      color="ink.text-primary"
      title={displayOrigin(origin)}
      data-approval-origin={registrable}
    >
      <styled.span
        flexShrink={1}
        minWidth={0}
        maxWidth="100%"
        textAlign={align === 'center' ? 'center' : 'left'}
      >
        <styled.span fontWeight={400} color="ink.text-subdued" whiteSpace="nowrap">
          {scheme}
          {isCut && originEllipsis}
          {keptLabels.map(label => `${label}.`).join('')}
        </styled.span>
        <styled.span overflowWrap="anywhere">{registrable}</styled.span>
      </styled.span>
      {labelCount > 0 && (
        <styled.span
          ref={measureRef}
          aria-hidden="true"
          position="absolute"
          top="0"
          left="0"
          visibility="hidden"
          whiteSpace="nowrap"
          pointerEvents="none"
        >
          <styled.span data-origin-fixed="">
            <styled.span fontWeight={400}>{scheme}</styled.span>
            {registrable}
          </styled.span>
          <styled.span data-origin-ellipsis="" fontWeight={400}>
            {originEllipsis}
          </styled.span>
          {subdomainLabels.map((label, index) => (
            <styled.span key={`${label}-${index}`} data-origin-label="" fontWeight={400}>
              {`${label}.`}
            </styled.span>
          ))}
        </styled.span>
      )}
    </styled.span>
  );
}

type RequesterIconSize = 28 | 32 | 48 | 56;

const securePrefix = 'https://';
const requesterIconRadiusRatio = 0.22;
const requesterIconGlyphRatio = 0.6;
const largeFaviconThreshold = 32;

function faviconSourceSize(size: RequesterIconSize) {
  return size > largeFaviconThreshold ? 64 : 32;
}

function toPx(value: number) {
  return `${Math.round(value)}px`;
}

interface RequesterIconProps {
  origin: string;
  size?: RequesterIconSize;
}

const leatherOrigins = ['https://leather.io', 'https://app.leather.io'];

interface RequesterGlyphProps {
  origin: string;
  size: RequesterIconSize;
  isSecure: boolean;
}

function RequesterGlyph({ origin, size, isSecure }: RequesterGlyphProps) {
  const glyphSize = toPx(size * requesterIconGlyphRatio);
  if (leatherOrigins.includes(origin)) {
    return <LeatherLettermarkIcon width={glyphSize} height={glyphSize} />;
  }
  if (isSecure) return <Favicon origin={origin} size={faviconSourceSize(size)} />;
  return <GlobeIcon color="ink.text-subdued" width={glyphSize} height={glyphSize} />;
}

export function RequesterIcon({ origin, size = 28 }: RequesterIconProps) {
  const isSecure = origin.startsWith(securePrefix);
  return (
    <Flex
      position="relative"
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
      overflow="hidden"
      bg={isSecure ? 'ink.background-primary' : 'ink.component-background-default'}
      outlineWidth={1}
      outlineStyle="solid"
      outlineColor="ink.border-transparent"
      outlineOffset={-1}
      lineHeight={0}
      css={{ '& img': { display: 'block', width: '100%', height: '100%', objectFit: 'cover' } }}
      style={{ width: size, height: size, borderRadius: toPx(size * requesterIconRadiusRatio) }}
      data-approval-site-icon=""
    >
      <RequesterGlyph origin={origin} size={size} isSecure={isSecure} />
    </Flex>
  );
}

type IdentityPairSize = 'md' | 'xl';

const identityPairTileSizes: Record<IdentityPairSize, RequesterIconSize> = {
  md: 32,
  xl: 48,
};

const identityPairOffsetStyles: Record<IdentityPairSize, string> = {
  md: css({ ml: '-10px', p: '2px', borderRadius: '15px' }),
  xl: css({ ml: '-13px', p: '3px', borderRadius: '21px' }),
};

interface RequesterAccountPairSlotProps {
  size: IdentityPairSize;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export function RequesterAccountPairSlot({ size, ref, children }: RequesterAccountPairSlotProps) {
  return (
    <Box
      ref={ref}
      position="relative"
      flexShrink={0}
      lineHeight={0}
      bg="ink.background-primary"
      className={identityPairOffsetStyles[size]}
    >
      {children}
    </Box>
  );
}

export function identityPairTileSize(size: IdentityPairSize) {
  return identityPairTileSizes[size];
}

interface RequesterAccountPairProps {
  origin: string;
  account: ApprovalAccount;
  size?: IdentityPairSize;
}

export function RequesterAccountPair({ origin, account, size = 'md' }: RequesterAccountPairProps) {
  return (
    <Flex alignItems="center" flexShrink={0} data-approval-pair="">
      <RequesterIcon origin={origin} size={identityPairTileSizes[size]} />
      <RequesterAccountPairSlot size={size}>
        <AccountAvatar account={account} size={size} />
      </RequesterAccountPairSlot>
    </Flex>
  );
}

interface AccountCaptionProps {
  account: ApprovalAccount;
}

export function AccountCaption({ account }: AccountCaptionProps) {
  return (
    <styled.span
      textStyle="caption.01"
      color="ink.text-primary"
      truncate
      data-approval-zone="account"
    >
      {account.vault ? account.vault.name : account.name}
      <styled.span color="ink.text-subdued">
        {account.vault ? ` · as ${account.name}` : ` · ${truncateMiddle(account.address, 4)}`}
      </styled.span>
    </styled.span>
  );
}

interface AccountLineProps {
  account: ApprovalAccount;
  compact?: boolean;
}

export function AccountLine({ account, compact }: AccountLineProps) {
  if (account.vault) {
    return (
      <styled.span textStyle="label.03" truncate>
        {account.vault.name}{' '}
        <styled.span textStyle="caption.01" color="ink.text-subdued">
          {compact ? `· as ${account.name}` : `· signing as ${account.name}`}
        </styled.span>
      </styled.span>
    );
  }
  return (
    <styled.span textStyle="label.03" truncate>
      {account.name}{' '}
      <styled.span textStyle="caption.01" color="ink.text-subdued">
        · {truncateMiddle(account.address, 4)}
      </styled.span>
    </styled.span>
  );
}

function BaselineAccountPicker({ account, caption, isConnected }: DirectionAccountPickerProps) {
  return (
    <Flex
      alignItems="center"
      gap="space.03"
      py="space.03"
      px="space.03"
      mx="-space.03"
      borderRadius="md"
      cursor="pointer"
      _hover={{ bg: 'ink.component-background-hover' }}
      className={approvalInteractiveRow}
      data-approval-zone="account-picker"
    >
      <AccountAvatar account={account} size="lg" />
      <Stack gap="0" flex="1" minWidth={0}>
        <Flex alignItems="center" gap="space.02">
          <styled.span textStyle="label.02">{account.name}</styled.span>
          {isConnected && <Badge label="Connected" variant="success" />}
        </Flex>
        <styled.span textStyle="caption.01" color="ink.text-subdued" truncate>
          {caption}
        </styled.span>
      </Stack>
      <styled.span textStyle="label.03" color="ink.text-subdued">
        Change
      </styled.span>
    </Flex>
  );
}

interface ApprovalAccountPickerProps {
  account: ApprovalAccount;
  bitcoinAddress?: string;
  caption?: string;
  isConnected?: boolean;
}

function pickerCaption(account: ApprovalAccount, bitcoinAddress?: string) {
  const stacks = truncateMiddle(account.address, 4);
  return bitcoinAddress ? `${stacks} · ${truncateMiddle(bitcoinAddress, 4)}` : stacks;
}

export function ApprovalAccountPicker({
  account,
  bitcoinAddress,
  caption,
  isConnected,
}: ApprovalAccountPickerProps) {
  const Picker = useApprovalDirection()?.AccountPicker ?? BaselineAccountPicker;
  return (
    <Picker
      account={account}
      caption={caption ?? pickerCaption(account, bitcoinAddress)}
      isConnected={isConnected}
    />
  );
}
