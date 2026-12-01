import { Flex, Stack, styled } from 'leather-styles/jsx';

import { ApprovalCopyAction } from '../pattern/approval-rows';
import { ApprovalPanel } from '../pattern/approval-tray';

interface ContractRawTransactionProps {
  value: string;
}

export function ContractRawTransaction({ value }: ContractRawTransactionProps) {
  return (
    <Stack gap="space.02">
      <Flex alignItems="center" gap="space.02" justifyContent="space-between" wrap="wrap">
        <styled.h3 textStyle="label.03">Raw transaction</styled.h3>
        <ApprovalCopyAction
          value={value}
          caption={`${value.length / 2} bytes`}
          label="Copy raw transaction"
        />
      </Flex>
      <ApprovalPanel mono maxHeight="132px">
        {value}
      </ApprovalPanel>
    </Stack>
  );
}
