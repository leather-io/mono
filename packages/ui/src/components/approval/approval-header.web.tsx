import { useId, useLayoutEffect, useRef, useState } from 'react';

import { css } from 'leather-styles/css';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { InfoCircleIcon } from '../../icons/info-circle-icon.web';
import { Popover } from '../popover/index.web';
import { Pressable } from '../pressable/pressable.web';
import { leatherOrigin } from './approval-format.web';
import { ApprovalIdentityContextMark } from './approval-identity-context.web';
import {
  ApprovalAccountCaption,
  ApprovalNetworkChip,
  ApprovalOriginName,
  ApprovalRequesterAccountPair,
  ApprovalRequesterIcon,
  readRequesterOriginText,
} from './approval-identity.web';
import { approvalContentInsetStyle, approvalInset } from './approval-spacing.web';
import type {
  ApprovalNamedAccount,
  ApprovalNetwork,
  ApprovalRequester,
} from './approval-types.web';

const identityTextMinWidth = '96px';
const identityTextStyle = { flexBasis: identityTextMinWidth };
const headerStyle = { ...approvalContentInsetStyle, paddingBottom: approvalInset };
const detailsButton = css({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 'auto',
  minWidth: '28px',
  minHeight: '28px',
  my: '-space.01',
  px: 'space.01',
  borderRadius: 'xs',
  cursor: 'pointer',
  _hover: { bg: 'ink.component-background-hover' },
  _focusVisible: { outline: '2px solid', outlineColor: 'ink.text-primary' },
});
const detailsClose = css({
  width: 'auto',
  textStyle: 'label.03',
  minHeight: '44px',
  flexShrink: 0,
  alignSelf: 'flex-start',
  cursor: 'pointer',
  color: 'ink.text-primary',
});
const detailsPanel = css({
  maxWidth:
    'min(240px, calc(var(--radix-popover-content-available-width) - token(spacing.space.04) * 2))',
  maxHeight: 'calc(var(--radix-popover-content-available-height) - token(spacing.space.04) * 2)',
  color: 'ink.text-primary',
});
const detailsLines = css({
  minHeight: 0,
  overflowY: 'auto',
  '&::-webkit-scrollbar': { width: '8px' },
  '&::-webkit-scrollbar-thumb': { bg: 'ink.text-subdued', borderRadius: 'round' },
  outline: 'none',
  _focusVisible: {
    outline: '2px solid {colors.blue.action-primary-default}',
    outlineOffset: '-2px',
  },
});
const originName = css({ flex: '0 1 auto', minWidth: 0, maxWidth: '100%', textStyle: 'label.02' });
const leatherName = 'Leather';
const connectionDetailsLabel = 'Connection details';

function readSiteOrigin(requester: ApprovalRequester) {
  if (requester.source === 'internal') return leatherOrigin;
  return requester.frameOrigin ?? requester.origin;
}

function readConnectionLines(requester: ApprovalRequester, isConnecting: boolean) {
  const lines: string[] = [];
  if (requester.frameOrigin !== undefined) {
    lines.push(`Inside ${readRequesterOriginText(requester.origin)}`);
  }
  if (requester.transport === 'walletconnect') {
    lines.push('Through WalletConnect');
  } else if (!isConnecting && requester.connection === 'not-connected') {
    lines.push('Not connected to this site');
  }
  return lines;
}

function readDetailLines(requester: ApprovalRequester, isConnecting: boolean) {
  const lines = readConnectionLines(requester, isConnecting);
  if (!requester.context) return lines;
  return [requester.context.label, requester.context.description, ...lines];
}

interface DetailLinesProps {
  headingId: string;
  lines: string[];
}

function DetailLines({ headingId, lines }: DetailLinesProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useLayoutEffect(() => {
    const block = ref.current;
    if (!block) return undefined;
    setIsOverflowing(block.scrollHeight > block.clientHeight);
    const observer = new ResizeObserver(() =>
      setIsOverflowing(block.scrollHeight > block.clientHeight)
    );
    observer.observe(block);
    return () => observer.disconnect();
  }, []);

  return (
    <Stack
      ref={ref}
      gap="space.02"
      role="group"
      aria-labelledby={headingId}
      tabIndex={isOverflowing ? 0 : undefined}
      className={detailsLines}
    >
      {lines.map((line, index) => (
        <styled.p
          key={index}
          textStyle="caption.01"
          color="ink.text-secondary"
          overflowWrap="anywhere"
          unicodeBidi="isolate"
        >
          {line}
        </styled.p>
      ))}
    </Stack>
  );
}

interface HeaderDetailsProps {
  lines: string[];
}

function HeaderDetails({ lines }: HeaderDetailsProps) {
  const headingId = useId();
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Pressable
          type="button"
          className={detailsButton}
          aria-label={`${connectionDetailsLabel} · ${lines.join(' · ')}`}
        >
          <InfoCircleIcon variant="small" color="ink.text-subdued" />
        </Pressable>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          aria-label={connectionDetailsLabel}
          onEscapeKeyDown={event => event.stopPropagation()}
        >
          <Stack gap="space.02" className={detailsPanel}>
            <styled.p id={headingId} textStyle="label.03">
              {connectionDetailsLabel}
            </styled.p>
            <DetailLines headingId={headingId} lines={lines} />
            <Popover.Close asChild>
              <Pressable type="button" className={detailsClose}>
                Close
              </Pressable>
            </Popover.Close>
          </Stack>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface ApprovalHeaderBaseProps {
  requester: ApprovalRequester;
  network: ApprovalNetwork;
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
  const lines = readDetailLines(requester, isConnecting);
  const mark = requester.context?.status === 'neutral' ? undefined : requester.context;
  const isMarkOnly =
    mark !== undefined && readConnectionLines(requester, isConnecting).length === 0;
  const hasDetails = lines.length > 0 && !isMarkOnly;
  return (
    <styled.header style={headerStyle}>
      <Flex alignItems="center" flexWrap="wrap" gap="space.01" pt="space.04">
        <Box flexShrink={0} mr="space.01">
          {pairAccount ? (
            <ApprovalRequesterAccountPair origin={siteOrigin} account={pairAccount} />
          ) : (
            <ApprovalRequesterIcon origin={siteOrigin} />
          )}
        </Box>
        <Stack gap="0" flex="1" minWidth={0} style={identityTextStyle}>
          <Flex alignItems="center" flexWrap="wrap" gap="space.01" minWidth={0}>
            <Box className={originName}>
              {requester.source === 'internal' ? (
                leatherName
              ) : (
                <ApprovalOriginName origin={siteOrigin} />
              )}
            </Box>
            {(mark || hasDetails) && (
              <Flex alignItems="center" gap="space.01" flexShrink={0}>
                {mark && <ApprovalIdentityContextMark context={mark} />}
                {hasDetails && <HeaderDetails lines={lines} />}
              </Flex>
            )}
          </Flex>
          {pairAccount && (
            <Box textStyle="caption.01">
              <ApprovalAccountCaption account={pairAccount} />
            </Box>
          )}
        </Stack>
        <Flex minWidth={0} maxWidth="100%" ml="auto" pl="space.02">
          <ApprovalNetworkChip network={network} />
        </Flex>
      </Flex>
    </styled.header>
  );
}
