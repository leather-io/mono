import type { ReactNode } from 'react';

import { Flex, Stack, styled } from 'leather-styles/jsx';

import { useApprovalDirection } from './approval-direction';
import { ApprovalIdentifier } from './approval-rows';
import { approvalFieldPaddingStyle, approvalSpacingValue } from './approval-spacing';

interface ApprovalArgumentField {
  key: string;
  value: string;
}

export interface ApprovalArgument {
  name: string;
  type: string;
  value?: string;
  fields?: ApprovalArgumentField[];
  decoded?: ReactNode;
}

interface ApprovalArgumentRowProps {
  argument: ApprovalArgument;
}

export function ApprovalArgumentRow({ argument }: ApprovalArgumentRowProps) {
  const isHandshake = useApprovalDirection()?.id === 'handshake';
  return (
    <Stack
      gap="space.01"
      py="space.02"
      style={
        isHandshake
          ? { ...approvalFieldPaddingStyle, rowGap: approvalSpacingValue('compact') }
          : undefined
      }
    >
      <Flex justifyContent="space-between" alignItems="baseline" gap="space.03">
        <styled.span textStyle="label.03">{argument.name}</styled.span>
        <styled.span textStyle="caption.01" color="ink.text-subdued" flexShrink={0}>
          {argument.type}
        </styled.span>
      </Flex>
      {argument.value && (
        <Flex justifyContent="space-between" alignItems="baseline" gap="space.03">
          <ApprovalIdentifier principal>{argument.value}</ApprovalIdentifier>
          {argument.decoded && (
            <styled.span textStyle="caption.01" color="ink.text-subdued" flexShrink={0}>
              {argument.decoded}
            </styled.span>
          )}
        </Flex>
      )}
      {argument.fields?.map(field => (
        <Flex key={field.key} alignItems="baseline" gap="space.03">
          <styled.span textStyle="caption.01" color="ink.text-subdued" width="12px" flexShrink={0}>
            {field.key}
          </styled.span>
          <ApprovalIdentifier principal>{field.value}</ApprovalIdentifier>
        </Flex>
      ))}
    </Stack>
  );
}
