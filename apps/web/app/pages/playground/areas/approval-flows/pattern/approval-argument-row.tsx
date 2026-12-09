import type { ReactNode } from 'react';

import { Flex, Stack, styled } from 'leather-styles/jsx';

import { useApprovalDirection } from './approval-direction';
import { ApprovalIdentifier, ApprovalRow } from './approval-rows';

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

function argumentValue(type: string, value: string) {
  if (type === 'optional' && value === 'none') return 'None';
  if (type === 'uint' && /^u[0-9]+$/.test(value)) return value.slice(1);
  if (type === 'int' && /^-?[0-9]+$/.test(value)) return value;
  return <ApprovalIdentifier principal={type === 'principal'}>{value}</ApprovalIdentifier>;
}

export function ApprovalArgumentRow({ argument }: ApprovalArgumentRowProps) {
  const isHandshake = useApprovalDirection()?.id === 'handshake';
  const fields = argument.fields?.map(field => (
    <Flex key={field.key} alignItems="baseline" gap="space.03">
      <styled.span textStyle="caption.01" color="ink.text-subdued" minWidth="12px" flexShrink={0}>
        {field.key}
      </styled.span>
      <ApprovalIdentifier principal>{field.value}</ApprovalIdentifier>
    </Flex>
  ));
  if (isHandshake) {
    return (
      <ApprovalRow
        label={argument.name}
        action={argument.type}
        value={
          <Stack gap="space.01" minWidth={0}>
            {argument.value !== undefined && argumentValue(argument.type, argument.value)}
            {fields}
          </Stack>
        }
        caption={argument.decoded}
      />
    );
  }
  return (
    <Stack gap="space.01" py="space.02">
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
      {fields}
    </Stack>
  );
}
