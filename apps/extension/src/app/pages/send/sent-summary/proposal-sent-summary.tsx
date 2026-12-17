import { useLayoutEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';

import { Box, HStack, Stack, styled } from 'leather-styles/jsx';
import { z } from 'zod';

import { multisigTransactionStatuses } from '@leather.io/models';
import { Button, CopyIcon, ExternalLinkIcon, Pressable } from '@leather.io/ui';

import { RouteUrls } from '@shared/route-urls';

import { useClipboard } from '@app/common/hooks/use-copy-to-clipboard';
import { useRouteState } from '@app/common/hooks/use-route-state';
import { openInNewTab } from '@app/common/utils/open-in-new-tab';
import { FormAddressDisplayer } from '@app/components/address-displayer/form-address-displayer';
import {
  InfoCardAssetValue,
  InfoCardRow,
  InfoCardSeparator,
} from '@app/components/info-card/info-card';
import { Card, Content, Page } from '@app/components/layout';
import { PageHeader } from '@app/features/container/headers/page.header';
import { getLeatherMultisigUrl } from '@app/features/multisig/leather-multisig-url';
import { useToast } from '@app/features/toasts/use-toast';

import { TxDone } from '../send-crypto-asset-form/components/tx-done';

const proposalSentSummaryStateSchema = z.object({
  symbol: z.string(),
  txValue: z.string(),
  txFiatValue: z.string().optional(),
  txFiatValueSymbol: z.string().optional(),
  recipient: z.string(),
  feeRowValue: z.string().optional(),
  memoDisplayText: z.string().optional(),
  proposalId: z.string().optional(),
  status: z.enum(multisigTransactionStatuses).optional(),
  network: z.string().optional(),
  vaultAccountId: z.string().optional(),
  createdAt: z.string().optional(),
});

export type ProposalSentSummaryState = z.infer<typeof proposalSentSummaryStateSchema>;

function getProposalStatusLabel(status: ProposalSentSummaryState['status']) {
  return status === 'queued' ? 'Queued' : 'Awaiting co-signers';
}

function getWidth(element: Element) {
  return element.getBoundingClientRect().width;
}

function getHorizontalPadding(element: Element) {
  const { paddingLeft, paddingRight } = getComputedStyle(element);
  return parseFloat(paddingLeft) + parseFloat(paddingRight);
}

interface ProposalIdValueProps {
  proposalId: string;
  onCopy(): void;
}

function ProposalIdValue({ proposalId, onCopy }: ProposalIdValueProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pressableRef = useRef<HTMLButtonElement>(null);
  const firstHalfRef = useRef<HTMLSpanElement>(null);
  const secondHalfRef = useRef<HTMLSpanElement>(null);
  const [isSplit, setIsSplit] = useState(false);
  const splitIndex = Math.ceil(proposalId.length / 2);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const pressable = pressableRef.current;
    const firstHalf = firstHalfRef.current;
    const secondHalf = secondHalfRef.current;
    if (!container || !pressable || !firstHalf || !secondHalf) return;

    function updateIsSplit() {
      if (!container || !pressable || !firstHalf || !secondHalf) return;
      const oneLineWidth =
        getWidth(firstHalf) + getWidth(secondHalf) + getHorizontalPadding(pressable);
      setIsSplit(oneLineWidth > getWidth(container));
    }

    const observer = new ResizeObserver(updateIsSplit);
    [container, firstHalf, secondHalf].forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [proposalId]);

  return (
    <Box ref={containerRef} display="flex" flex="1" justifyContent="flex-end" minWidth="0">
      <Box flex="none">
        <Pressable
          ref={pressableRef}
          aria-label="Copy proposal ID"
          onClick={onCopy}
          flexDirection={isSplit ? 'column' : 'row'}
          alignItems="flex-end"
          px="space.02"
          textStyle="label.02"
          whiteSpace="nowrap"
          _before={{ display: 'none' }}
          _hover={{ bg: 'ink.component-background-hover' }}
          _active={{ bg: 'ink.component-background-pressed' }}
          _focusVisible={{ boxShadow: '0 0 0 2px {colors.lightModeBlue.500}' }}
        >
          <span ref={firstHalfRef}>{proposalId.slice(0, splitIndex)}</span>
          <styled.span ref={secondHalfRef} display="inline-flex" alignItems="center" gap="space.01">
            {proposalId.slice(splitIndex)}
            <CopyIcon variant="small" color="ink.text-subdued" width="1em" height="1em" />
          </styled.span>
        </Pressable>
      </Box>
    </Box>
  );
}

export function ProposalSentSummary() {
  const state = useRouteState(proposalSentSummaryStateSchema.nullish());
  const toast = useToast();
  const multisigUrl = getLeatherMultisigUrl();
  const { onCopy: onCopyLink } = useClipboard(multisigUrl);
  const { onCopy: onCopyProposalId } = useClipboard(state?.proposalId);

  if (!state) return <Navigate to={RouteUrls.Home} replace />;

  const {
    symbol,
    txValue,
    txFiatValue,
    txFiatValueSymbol,
    recipient,
    feeRowValue,
    memoDisplayText,
    proposalId,
    status,
  } = state;

  function onClickCopyLink() {
    onCopyLink();
    toast.success('Link copied!');
  }

  function onClickProposalId() {
    onCopyProposalId();
    toast.success('ID copied!');
  }

  return (
    <>
      <PageHeader title={`Proposed ${symbol} send`} isSummaryPage />
      <Content>
        <Page>
          <Card
            contentStyle={{
              p: 'space.00',
            }}
            footer={
              <HStack gap="space.04" width="100%">
                <Button variant="outline" onClick={onClickCopyLink}>
                  Copy link
                </Button>
                <Button
                  flex="1"
                  minWidth="0"
                  iconEnd={ExternalLinkIcon}
                  onClick={() => openInNewTab(multisigUrl)}
                >
                  View in Multisig
                </Button>
              </HStack>
            }
          >
            <TxDone />
            <InfoCardAssetValue
              fiatSymbol={txFiatValueSymbol}
              fiatValue={txFiatValue}
              px="space.05"
              symbol={symbol}
              value={txValue}
            />

            <Stack pb="space.06" px="space.06" width="100%">
              <InfoCardRow title="To" value={<FormAddressDisplayer address={recipient} />} />
              <InfoCardSeparator />
              <InfoCardRow title="Sending" value={[txValue, symbol].filter(Boolean).join(' ')} />
              {feeRowValue && <InfoCardRow title="Fee" value={feeRowValue} />}
              {memoDisplayText && <InfoCardRow title="Memo" value={memoDisplayText} />}
              {proposalId && (
                <InfoCardRow
                  title="Proposal ID"
                  value={<ProposalIdValue proposalId={proposalId} onCopy={onClickProposalId} />}
                />
              )}
              <InfoCardRow title="Status" value={getProposalStatusLabel(status)} />
            </Stack>
          </Card>
        </Page>
      </Content>
    </>
  );
}
