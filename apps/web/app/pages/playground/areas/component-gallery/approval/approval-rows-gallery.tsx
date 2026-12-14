import { type ComponentProps } from 'react';

import { Flex } from 'leather-styles/jsx';

import {
  ApprovalArgumentRow,
  ApprovalContractRow,
  ApprovalCopyAction,
  ApprovalExactAmount,
  ApprovalIdentifier,
  ApprovalRow,
  ApprovalRowAction,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  galleryContractId,
  galleryTxId,
  hostileContractId,
  longUnbroken,
  rowSlotWidths,
} from './approval-gallery-fixtures';

const galleryArguments: ComponentProps<typeof ApprovalArgumentRow>['argument'][] = [
  {
    name: 'amount',
    type: 'uint',
    value: 'u1000000000',
    decoded: <ApprovalExactAmount value="1,000.000000" symbol="STX" />,
  },
  { name: 'recipient', type: 'principal', value: galleryContractId },
  { name: 'memo', type: 'optional', value: 'none' },
  {
    name: 'route',
    type: 'tuple',
    fields: [
      { key: 'a', value: `${galleryAddress}.token-wstx` },
      { key: 'b', value: `${galleryAddress}.token-abtc` },
    ],
  },
];

const hostileArguments: ComponentProps<typeof ApprovalArgumentRow>['argument'][] = [
  {
    name: `long_argument_name_${longUnbroken}`,
    type: `(tuple (${'very-long-type-'.repeat(8)} uint))`,
    value: longUnbroken,
    decoded: longUnbroken,
  },
  { name: 'override', type: 'string-ascii', value: 'safe\u202Etxet desrever' },
  { name: 'zero\u200Bwidth', type: 'buff', value: '0x00\u200B\u200Bff\nsecond line' },
  { name: '', type: '', value: '' },
  { name: 'spaces', type: 'string-ascii', value: 'a          b' },
  { name: 'spaces', type: 'string-ascii', value: '       ' },
  { name: 'markup', type: 'string-ascii', value: '<img src=x onerror=alert(1)>' },
  { name: 'trailing dot', type: 'principal', value: 'Pay bob.' },
  {
    name: 'fields',
    type: 'tuple',
    fields: [{ key: `key_${longUnbroken}`, value: `${galleryAddress}.${longUnbroken}` }],
  },
];

export function ApprovalRowsGallery() {
  return (
    <Section
      title="Approval rows"
      note="Plain rows, contract and argument rows, row actions, copy and exact amounts from @leather.io/ui, at four widths."
    >
      <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Rows at ${width}`}>
            <Flex direction="column" style={{ width }}>
              <ApprovalRow
                label="Network"
                value="Stacks mainnet"
                caption={['Chain ID 1', 'Set by the app']}
              />
              <ApprovalRow
                label="Amount"
                value={<ApprovalExactAmount value="0.00100000" symbol="BTC" />}
              />
              <ApprovalRow
                label="Paying from"
                value="Native SegWit"
                caption="3 coins"
                action={<ApprovalRowAction label="Edit sources" />}
                onAction={() => undefined}
              />
              <ApprovalRow
                label="No handler"
                value="Plain row"
                action={<ApprovalRowAction label="Edit" />}
              />
              <ApprovalRow
                label="Transaction ID"
                value={<ApprovalIdentifier>{galleryTxId}</ApprovalIdentifier>}
                action={<ApprovalCopyAction value={galleryTxId} label="Copy transaction ID" />}
              />
              <ApprovalCopyAction
                value={galleryTxId}
                caption="base64 · 1,234 bytes"
                label="Copy raw transaction"
              />
              <ApprovalContractRow
                label="Contract"
                contractId={galleryContractId}
                caption="recognised by Leather"
              />
              <ApprovalRow
                label="Contract"
                value={<ApprovalIdentifier principal>{galleryContractId}</ApprovalIdentifier>}
              />
              {galleryArguments.map((argument, index) => (
                <ApprovalArgumentRow key={index} argument={argument} />
              ))}
            </Flex>
          </Slot>
        ))}
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Hostile text at ${width}`}>
            <Flex direction="column" style={{ width }}>
              <ApprovalRow
                label={longUnbroken}
                value={longUnbroken}
                caption={[longUnbroken, 'second line']}
                action={<ApprovalRowAction label="Edit" />}
                onAction={() => undefined}
              />
              <ApprovalRow
                label="Amount"
                value={<ApprovalExactAmount value={`1${'0'.repeat(60)}.5000`} symbol="TOKEN" />}
              />
              <ApprovalRow
                label="Identifier"
                value={<ApprovalIdentifier>{longUnbroken}</ApprovalIdentifier>}
                action={<ApprovalCopyAction value={longUnbroken} />}
              />
              <ApprovalRow label="Empty" value="" />
              <ApprovalContractRow
                label="Contract"
                contractId={hostileContractId}
                caption="recognised by Leather"
              />
              <ApprovalContractRow label="No name" contractId={galleryAddress} />
              {hostileArguments.map((argument, index) => (
                <ApprovalArgumentRow key={index} argument={argument} />
              ))}
            </Flex>
          </Slot>
        ))}
      </Flex>
    </Section>
  );
}
