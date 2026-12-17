import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { Pressable } from '../pressable/pressable.web';
import { leatherOrigin } from './approval-format.shared';
import { ApprovalIdentityContextMark } from './approval-identity-context.web';
import {
  ApprovalAccountCaption,
  ApprovalNetworkChip,
  ApprovalNetworkName,
  ApprovalOriginName,
  ApprovalRequesterAccountPair,
  ApprovalRequesterIcon,
  readRequesterOriginText,
} from './approval-identity.web';
import { ApprovalInfoBadge } from './approval-info-badge.web';
import { approvalContentInsetStyle, approvalInset } from './approval-spacing.web';
import { ApprovalTooltip } from './approval-tooltip.web';
import type {
  ApprovalNamedAccount,
  ApprovalShownNetwork,
  ApprovalShownRequester,
} from './approval.types.shared';

const identityTextMinWidth = '152px';
const identityTextStyle = { flexBasis: identityTextMinWidth };
const headerStyle = { ...approvalContentInsetStyle, paddingBottom: approvalInset };
const detailsButton = css({
  display: 'inline-flex',
  alignItems: 'flex-start',
  gap: 'space.01',
  minWidth: 0,
  maxWidth: '100%',
  textStyle: 'label.02',
  textAlign: 'left',
  cursor: 'pointer',
  '&[data-reported] span': { color: 'red.action-primary-default' },
  _focusVisible: { outline: '2px solid', outlineColor: 'ink.text-primary' },
});
const originName = css({ flex: '0 1 auto', minWidth: 0, maxWidth: '100%', textStyle: 'label.02' });
const leatherName = 'Leather';

function readSiteOrigin(requester: ApprovalShownRequester) {
  if (requester.source === 'internal') return leatherOrigin;
  return requester.frameOrigin ?? requester.origin;
}

function readDetails(requester: ApprovalShownRequester, isConnecting: boolean) {
  const sentences: string[] = [];
  if (requester.context) {
    const message = requester.context.description.trim() || requester.context.label.trim();
    if (message) sentences.push(message);
  }
  if (requester.frameOrigin !== undefined) {
    sentences.push(
      `This request came from a frame inside ${readRequesterOriginText(requester.origin)}.`
    );
  }
  if (requester.transport === 'walletconnect') {
    sentences.push('This request came through WalletConnect.');
  } else if (!isConnecting && requester.connection === 'not-connected') {
    sentences.push('You’re not connected to this site.');
  }
  return sentences;
}

function detailText(sentences: string[]) {
  return sentences.map((sentence, index) => (
    <styled.span key={index} unicodeBidi="isolate">
      {index > 0 && ' '}
      {sentence}
    </styled.span>
  ));
}

interface ApprovalHeaderBaseProps {
  requester: ApprovalShownRequester;
  network: ApprovalShownNetwork;
}

interface ApprovalHeaderSigningProps extends ApprovalHeaderBaseProps {
  account?: ApprovalNamedAccount;
  connecting?: undefined;
}

interface ApprovalHeaderConnectingProps extends ApprovalHeaderBaseProps {
  account?: undefined;
  connecting: ApprovalNamedAccount;
}

type ApprovalHeaderProps = ApprovalHeaderSigningProps | ApprovalHeaderConnectingProps;

export function ApprovalHeader({ requester, network, account, connecting }: ApprovalHeaderProps) {
  const siteOrigin = readSiteOrigin(requester);
  const pairAccount = account ?? connecting;
  const isConnecting = connecting !== undefined;
  const lines = readDetails(requester, isConnecting);
  const isNewSite =
    requester.source !== 'internal' &&
    requester.context?.status === 'caution' &&
    requester.context.kind === 'new-site';
  const isMainnet = network.id === 'mainnet';
  const siteName =
    requester.source === 'internal' ? leatherName : readRequesterOriginText(siteOrigin);

  function withDetails(name: ReactNode, address?: string) {
    const sentences = address ? [...lines, address] : lines;
    return (
      <ApprovalTooltip
        side="bottom"
        description={sentences.join(' ')}
        content={detailText(sentences)}
        pinnable={Boolean(address)}
      >
        <Pressable
          type="button"
          className={detailsButton}
          data-reported={requester.context?.status === 'blocked' || undefined}
          aria-label={`${siteName}, ${requester.context?.label ?? 'Connection details'}`}
        >
          <styled.span minWidth={0}>{name}</styled.span>
          <ApprovalIdentityContextMark context={requester.context} />
        </Pressable>
      </ApprovalTooltip>
    );
  }

  const renderName = lines.length && !isNewSite ? withDetails : undefined;
  const internalName =
    requester.source === 'internal' && renderName ? renderName(leatherName) : leatherName;
  const newSiteBadge = isNewSite && (
    <ApprovalInfoBadge
      label="New"
      variant="warning"
      detail={detailText(lines)}
      description={lines.join(' ')}
    />
  );
  return (
    <styled.header style={headerStyle} containerType="inline-size">
      <Flex alignItems="center" flexWrap="wrap" gap="space.01" pt="space.04">
        <Box
          flexShrink={0}
          alignSelf="flex-start"
          css={pairAccount ? { '@container (max-width: 250px)': { zoom: 0.75 } } : undefined}
        >
          {pairAccount ? (
            <ApprovalRequesterAccountPair origin={siteOrigin} account={pairAccount} />
          ) : (
            <ApprovalRequesterIcon origin={siteOrigin} />
          )}
        </Box>
        <Stack gap="0" flex="1" minWidth={0} style={identityTextStyle} containerType="inline-size">
          <Flex
            alignItems="flex-start"
            gap="space.01"
            minWidth={0}
            css={isMainnet ? undefined : { '@container (max-width: 239px)': { flexWrap: 'wrap' } }}
          >
            <Box className={originName}>
              {requester.source === 'internal' ? (
                internalName
              ) : (
                <ApprovalOriginName origin={siteOrigin} renderName={renderName} />
              )}
            </Box>
            {isMainnet && newSiteBadge}
            <Flex
              alignItems="center"
              gap="space.01"
              flexShrink={0}
              ml={isMainnet ? 'auto' : undefined}
              minHeight="20px"
              flexWrap="wrap"
              maxWidth="100%"
            >
              {!isMainnet && newSiteBadge}
              <ApprovalNetworkChip network={network} />
            </Flex>
          </Flex>
          <ApprovalNetworkName network={network} />
          {pairAccount && (
            <Box textStyle="caption.01">
              <ApprovalAccountCaption account={pairAccount} />
            </Box>
          )}
        </Stack>
      </Flex>
    </styled.header>
  );
}
