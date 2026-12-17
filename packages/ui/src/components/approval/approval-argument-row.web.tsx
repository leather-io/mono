import type { ReactNode } from 'react';

import { Flex, Stack, styled } from 'leather-styles/jsx';

import { ApprovalIdentifier, ApprovalRow } from './approval-rows.web';

interface ApprovalArgumentField {
  key: string;
  value: string;
}

interface ApprovalArgument {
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
  const fields = argument.fields?.map((field, index) => (
    <Flex key={index} alignItems="baseline" gap="space.03">
      <styled.span
        textStyle="caption.01"
        color="ink.text-subdued"
        minWidth="12px"
        maxWidth="50%"
        flexShrink={0}
        overflowWrap="anywhere"
      >
        {field.key}
      </styled.span>
      <ApprovalIdentifier principal>{field.value}</ApprovalIdentifier>
    </Flex>
  ));
  return (
    <ApprovalRow
      label={argument.name}
      trailing={argument.type}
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
