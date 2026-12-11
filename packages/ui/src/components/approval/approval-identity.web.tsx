import { Box, Flex, styled } from 'leather-styles/jsx';

import { GlobeIcon } from '../../icons/globe-icon.web';
import { LeatherLettermarkIcon } from '../../icons/leather-lettermark-icon.web';
import { LedgerIcon } from '../../icons/ledger-icon.web';
import { UserIcon } from '../../icons/user-icon.web';
import { VaultIcon } from '../../icons/vault-icon.web';
import { Avatar } from '../avatar/avatar.web';
import { Favicon } from '../favicon/favicon.web';
import { ApprovalAccountIcon } from './approval-account-icon.web';
import { type RequesterOrigin, parseRequesterOrigin } from './approval-format.web';
import type { ApprovalAccount } from './approval-types.web';

type AccountAvatarSize = 'md' | 'lg';

const accountAvatarBoxSizes: Record<AccountAvatarSize, number> = {
  md: 32,
  lg: 40,
};

const accountAvatarIconSizes: Record<AccountAvatarSize, number> = {
  md: 16,
  lg: 24,
};

const accountCornerRadii: Record<AccountAvatarSize, number> = {
  md: 13,
  lg: 16,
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

interface ApprovalAccountAvatarProps {
  account: ApprovalAccount;
  size?: AccountAvatarSize;
  hasTile?: boolean;
}

export function ApprovalAccountAvatar({
  account,
  size = 'md',
  hasTile,
}: ApprovalAccountAvatarProps) {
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
      {account.isVault ? (
        <VaultIcon
          variant="small"
          color="ink.text-primary"
          width={`${iconSize}px`}
          height={`${iconSize}px`}
        />
      ) : (
        <ApprovalAccountIcon icon={account.icon} size={iconSize} />
      )}
      {account.signer === 'ledger' && (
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

interface ApprovalRecipientAvatarProps {
  size?: 'sm' | 'md';
}

export function ApprovalRecipientAvatar({ size = 'md' }: ApprovalRecipientAvatarProps) {
  return (
    <Avatar
      size={size}
      icon={<UserIcon variant="small" />}
      bg="ink.background-primary"
      outlineColor="ink.border-default"
      flexShrink={0}
    />
  );
}

const unknownSiteLabel = 'Unknown site';

interface ApprovalOriginNameProps {
  origin: string;
}

export function ApprovalOriginName({ origin }: ApprovalOriginNameProps) {
  const site = parseRequesterOrigin(origin);
  return (
    <styled.span
      display="flex"
      width="100%"
      minWidth={0}
      textStyle="label.02"
      color="ink.text-primary"
    >
      <styled.span flexShrink={1} minWidth={0} maxWidth="100%" textAlign="left">
        {site.isKnown ? (
          <>
            <styled.span fontWeight={400} color="ink.text-subdued" overflowWrap="anywhere">
              {site.scheme}
              {site.subdomainLabels.map(label => `${label}.`).join('')}
            </styled.span>
            <styled.span overflowWrap="anywhere">{site.registrable}</styled.span>
          </>
        ) : (
          <styled.span fontWeight={400} color="ink.text-subdued">
            {unknownSiteLabel}
          </styled.span>
        )}
      </styled.span>
    </styled.span>
  );
}

const requesterIconSize = 32;
const faviconSourceSize = 32;
const requesterIconRadiusRatio = 0.22;
const requesterIconGlyphRatio = 0.6;

function toPx(value: number) {
  return `${Math.round(value)}px`;
}

interface ApprovalRequesterIconProps {
  origin: string;
}

interface RequesterGlyphProps {
  site: RequesterOrigin;
}

function RequesterGlyph({ site }: RequesterGlyphProps) {
  const glyphSize = toPx(requesterIconSize * requesterIconGlyphRatio);
  if (site.isKnown && site.isLeather) {
    return <LeatherLettermarkIcon width={glyphSize} height={glyphSize} />;
  }
  if (site.isKnown && site.isSecure) {
    return <Favicon key={site.origin} origin={site.origin} size={faviconSourceSize} />;
  }
  return <GlobeIcon color="ink.text-subdued" width={glyphSize} height={glyphSize} />;
}

export function ApprovalRequesterIcon({ origin }: ApprovalRequesterIconProps) {
  const site = parseRequesterOrigin(origin);
  const isSecure = site.isKnown && site.isSecure;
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
      style={{
        width: requesterIconSize,
        height: requesterIconSize,
        borderRadius: toPx(requesterIconSize * requesterIconRadiusRatio),
      }}
    >
      <RequesterGlyph site={site} />
    </Flex>
  );
}
