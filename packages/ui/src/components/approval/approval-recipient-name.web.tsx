import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { ApprovalInfoBadge } from './approval-info-badge.web';

type ApprovalRecipientNameKind = 'bns' | 'yours';

export interface ApprovalRecipientName {
  value: string;
  kind: ApprovalRecipientNameKind;
  source?: string;
  caution?: string;
}

interface ApprovalRecipientNameProps {
  name: ApprovalRecipientName;
}

function ApprovalRecipientNameValue({ name }: ApprovalRecipientNameProps) {
  const value = (
    <styled.span textStyle="label.02" overflowWrap="anywhere" minWidth={0} unicodeBidi="isolate">
      {name.value}
    </styled.span>
  );

  if (name.kind === 'bns') {
    const caution = name.caution?.trim();
    const detail = [caution, name.source?.trim()].filter(Boolean).join(' ');
    return (
      <styled.span textStyle="label.02" minWidth={0} paddingInlineEnd="4em">
        {value}
        <styled.span
          display="inline-flex"
          verticalAlign="top"
          alignItems="center"
          height="1lh"
          paddingInlineStart="space.01"
          marginInlineEnd="-4em"
        >
          <ApprovalInfoBadge label="BNS" variant={caution ? 'warning' : 'info'} detail={detail} />
        </styled.span>
      </styled.span>
    );
  }

  return (
    <Flex as="span" alignItems="center" gap="space.01" flexWrap="wrap" minWidth={0}>
      {value}
      <styled.span textStyle="label.02" fontWeight={400} color="ink.text-subdued" flexShrink={0}>
        · yours
      </styled.span>
    </Flex>
  );
}

function ApprovalRecipientNameNotes({ name }: ApprovalRecipientNameProps) {
  if (name.kind === 'bns') return null;
  const { source } = name;
  if (!source && !name.caution) return null;
  return (
    <Stack gap="0">
      {source && (
        <styled.span textStyle="caption.02" color="ink.text-subdued" overflowWrap="anywhere">
          {source}
        </styled.span>
      )}
      {name.caution && (
        <Flex gap="space.01" alignItems="flex-start">
          <Box flexShrink={0} pt="2px" lineHeight={0}>
            <ErrorTriangleIcon
              variant="small"
              width={12}
              height={12}
              aria-hidden
              color="yellow.action-primary-default"
            />
          </Box>
          <styled.span
            textStyle="caption.02"
            color="ink.text-primary"
            minWidth={0}
            overflowWrap="anywhere"
          >
            {name.caution}
          </styled.span>
        </Flex>
      )}
    </Stack>
  );
}

export function ApprovalRecipientNameBlock({ name }: ApprovalRecipientNameProps) {
  return (
    <Stack gap="0" minHeight="36px" justifyContent="center">
      <ApprovalRecipientNameValue name={name} />
      <ApprovalRecipientNameNotes name={name} />
    </Stack>
  );
}
