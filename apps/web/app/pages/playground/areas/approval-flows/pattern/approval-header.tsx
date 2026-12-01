import type { ReactNode } from 'react';

import { css } from 'leather-styles/css';
import { Flex, Stack, styled } from 'leather-styles/jsx';

import { useApprovalDirection } from './approval-direction';
import {
  AccountCaption,
  NetworkChip,
  OriginName,
  RequesterAccountPair,
  RequesterIcon,
  requesterContextNote,
} from './approval-identity';
import { useApprovalOptions } from './approval-options';
import { useRegisterApprovalIdentity, useRegisterApprovalSigner } from './approval-shell';
import type { ApprovalAccount, ApprovalNetwork, ApprovalRequester } from './approval-types';

const headerStyle = css({
  px: 'space.05',
  py: 'space.03',
  borderBottomWidth: 1,
  borderColor: 'ink.border-default',
  '[data-approval-containers=interactive] &': { borderBottomWidth: 0 },
});

interface HeaderNoteProps {
  note: string;
}

function HeaderNote({ note }: HeaderNoteProps) {
  return (
    <styled.span textStyle="caption.01" color="ink.text-subdued" truncate>
      {note}
    </styled.span>
  );
}

interface HeaderSiteProps {
  origin: string;
  isInternal?: boolean;
  note?: string;
}

function HeaderSite({ origin, isInternal, note }: HeaderSiteProps) {
  return (
    <>
      <RequesterIcon origin={origin} />
      <Stack gap="0" flex="1" minWidth={0}>
        {isInternal ? (
          <styled.span textStyle="label.02">Leather</styled.span>
        ) : (
          <OriginName origin={origin} />
        )}
        {note && <HeaderNote note={note} />}
      </Stack>
    </>
  );
}

interface HeaderSiteAndAccountProps {
  origin: string;
  isInternal?: boolean;
  account: ApprovalAccount;
  note?: string;
}

function HeaderSiteAndAccount({ origin, isInternal, account, note }: HeaderSiteAndAccountProps) {
  return (
    <>
      <RequesterAccountPair origin={origin} account={account} />
      <Stack gap="0" flex="1" minWidth={0}>
        {isInternal ? (
          <styled.span textStyle="label.02">Leather</styled.span>
        ) : (
          <OriginName origin={origin} />
        )}
        <AccountCaption account={account} />
        {note && <HeaderNote note={note} />}
      </Stack>
    </>
  );
}

interface ApprovalHeaderProps {
  requester: ApprovalRequester;
  account?: ApprovalAccount;
  connecting?: ApprovalAccount;
  network: ApprovalNetwork;
  trailing?: ReactNode;
}

export function ApprovalHeader({
  requester,
  account,
  connecting,
  network,
  trailing,
}: ApprovalHeaderProps) {
  const { accountPlacement } = useApprovalOptions();
  const siteOrigin = requester.frameOrigin ?? requester.origin;
  useRegisterApprovalSigner(account);
  useRegisterApprovalIdentity(siteOrigin, account ?? connecting);
  const Header = useApprovalDirection()?.Header;
  if (Header) {
    return (
      <Header
        requester={requester}
        network={network}
        account={account}
        connecting={connecting}
        trailing={trailing}
      />
    );
  }
  const headerAccount = accountPlacement === 'header' ? (account ?? connecting) : undefined;
  const note = requesterContextNote(requester);
  return (
    <styled.header className={headerStyle} data-approval-zone="requester">
      <Flex alignItems="center" gap="space.03">
        {headerAccount ? (
          <HeaderSiteAndAccount
            origin={siteOrigin}
            isInternal={requester.source === 'internal'}
            account={headerAccount}
            note={note}
          />
        ) : (
          <HeaderSite
            origin={siteOrigin}
            isInternal={requester.source === 'internal'}
            note={note}
          />
        )}
        {trailing ?? <NetworkChip network={network} />}
      </Flex>
    </styled.header>
  );
}
