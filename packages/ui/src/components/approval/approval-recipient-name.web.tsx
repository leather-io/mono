import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { ErrorTriangleIcon } from '../../icons/error-triangle-icon.web';
import { Badge } from '../badge/badge.web';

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
  return (
    <Flex as="span" alignItems="center" gap="space.02" flexWrap="wrap" minWidth={0}>
      <styled.span textStyle="label.02" overflowWrap="anywhere" minWidth={0} unicodeBidi="isolate">
        {name.value}
      </styled.span>
      {name.kind === 'yours' && (
        <styled.span textStyle="label.02" fontWeight={400} color="ink.text-subdued" flexShrink={0}>
          · yours
        </styled.span>
      )}
      {name.kind === 'bns' && <Badge label="BNS name" variant="info" outlined flexShrink={0} />}
    </Flex>
  );
}

function ApprovalRecipientNameNotes({ name }: ApprovalRecipientNameProps) {
  if (!name.source && !name.caution) return null;
  return (
    <Stack gap="space.01">
      {name.source && (
        <styled.span textStyle="caption.02" color="ink.text-subdued" overflowWrap="anywhere">
          {name.source}
        </styled.span>
      )}
      {name.caution && (
        <Flex gap="space.01" alignItems="flex-start">
          <Box flexShrink={0} pt="2px" lineHeight={0}>
            <ErrorTriangleIcon variant="small" color="yellow.action-primary-default" />
          </Box>
          <styled.span
            textStyle="caption.01"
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
    <Stack gap="0">
      <ApprovalRecipientNameValue name={name} />
      <ApprovalRecipientNameNotes name={name} />
    </Stack>
  );
}
