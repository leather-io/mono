import { Fragment, type ReactNode, type Ref, useId } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { isDefined, truncateMiddle } from '@leather.io/utils';

import { GlobeIcon } from '../../icons/globe-icon.web';
import { LeatherLettermarkIcon } from '../../icons/leather-lettermark-icon.web';
import { LedgerIcon } from '../../icons/ledger-icon.web';
import { UserIcon } from '../../icons/user-icon.web';
import { VaultIcon } from '../../icons/vault-icon.web';
import { Avatar } from '../avatar/avatar.web';
import { Favicon } from '../favicon/favicon.web';
import { Pressable } from '../pressable/pressable.web';
import { ApprovalAccountIcon } from './approval-account-icon.web';
import { ApprovalBadge } from './approval-badge.web';
import {
  type RequesterOrigin,
  hasVisibleCharacter,
  isPrintableAscii,
  noAddressLabel,
  parseRequesterOrigin,
} from './approval-format.shared';
import { ApprovalOriginDisclosure } from './approval-origin-disclosure.web';
import {
  ApprovalActionCue,
  ApprovalLabelRow,
  ApprovalLabeledRow,
  approvalPressableRow,
} from './approval-primitives.web';
import type {
  ApprovalAccount,
  ApprovalNamedAccount,
  ApprovalShownNetwork,
} from './approval.types.shared';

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

interface OriginPrefixParts {
  scheme: string;
  subdomainLabels: string[];
}

function joinOriginPrefix({ scheme, subdomainLabels }: OriginPrefixParts) {
  return [scheme, ...subdomainLabels.map(label => `${label}.`)].join('');
}

interface ApprovalOriginNameProps {
  renderName?(name: ReactNode, address?: string): ReactNode;
  origin: string;
}

export function ApprovalOriginName({ origin, renderName }: ApprovalOriginNameProps) {
  const site = parseRequesterOrigin(origin);
  if (!site.isKnown) {
    const unknown = (
      <styled.span textStyle="label.02" fontWeight={400} color="ink.text-subdued">
        {unknownSiteLabel}
      </styled.span>
    );
    return renderName ? renderName(unknown) : unknown;
  }
  const name = (
    <>
      <styled.span fontWeight={400} color="ink.text-subdued" overflowWrap="anywhere">
        {joinOriginPrefix(site)}
      </styled.span>
      <styled.span overflowWrap="anywhere">{site.registrable}</styled.span>
    </>
  );
  if (!site.subdomainLabels.length) {
    const host = (
      <styled.span textStyle="label.02" color="ink.text-primary">
        {name}
      </styled.span>
    );
    return renderName ? renderName(host) : host;
  }
  return (
    <ApprovalOriginDisclosure
      renderName={renderName}
      key={site.origin}
      origin={site.origin}
      subdomain={site.subdomainLabels.map(label => `${label}.`).join('')}
      scheme={site.scheme}
      registrable={site.registrable}
    >
      {name}
    </ApprovalOriginDisclosure>
  );
}

