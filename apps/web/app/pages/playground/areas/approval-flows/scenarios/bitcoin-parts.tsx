import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { AddressDisplayer } from '@leather.io/ui';

import {
  HandshakeLabelRow,
  HandshakeLabeledRow,
  HandshakeValueRow,
} from '../directions/handshake-primitives';
import { useApprovalDirection } from '../pattern/approval-direction';
import { ApprovalRow, ExactAmount } from '../pattern/approval-rows';
import { ApprovalSection } from '../pattern/approval-shell';
import { ApprovalStatusLabel } from '../pattern/approval-status-label';

export const depositAddress = 'bc1pmzfrwwndsqmk5yh69yjr5lfgfg4ev8c0tsc06e';

interface BitcoinChangeDetailsProps {
  address: string;
}

export function BitcoinChangeDetails({ address }: BitcoinChangeDetailsProps) {
  return (
    <ApprovalSection label="Details" divided collapsible summary="Change address">
      <ApprovalRow stacked label="Change address" value={<AddressDisplayer address={address} />} />
    </ApprovalSection>
  );
}

type LegTag = 'yours' | 'change' | 'external' | 'data';

const legTags = {
  yours: { label: 'Yours', tone: 'success' },
  change: { label: 'Change', tone: 'success' },
  external: { label: 'External', tone: 'neutral' },
  data: { label: 'Data', tone: 'info' },
} satisfies Record<LegTag, { label: string; tone: 'success' | 'neutral' | 'info' }>;

interface LegTagLabelProps {
  tag: LegTag;
}

function LegTagLabel({ tag }: LegTagLabelProps) {
  const { label, tone } = legTags[tag];
  return <ApprovalStatusLabel tone={tone}>{label}</ApprovalStatusLabel>;
}

interface PsbtLegRowProps {
  index: number;
  tag: LegTag;
  address: string;
  amount: string;
  caption?: string;
}

export function PsbtLegRow({ index, tag, address, amount, caption }: PsbtLegRowProps) {
  const isHandshake = useApprovalDirection()?.id === 'handshake';
  if (isHandshake) {
    return (
      <HandshakeLabeledRow py="space.02">
        <HandshakeLabelRow
          label={<LegTagLabel tag={tag} />}
          trailing={
            <styled.span textStyle="caption.01" color="ink.text-subdued">
              #{index}
            </styled.span>
          }
        />
        <HandshakeValueRow>
          <Stack gap="space.01" minWidth={0}>
            <styled.span textStyle="label.02">
              <ExactAmount value={amount} symbol="BTC" />
            </styled.span>
            {tag === 'data' ? (
              <styled.span textStyle="code">{address}</styled.span>
            ) : (
              <AddressDisplayer address={address} />
            )}
            {caption && (
              <styled.span textStyle="caption.01" color="ink.text-subdued">
                {caption}
              </styled.span>
            )}
          </Stack>
        </HandshakeValueRow>
      </HandshakeLabeledRow>
    );
  }
  return (
    <Flex gap="space.03" alignItems="flex-start" py="space.01">
      <Box width="72px" flexShrink={0} pt="2px">
        <LegTagLabel tag={tag} />
      </Box>
      <Stack gap="0" flex="1" minWidth={0} pt="3px">
        <Flex justifyContent="space-between" alignItems="baseline" gap="space.03">
          <styled.span textStyle="label.03" color="ink.text-subdued">
            #{index}
          </styled.span>
          <styled.span textStyle="label.03" flexShrink={0}>
            <ExactAmount value={amount} symbol="BTC" />
          </styled.span>
        </Flex>
        {tag === 'data' ? (
          <styled.span textStyle="code">{address}</styled.span>
        ) : (
          <AddressDisplayer address={address} />
        )}
        {caption && (
          <styled.span textStyle="caption.01" color="ink.text-subdued">
            {caption}
          </styled.span>
        )}
      </Stack>
    </Flex>
  );
}
