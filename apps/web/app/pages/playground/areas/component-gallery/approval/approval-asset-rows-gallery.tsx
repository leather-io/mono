import { Flex } from 'leather-styles/jsx';

import {
  ApprovalAccountAvatar,
  ApprovalAssetRow,
  ApprovalExactAmount,
  ApprovalFeeIcon,
  ApprovalFeeRow,
  ApprovalRecipientRow,
  ApprovalRequesterIcon,
  LockIcon,
  StxAvatarIcon,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  feeSpeeds,
  hostileRecipientNames,
  hostileSymbols,
  longUnbroken,
  rowSlotWidths,
  softwareAccount,
} from './approval-gallery-fixtures';

const galleryEstimateSource = {
  name: 'Simulation',
  explanation: 'Leather simulated this transaction using the current chain state.',
};

export function ApprovalAssetRowsGallery() {
  return (
    <Section
      title="Approval asset, fee and recipient rows"
      note="Asset rows (out, in, estimated, updated), fee rows (editable, locked, footnote, default estimate, set by app) and recipient rows (name, no name, context, no address) from @leather.io/ui, at 360px and 280px."
    >
      <Slot label="ApprovalFeeIcon: four speeds">
        <Flex gap="space.03" alignItems="center">
          {feeSpeeds.map((speed, index) => (
            <ApprovalFeeIcon key={index} speed={speed} />
          ))}
          <ApprovalFeeIcon />
          <ApprovalFeeIcon speed="fast" size={24} />
        </Flex>
      </Slot>
      <Flex
        mt="space.05"
        gap="space.06"
        flexWrap="wrap"
        alignItems="flex-start"
        color="ink.text-primary"
      >
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Value rows at ${width}`}>
            <Flex direction="column" gap="space.03" style={{ width }}>
              <ApprovalAssetRow
                icon={<StxAvatarIcon size="md" />}
                label="You send"
                direction="out"
                qualifier="Exactly"
                amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
                fiat="$406.20"
              />
              <ApprovalAssetRow
                icon={<StxAvatarIcon size="md" />}
                label="You receive"
                qualifier="At least"
                isSetByApp
                amount={<ApprovalExactAmount value="1,200.000000" symbol="STX" />}
                fiat="$974.88"
                direction="in"
              />
              <ApprovalAssetRow
                icon={<StxAvatarIcon size="md" />}
                label="You receive"
                qualifier="At least"
                isSetByApp
                amount={<ApprovalExactAmount value="1,187.420000" symbol="STX" />}
                fiat="$964.66"
                direction="in"
                estimateSource={galleryEstimateSource}
              />
              <ApprovalAssetRow
                icon={<StxAvatarIcon size="md" />}
                label="You send"
                direction="out"
                qualifier="Exactly"
                amount={<ApprovalExactAmount value="510.000000" symbol="STX" />}
                fiat="$414.32"
                updated="The amount was 500.000000 STX a moment ago."
              />
              <ApprovalAssetRow
                icon={<StxAvatarIcon size="md" />}
                label="Stays with you"
                direction="neutral"
                amount={<ApprovalExactAmount value="40.000000" symbol="STX" />}
                fiat="$32.50"
              />
              <ApprovalFeeRow
                amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                fiat="< $0.01"
                speed="standard"
                caption="Standard · about 10 min"
                onEdit={() => undefined}
              />
              <ApprovalFeeRow
                amount={<ApprovalExactAmount value="0.004500" symbol="STX" />}
                fiat="< $0.01"
                icon={<LockIcon variant="small" color="ink.text-subdued" />}
                caption={[
                  'Locked · 19 sat/vB · part of You send',
                  'Leather signs the trade as the app built it',
                ]}
              />
              <ApprovalFeeRow
                amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                fiat="< $0.01"
                speed="standard"
                caption="Standard"
                footnote="The fee is paid in STX from this account."
                updated="The fee was 0.002000 STX."
                onEdit={() => undefined}
              />
              <ApprovalFeeRow
                amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                speed="standard"
                caption="Standard"
                footnote="The app set this fee. You cannot change it."
                updated="The fee was 0.002000 STX."
              />
              <ApprovalFeeRow
                amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                fiat="< $0.01"
                caption={['Default estimate', 'Leather couldn’t get a live estimate.']}
                updated="The fee was 0.002000 STX."
                onEdit={() => undefined}
              />
              <ApprovalFeeRow
                amount={<ApprovalExactAmount value="0.003000" symbol="STX" />}
                icon={<ApprovalRequesterIcon origin="https://app.leather.io" />}
                isSetByApp
              />
              <ApprovalRecipientRow
                address={galleryAddress}
                name={{
                  value: 'alice.btc',
                  kind: 'bns',
                  source: 'Leather used BNS to look up the recipient’s address.',
                  caution: 'The owner changed 3 days ago.',
                }}
              />
              <ApprovalRecipientRow
                address={galleryAddress}
                name={{ value: 'Savings', kind: 'yours', source: 'One of your accounts' }}
                context={{ status: 'clear', label: 'Your account' }}
                avatar={<ApprovalAccountAvatar account={softwareAccount} />}
              />
              <ApprovalRecipientRow address={galleryAddress} />
              <ApprovalRecipientRow
                label="Into"
                address={galleryAddress}
                context={{ status: 'neutral', label: 'New recipient' }}
                caption={['First transfer to this address', 'Check it with the recipient']}
              />
              <ApprovalRecipientRow
                address={galleryAddress}
                context={{ status: 'caution', label: 'Lookalike' }}
              />
            </Flex>
          </Slot>
        ))}
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Hostile value rows at ${width}`}>
            <Flex direction="column" gap="space.03" style={{ width }}>
              <ApprovalAssetRow
                icon={<StxAvatarIcon size="md" />}
                label={`You send ${longUnbroken}`}
                direction="out"
                qualifier={`Exactly, ${longUnbroken}`}
                amount={<ApprovalExactAmount value={`1${'0'.repeat(60)}.5000`} symbol="TOKEN" />}
                fiat={longUnbroken}
                updated={longUnbroken}
              />
              <ApprovalAssetRow
                icon={<StxAvatarIcon size="md" />}
                label="You receive"
                qualifier={longUnbroken}
                amount={longUnbroken}
                fiat={longUnbroken}
                direction="in"
                estimateSource={{ name: longUnbroken, explanation: longUnbroken }}
              />
              <ApprovalFeeRow
                label={longUnbroken}
                amount={longUnbroken}
                fiat={longUnbroken}
                caption={[longUnbroken, longUnbroken]}
                footnote={longUnbroken}
                updated={longUnbroken}
                onEdit={() => undefined}
              />
              {hostileSymbols.map((symbol, index) => (
                <ApprovalAssetRow
                  key={index}
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  qualifier="Exactly"
                  amount={<ApprovalExactAmount value="1.500000" symbol={symbol} />}
                  fiat="$1.00"
                />
              ))}
              <ApprovalFeeRow
                amount={<ApprovalExactAmount value="0.004500" symbol="STX" />}
                fiat="< $0.01"
                caption={`Fast\u202E · about 5 min ago`}
              />
              {hostileRecipientNames.map((name, index) => (
                <ApprovalRecipientRow key={index} address={galleryAddress} name={name} />
              ))}
              <ApprovalRecipientRow
                label={longUnbroken}
                address={longUnbroken}
                context={{ status: 'caution', label: longUnbroken }}
                caption={[longUnbroken, longUnbroken]}
              />
              <ApprovalRecipientRow address={`${galleryAddress}.${'pool-'.repeat(30)}v2`} />
              <ApprovalRecipientRow
                address=""
                name={{ value: 'alice.btc', kind: 'bns' }}
                context={{ status: 'clear', label: 'Your account' }}
                caption="SP2J…9EJ7 · checked by Leather"
              />
            </Flex>
          </Slot>
        ))}
      </Flex>
    </Section>
  );
}