export function readRequesterOriginText(origin: string) {
  const site = parseRequesterOrigin(origin);
  if (!site.isKnown) return unknownSiteLabel;
  return `${joinOriginPrefix(site)}${site.registrable}`;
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

const identityPairOffset = css({ ml: '-space.04', p: '2px', borderRadius: '15px' });

interface ApprovalRequesterAccountPairProps {
  origin: string;
  account: ApprovalAccount;
}

export function ApprovalRequesterAccountPair({
  origin,
  account,
}: ApprovalRequesterAccountPairProps) {
  return (
    <Flex alignItems="center" flexShrink={0}>
      <ApprovalRequesterIcon origin={origin} />
      <Box
        position="relative"
        flexShrink={0}
        lineHeight={0}
        bg="ink.background-primary"
        className={identityPairOffset}
      >
        <ApprovalAccountAvatar account={account} size="md" />
      </Box>
    </Flex>
  );
}

const unnamedAccountLabel = 'Unnamed account';
const ledgerSignerLabel = 'Ledger';

function toShownName(name: string) {
  return hasVisibleCharacter(name) ? name : unnamedAccountLabel;
}

const shortAddressEdgeLength = 4;
const shortAddressMinLength = shortAddressEdgeLength * 2 + 1;

function toShortAddress(address: string) {
  if (!isPrintableAscii(address)) return noAddressLabel;
  if (address.length <= shortAddressMinLength) return address;
  return truncateMiddle(address, shortAddressEdgeLength);
}

interface ApprovalAccountCaptionProps {
  account: ApprovalNamedAccount;
}

export function ApprovalAccountCaption({ account }: ApprovalAccountCaptionProps) {
  const name = toShownName(account.name);
  return (
    <styled.span textStyle="caption.01" color="ink.text-primary" overflowWrap="anywhere">
      <styled.span unicodeBidi="isolate">
        {account.vault ? toShownName(account.vault.name) : name}
      </styled.span>
      <styled.span color="ink.text-subdued">
        {account.vault ? ' · as ' : ' · '}
        {account.vault ? (
          <styled.span unicodeBidi="isolate">{name}</styled.span>
        ) : (
          <styled.span unicodeBidi="isolate" wordBreak="break-all">
            {toShortAddress(account.address)}
          </styled.span>
        )}
      </styled.span>
      {account.signer === 'ledger' && <styled.span srOnly> · {ledgerSignerLabel}</styled.span>}
    </styled.span>
  );
}

const networkLabel = 'Network';
const unknownNetworkLabel = 'Unknown network';
const mainnetId = 'mainnet';
const networkWords = new Map<string, string>([
  [mainnetId, 'Mainnet'],
  ['testnet', 'Testnet'],
  ['testnet4', 'Testnet4'],
  ['signet', 'Signet'],
  ['devnet', 'Devnet'],
]);

interface ApprovalNetworkChipProps {
  network: ApprovalShownNetwork;
}

export function ApprovalNetworkChip({ network }: ApprovalNetworkChipProps) {
  const word = networkWords.get(network.id) ?? unknownNetworkLabel;
  return (
    <>
      <styled.span srOnly>{networkLabel}</styled.span>
      <ApprovalBadge
        transparent={network.id === mainnetId}
        label={word}
        variant={network.id === mainnetId ? 'default' : 'warning'}
      />
    </>
  );
}

export function ApprovalNetworkName({ network }: ApprovalNetworkChipProps) {
  const word = networkWords.get(network.id) ?? unknownNetworkLabel;
  if (!hasVisibleCharacter(network.name) || network.name === word) return null;
  return (
    <styled.span
      textStyle="caption.01"
      color="ink.text-subdued"
      minWidth={0}
      overflowWrap="anywhere"
      unicodeBidi="isolate"
    >
      {network.name}
    </styled.span>
  );
}

interface ApprovalAccountSummaryProps {
  account: ApprovalNamedAccount;
  bitcoinAddress?: string;
  badge?: ReactNode;
  detailId: string;
  nameId?: string;
  addressIdPrefix?: string;
  addressSeparator?: string;
  hasDecorativeAvatar?: boolean;
}

const pickerBodyMinWidth = '96px';
const cardAddressSeparator = '·';

export function ApprovalAccountSummary({
  account,
  bitcoinAddress,
  badge,
  detailId,
  nameId,
  addressIdPrefix,
  addressSeparator = cardAddressSeparator,
  hasDecorativeAvatar,
}: ApprovalAccountSummaryProps) {
  const addresses = [account.address, bitcoinAddress].filter(isDefined).map(toShortAddress);
  return (
    <Flex alignItems="center" gap="space.03" flexWrap="wrap" minWidth={0}>
      <Box flexShrink={0} lineHeight={0} aria-hidden={hasDecorativeAvatar}>
        <ApprovalAccountAvatar account={account} size="lg" hasTile />
      </Box>
      <Stack id={detailId} gap="0" flex="1" minWidth={0} style={{ flexBasis: pickerBodyMinWidth }}>
        <Flex alignItems="center" gap="space.02" flexWrap="wrap">
          <styled.span
            id={nameId}
            textStyle="label.02"
            minWidth={0}
            overflowWrap="anywhere"
            unicodeBidi="isolate"
          >
            {toShownName(account.name)}
          </styled.span>
          {account.signer === 'ledger' && !hasDecorativeAvatar && (
            <styled.span srOnly>{ledgerSignerLabel}</styled.span>
          )}
          {badge}
        </Flex>
        <Flex
          alignItems="center"
          columnGap={addressSeparator === cardAddressSeparator ? 'space.01' : 'space.02'}
          flexWrap="wrap"
          textStyle="caption.01"
          color="ink.text-subdued"
        >
          {addresses.map((value, index) => (
            <Fragment key={index}>
              {index > 0 && <styled.span aria-hidden>{addressSeparator}</styled.span>}
              <styled.span
                id={addressIdPrefix && `${addressIdPrefix}-${index}`}
                overflowWrap="anywhere"
                unicodeBidi="isolate"
              >
                {value}
              </styled.span>
            </Fragment>
          ))}
        </Flex>
      </Stack>
    </Flex>
  );
}

interface ApprovalAccountCardProps {
  account: ApprovalNamedAccount;
  bitcoinAddress?: string;
  isConnected?: boolean;
}

interface ApprovalAccountPickerProps extends ApprovalAccountCardProps {
  isOpen: boolean;
  triggerRef?: Ref<HTMLButtonElement>;
  onChange(): void;
}

const approvalPickerCard = css({
  bg: 'ink.background-secondary',
  borderWidth: 1,
  borderColor: 'ink.border-default',
  borderRadius: 'md',
});

interface AccountRowProps extends ApprovalAccountCardProps {
  detailId: string;
  trailing?: ReactNode;
}

function AccountRow({ account, bitcoinAddress, isConnected, detailId, trailing }: AccountRowProps) {
  return (
    <ApprovalLabeledRow px="space.04" py="space.03">
      <ApprovalLabelRow label="Account" trailing={trailing} />
      <ApprovalAccountSummary
        account={account}
        bitcoinAddress={bitcoinAddress}
        badge={isConnected && <ApprovalBadge label="Connected" variant="success" />}
        detailId={detailId}
      />
    </ApprovalLabeledRow>
  );
}

export function ApprovalAccountCard(props: ApprovalAccountCardProps) {
  const detailId = useId();
  return (
    <Box className={approvalPickerCard}>
      <AccountRow {...props} detailId={detailId} />
    </Box>
  );
}

export function ApprovalAccountPicker({
  account,
  bitcoinAddress,
  isConnected,
  isOpen,
  triggerRef,
  onChange,
}: ApprovalAccountPickerProps) {
  const detailId = useId();
  return (
    <Pressable
      type="button"
      ref={triggerRef}
      className={approvalPressableRow}
      aria-label={`Change account, currently ${toShownName(account.name)}`}
      aria-describedby={detailId}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      onClick={onChange}
    >
      <AccountRow
        account={account}
        bitcoinAddress={bitcoinAddress}
        isConnected={isConnected}
        detailId={detailId}
        trailing={<ApprovalActionCue label="Change" />}
      />
    </Pressable>
  );
}
