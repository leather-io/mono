import { type ComponentProps, useState } from 'react';

import { Flex, styled } from 'leather-styles/jsx';

import {
  ApprovalAccountCard,
  ApprovalAccountPicker,
  ApprovalChoice,
  ApprovalChoiceList,
  ApprovalDetailGroup,
  ApprovalDetailGroups,
  ApprovalFeeIcon,
  ApprovalFingerprint,
  ApprovalIdentifier,
  ApprovalRequesterIcon,
  ApprovalRow,
  ApprovalSigners,
  ApprovalSwitchRow,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  galleryBitcoinAddress,
  galleryContractId,
  galleryFingerprint,
  gallerySigners,
  longUnbroken,
  rowSlotWidths,
  softwareAccount,
} from './approval-gallery-fixtures';

const hostileSigners: ComponentProps<typeof ApprovalSigners>['signers'] = [
  { name: longUnbroken, device: 'ledger', status: 'signed', detail: longUnbroken },
  { name: 'Member\u202E dengiS', device: 'mobile', status: 'declined' },
  { name: 'Signed', device: 'extension', status: 'waiting', detail: 'Signed\u202E dengiS' },
  { name: '', device: 'ledger', status: 'declined' },
];

export function ApprovalControlsGallery() {
  const [choiceValue, setChoiceValue] = useState('standard');
  const [hostileChoiceValue, setHostileChoiceValue] = useState('long');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isProtectedOn, setIsProtectedOn] = useState(false);
  const [isAppSwitchOn, setIsAppSwitchOn] = useState(true);
  const [isTestnetOn, setIsTestnetOn] = useState(false);
  const [isHostileSwitchOn, setIsHostileSwitchOn] = useState(false);
  return (
    <Section
      title="Approval controls and details"
      note="Choice list, switch row, account picker (pressable and plain card), detail groups, fingerprint and signer panel from @leather.io/ui, at 360px and 280px."
    >
      <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Controls at ${width}`}>
            <Flex direction="column" gap="space.03" style={{ width }}>
              <ApprovalChoiceList
                label="Fee speed"
                value={choiceValue}
                onValueChange={setChoiceValue}
              >
                <ApprovalChoice
                  value="app"
                  label="App’s fee"
                  avatar={<ApprovalRequesterIcon origin="https://app.leather.io" />}
                  caption="Set by app"
                  amount={{ value: '0.004500', symbol: 'STX' }}
                  amountCaption="< $0.01"
                />
                <ApprovalChoice
                  value="standard"
                  label="Standard"
                  icon={<ApprovalFeeIcon speed="standard" />}
                  caption="Estimated by Leather"
                  amount={{ value: '0.003000', symbol: 'STX' }}
                  amountCaption="< $0.01"
                />
                <ApprovalChoice
                  value="custom"
                  label="Custom"
                  icon={<ApprovalFeeIcon speed="custom" />}
                  caption="Set your own fee"
                >
                  <styled.p textStyle="caption.01" color="ink.text-subdued">
                    Shown only while this choice is selected.
                  </styled.p>
                </ApprovalChoice>
                <ApprovalChoice
                  value="other"
                  label="This transfer"
                  caption={['Proposed by Member 2', 'Yours makes 2 of 2.']}
                />
              </ApprovalChoiceList>
              <ApprovalSwitchRow
                title="Let this send use protected coins"
                caption="Only if they hold nothing you want to keep"
                isChecked={isProtectedOn}
                onCheckedChange={setIsProtectedOn}
              />
              <ApprovalSwitchRow
                icon={<ApprovalRequesterIcon origin="https://app.leather.io" />}
                title="app.leather.io"
                caption="On Account 1 · on at first"
                isChecked={isAppSwitchOn}
                onCheckedChange={setIsAppSwitchOn}
              />
              <ApprovalSwitchRow
                title="Use Testnet"
                isChecked={isTestnetOn}
                onCheckedChange={setIsTestnetOn}
              />
              <ApprovalAccountPicker
                account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                bitcoinAddress={galleryBitcoinAddress}
                isConnected
                isOpen={isPickerOpen}
                onChange={() => setIsPickerOpen(isOpen => !isOpen)}
              />
              <ApprovalAccountCard
                account={{ ...softwareAccount, name: 'Account 2', address: galleryAddress }}
              />
              <ApprovalDetailGroups>
                <ApprovalDetailGroup label="Call">
                  <ApprovalRow
                    label="Contract"
                    value={<ApprovalIdentifier principal>{galleryContractId}</ApprovalIdentifier>}
                  />
                  <ApprovalRow
                    label="Function"
                    value={<ApprovalIdentifier>stake</ApprovalIdentifier>}
                  />
                </ApprovalDetailGroup>
                <ApprovalDetailGroup label="Transaction">
                  <ApprovalRow label="Nonce" value="42" />
                  <ApprovalRow label="Network" value="Mainnet" />
                </ApprovalDetailGroup>
              </ApprovalDetailGroups>
              <ApprovalFingerprint
                label="Transaction hash"
                value={galleryFingerprint}
                caption="Worked out by Leather from the transaction, the same for every signer."
              />
              <ApprovalSigners
                required={3}
                signers={gallerySigners}
                caption="Any 3 of 5 signatures make it ready to broadcast."
              />
            </Flex>
          </Slot>
        ))}
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Hostile controls at ${width}`}>
            <Flex direction="column" gap="space.03" style={{ width }}>
              <ApprovalChoiceList
                label={longUnbroken}
                value={hostileChoiceValue}
                onValueChange={setHostileChoiceValue}
              >
                <ApprovalChoice
                  value="long"
                  label={longUnbroken}
                  icon={<ApprovalFeeIcon speed="fast" />}
                  caption={[longUnbroken, longUnbroken]}
                  amount={{ value: `1${'0'.repeat(60)}.5000`, symbol: longUnbroken }}
                  amountCaption={longUnbroken}
                >
                  <styled.p textStyle="caption.01" color="ink.text-subdued" overflowWrap="anywhere">
                    {longUnbroken}
                  </styled.p>
                </ApprovalChoice>
                <ApprovalChoice
                  value="reversed"
                  label={`Standard\u202E eerf`}
                  amount={{ value: '1.500000', symbol: `\u202EXTS 000,1` }}
                  amountCaption="$1.00"
                />
              </ApprovalChoiceList>
              <ApprovalSwitchRow
                title={longUnbroken}
                caption={longUnbroken}
                isChecked={isHostileSwitchOn}
                onCheckedChange={setIsHostileSwitchOn}
              />
              <ApprovalAccountPicker
                account={{ ...softwareAccount, name: longUnbroken, address: longUnbroken }}
                bitcoinAddress={longUnbroken}
                isConnected
                isOpen={false}
                onChange={() => undefined}
              />
              <ApprovalAccountCard
                account={{
                  ...softwareAccount,
                  name: `Savings\u202E detcennoC`,
                  address: `SP2J\u202E6ZY4`,
                }}
                bitcoinAddress="bc1q    ar0s"
              />
              <ApprovalAccountCard account={{ ...softwareAccount, name: '', address: '' }} />
              <ApprovalDetailGroups>
                <ApprovalDetailGroup label={longUnbroken}>
                  <ApprovalRow label={longUnbroken} value={longUnbroken} />
                  <ApprovalRow label="Second" value={longUnbroken} />
                </ApprovalDetailGroup>
                <ApprovalDetailGroup label="Second group">
                  <ApprovalRow label="Only row" value="1" />
                </ApprovalDetailGroup>
              </ApprovalDetailGroups>
              <ApprovalFingerprint
                label={longUnbroken}
                value={`${galleryFingerprint}${galleryFingerprint.toUpperCase()}9c4`}
                caption={longUnbroken}
              />
              <ApprovalFingerprint label="Not hex" value={`9c41 e7b2\u202Ed05a`} />
              <ApprovalFingerprint label="Message hash" value="" />
              <ApprovalSigners required={2} signers={hostileSigners} caption={longUnbroken} />
              <ApprovalSigners required={9} signers={gallerySigners} />
              <ApprovalSigners required={Number.NaN} signers={gallerySigners} />
            </Flex>
          </Slot>
        ))}
      </Flex>
    </Section>
  );
}
