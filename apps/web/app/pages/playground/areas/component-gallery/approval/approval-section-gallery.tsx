import { useState } from 'react';

import { Box, Flex, styled } from 'leather-styles/jsx';

import {
  ApprovalAssetRow,
  ApprovalContractRow,
  ApprovalCopyAction,
  ApprovalDetailGroup,
  ApprovalDetailGroups,
  ApprovalExactAmount,
  ApprovalFeeRow,
  ApprovalFooter,
  ApprovalGuarantee,
  ApprovalHeader,
  ApprovalIdentifier,
  ApprovalNote,
  ApprovalOptionsProvider,
  ApprovalPanel,
  ApprovalRecipientRow,
  ApprovalRow,
  ApprovalRowAction,
  ApprovalSection,
  ApprovalShell,
  ApprovalSigners,
  ApprovalSwitchRow,
  StxAvatarIcon,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  footerTotal,
  galleryContractId,
  gallerySigners,
  galleryTxId,
  hostileContractId,
  longUnbroken,
  shellHeights,
  shellMainnet,
  shellSite,
  shellWidths,
  softwareAccount,
  trayMessage,
} from './approval-gallery-fixtures';
import { SizeToolbar } from './size-toolbar';

const sectionHostileTitle = `Details\u202E tnuoccA ${longUnbroken}`;

export function ApprovalSectionGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [height, setHeight] = useState(shellHeights[0]);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isHostileOpen, setIsHostileOpen] = useState(true);
  const [isProtectedOn, setIsProtectedOn] = useState(false);

  return (
    <Section
      title="Approval section"
      note="One full screen built from sections: movements with a limit and a recipient, controls, a panel, signers and one collapsible section. Beside it: a swap, a weak limit, a hidden heading, a level 3 heading and hostile titles."
    >
      <SizeToolbar
        width={width}
        height={height}
        onWidthChange={setWidth}
        onHeightChange={setHeight}
      />
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Full screen">
            <Box style={{ width, height }}>
              <ApprovalShell
                title={`Send 500\u00a0STX`}
                header={
                  <ApprovalHeader
                    requester={shellSite}
                    account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="section-gallery"
                    primaryLabel="Approve"
                    total={footerTotal}
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <ApprovalSection label="What moves">
                  <ApprovalAssetRow
                    icon={<StxAvatarIcon size="md" />}
                    label="You send"
                    direction="out"
                    qualifier="Exactly"
                    amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
                    fiat="$406.20"
                    updated="The amount was 480 STX a moment ago."
                  />
                  <ApprovalGuarantee kind="strict">
                    Nothing else can leave your account.
                  </ApprovalGuarantee>
                  <ApprovalRecipientRow
                    address={galleryAddress}
                    name={{ value: 'Savings', kind: 'yours', source: 'One of your accounts' }}
                  />
                </ApprovalSection>
                <ApprovalSection label="Network">
                  <ApprovalFeeRow
                    amount={<ApprovalExactAmount value="0.002100" symbol="STX" />}
                    fiat="< $0.01"
                    speed="standard"
                    caption="Standard"
                    onEdit={() => undefined}
                  />
                  <ApprovalSwitchRow
                    title="Let this send use protected coins"
                    caption="Only if they hold nothing you want to keep"
                    isChecked={isProtectedOn}
                    onCheckedChange={setIsProtectedOn}
                  />
                  <ApprovalNote>Fees go to the network, not to Leather.</ApprovalNote>
                </ApprovalSection>
                <ApprovalSection label="Message">
                  <ApprovalPanel>{trayMessage}</ApprovalPanel>
                </ApprovalSection>
                <ApprovalSection
                  label="Signers"
                  trailing={<styled.span textStyle="label.03">3 of 5 must sign</styled.span>}
                >
                  <ApprovalSigners
                    required={3}
                    signers={gallerySigners}
                    caption="Any 3 of 5 signatures make it ready to broadcast."
                  />
                </ApprovalSection>
                <ApprovalSection
                  label="Details"
                  summary="Nonce 42 · Mainnet"
                  isOpen={isDetailsOpen}
                  onToggle={() => setIsDetailsOpen(isOpen => !isOpen)}
                >
                  <ApprovalDetailGroups>
                    <ApprovalDetailGroup label="Call">
                      <ApprovalContractRow label="Contract" contractId={galleryContractId} />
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
                </ApprovalSection>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Swap, limits, headings, hostile titles" width={width}>
            <Box bg="ink.background-primary" color="ink.text-primary">
              <ApprovalSection label="What moves" isSwap>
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
                  direction="in"
                  qualifier="At least"
                  isSetByApp
                  amount={<ApprovalExactAmount value="1,187.420000" symbol="STX" />}
                  fiat="$964.66"
                />
                <ApprovalGuarantee kind="strict">
                  Nothing else can leave your account.
                </ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection label="Two sends">
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  amount={<ApprovalExactAmount value="500.000000" symbol="STX" />}
                />
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="You send"
                  direction="out"
                  amount={<ApprovalExactAmount value="12.000000" symbol="STX" />}
                />
                <ApprovalGuarantee kind="strict">
                  Nothing else can leave your account.
                </ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection label="Stays the same" isHeadingHidden>
                <ApprovalGuarantee kind="unrestricted">
                  The contract can move any of your tokens.
                </ApprovalGuarantee>
                <ApprovalAssetRow
                  icon={<StxAvatarIcon size="md" />}
                  label="Stake"
                  direction="neutral"
                  amount={<ApprovalExactAmount value="1,200.000000" symbol="STX" />}
                />
                <ApprovalGuarantee kind="staking" isStandalone>
                  Your STX stay in your account while locked.
                </ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection
                label="Request"
                headingLevel={3}
                trailing={<ApprovalCopyAction value={galleryTxId} caption="64 bytes" />}
              >
                <ApprovalRow label="Nonce" value="42" />
                <ApprovalContractRow label="Contract" contractId={hostileContractId} />
                <ApprovalRow
                  label="Policy"
                  value="2 of 3"
                  action={<ApprovalRowAction label="View" />}
                  onAction={() => undefined}
                />
              </ApprovalSection>
              <ApprovalSection
                label={sectionHostileTitle}
                trailing={<styled.span textStyle="label.03">{longUnbroken}</styled.span>}
              >
                <ApprovalRow label="Memo" value={longUnbroken} />
              </ApprovalSection>
              <ApprovalSection
                label={sectionHostileTitle}
                summary={longUnbroken}
                isOpen={isHostileOpen}
                onToggle={() => setIsHostileOpen(isOpen => !isOpen)}
              >
                <ApprovalRow label="Memo" value={longUnbroken} />
                <ApprovalGuarantee kind="final">Outputs cannot change.</ApprovalGuarantee>
              </ApprovalSection>
              <ApprovalSection label="Empty">{null}</ApprovalSection>
            </Box>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}
