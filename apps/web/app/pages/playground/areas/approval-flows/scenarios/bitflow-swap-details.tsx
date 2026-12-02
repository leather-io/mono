import type { ReactNode } from 'react';

import { Stack, styled } from 'leather-styles/jsx';

import { Badge } from '@leather.io/ui';

import { type ApprovalArgument, ApprovalArgumentRow } from '../pattern/approval-argument-row';
import { truncateMiddle } from '../pattern/approval-format';
import { ApprovalIdentifier, ApprovalRow, ExactAmount } from '../pattern/approval-rows';
import { ApprovalSection } from '../pattern/approval-shell';
import { approvalCompactRowsStyle, approvalSectionGapStyle } from '../pattern/approval-spacing';
import { ContractRawTransaction } from './contract-raw-transaction';
import { account1, contracts } from './fixtures';

const swapRawTransaction =
  '00000000010400a46ff88886c2ef9762d970b4d2c63678835bd39d000000000000002a0000000000000bb80001c3f1a09e7d2b4c8e5f6a1b3d9e0f2c4a6b8d1e3f5a7c9b0d2e4f6a8c1b3d5e7f9a0b2c4d6e8f1a3b5c7d9e0f2a4b6c8d1e3f5a7b9c0d2e4f6a8b1c3d5e7f9a0b030200000002000216a46ff88886c2ef9762d970b4d2c63678835bd39d01000000003b9aca000103140f2cd2f1b54f8a3e8e9f7b4c6a1d3e2f5a6b7c8d1778796b2d706f6f6c2d736274632d7374782d762d312d3114e4c5b8f1a2d3c4b5a6978877665544332211ffee0a736274632d746f6b656e0a736274632d746f6b656e0300000000000b371802140f2cd2f1b54f8a3e8e9f7b4c6a1d3e2f5a6b7c8d1578796b2d737761702d68656c7065722d762d312d330d737761702d68656c7065722d6100000005010000000000000000000000003b9aca0001000000000000000000000000000b3718090c00000002016106140f2cd2f1b54f8a3e8e9f7b4c6a1d3e2f5a6b7c8d0f746f6b656e2d7374782d762d312d3201620614e4c5b8f1a2d3c4b5a6978877665544332211ffee0a736274632d746f6b656e0c00000001016106140f2cd2f1b54f8a3e8e9f7b4c6a1d3e2f5a6b7c8d1778796b2d706f6f6c2d736274632d7374782d762d312d31';

const swapArguments: ApprovalArgument[] = [
  {
    name: 'amount',
    value: 'u1000000000',
    type: 'uint',
    decoded: <ExactAmount value="1,000.000000" symbol="STX" />,
  },
  {
    name: 'min-received',
    value: 'u735000',
    type: 'uint',
    decoded: <ExactAmount value="0.00735000" symbol="sBTC" />,
  },
  { name: 'provider', value: 'none', type: 'optional' },
  {
    name: 'swap-tokens',
    type: 'tuple',
    fields: [
      { key: 'a', value: 'SM1793C4R5PZ4NS4VQ4WMP7SKKYVH8JZEWSZ9HCCR.token-stx-v-1-2' },
      { key: 'b', value: contracts.sbtcToken },
    ],
  },
  {
    name: 'swap-pools',
    type: 'tuple',
    fields: [
      { key: 'a', value: 'SM1793C4R5PZ4NS4VQ4WMP7SKKYVH8JZEWSZ9HCCR.xyk-pool-sbtc-stx-v-1-1' },
    ],
  },
];

interface DetailGroupProps {
  label: string;
  children: ReactNode;
}

function DetailGroup({ label, children }: DetailGroupProps) {
  return (
    <Stack gap="0">
      <styled.h3 textStyle="label.03" color="ink.text-subdued">
        {label}
      </styled.h3>
      {children}
    </Stack>
  );
}

export function BitflowSwapDetails() {
  return (
    <ApprovalSection
      label="Details"
      divided
      collapsible
      summary="Post conditions, call, raw transaction"
    >
      <Stack style={{ ...approvalSectionGapStyle, ...approvalCompactRowsStyle }} py="space.02">
        <DetailGroup label="Post conditions">
          <ApprovalRow
            label="Mode"
            value={<Badge label="Strict" textColor="primary" />}
            caption="Sent as deny"
          />
          <ApprovalRow
            label="You send, exactly"
            value={<ExactAmount value="1,000.000000" symbol="STX" />}
            caption={truncateMiddle(account1.address, 4)}
          />
          <ApprovalRow
            label="Contract sends, at least"
            value={<ExactAmount value="0.00735000" symbol="sBTC" />}
            caption="xyk-pool-sbtc-stx-v-1-1"
          />
        </DetailGroup>
        <DetailGroup label="Call">
          <ApprovalRow
            stacked
            label="Contract"
            value={<ApprovalIdentifier principal>{contracts.bitflowSwap}</ApprovalIdentifier>}
          />
          <ApprovalRow
            label="Function"
            value={<ApprovalIdentifier>swap-helper-a</ApprovalIdentifier>}
          />
        </DetailGroup>
        <DetailGroup label="Arguments">
          {swapArguments.map(argument => (
            <ApprovalArgumentRow key={argument.name} argument={argument} />
          ))}
        </DetailGroup>
        <DetailGroup label="Transaction">
          <ApprovalRow label="Nonce" value="42" caption="Next for Account 1" />
          <ApprovalRow
            label="Fee"
            value={<ExactAmount value="0.003000" symbol="STX" />}
            caption="3,000 µSTX"
          />
        </DetailGroup>
        <ContractRawTransaction value={swapRawTransaction} />
      </Stack>
    </ApprovalSection>
  );
}
