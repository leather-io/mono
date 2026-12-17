import { useState } from 'react';

import { Box, Flex } from 'leather-styles/jsx';

import {
  ApprovalFooter,
  ApprovalGroup,
  ApprovalHeader,
  ApprovalLegRow,
  ApprovalOptionsProvider,
  ApprovalSection,
  ApprovalShell,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  galleryBitcoinAddress,
  longUnbroken,
  shellHeights,
  shellMainnet,
  shellSite,
  shellWidths,
  softwareAccount,
} from './approval-gallery-fixtures';
import { SizeToolbar } from './size-toolbar';

const legTaprootAddress = 'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297';

const legLongAddress = `bc1p${'qpzry9x8gf2tvdw0s3jn54khce6mua7l'.repeat(3).slice(0, 86)}`;

const legManyCount = 200;

export function ApprovalLegGallery() {
  const [width, setWidth] = useState(shellWidths[0]);

  return (
    <Section
      title="Approval Bitcoin leg rows"
      note="One input or output of a Bitcoin transaction: a send with change, a PSBT with flagged legs, hostile legs, and a shell holding 200 legs."
    >
      <SizeToolbar width={width} onWidthChange={setWidth} />
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Send with change" width={width}>
            <Box bg="ink.background-primary" color="ink.text-primary" style={{ width }}>
              <ApprovalSection label="Inputs">
                <ApprovalGroup>
                  <ApprovalLegRow
                    side="input"
                    index={0}
                    owner="yours"
                    address={galleryBitcoinAddress}
                    amount={{ value: '0.00600000', symbol: 'BTC' }}
                  />
                  <ApprovalLegRow
                    side="input"
                    index={1}
                    owner="yours"
                    address={galleryBitcoinAddress}
                    amount={{ value: '0.00400000', symbol: 'BTC' }}
                  />
                </ApprovalGroup>
              </ApprovalSection>
              <ApprovalSection label="Outputs">
                <ApprovalGroup>
                  <ApprovalLegRow
                    side="output"
                    index={0}
                    owner="external"
                    address={legTaprootAddress}
                    amount={{ value: '0.00750000', symbol: 'BTC' }}
                    caption="Recipient 1 of 1"
                  />
                  <ApprovalLegRow
                    side="output"
                    index={1}
                    owner="change"
                    address={galleryBitcoinAddress}
                    amount={{ value: '0.00240000', symbol: 'BTC' }}
                    caption="Native SegWit change"
                  />
                </ApprovalGroup>
              </ApprovalSection>
            </Box>
          </Slot>
          <Slot label="PSBT with flagged legs" width={width}>
            <Box bg="ink.background-primary" color="ink.text-primary" style={{ width }}>
              <ApprovalSection label="Inputs">
                <ApprovalGroup>
                  <ApprovalLegRow
                    side="input"
                    index={0}
                    owner="yours"
                    address={galleryBitcoinAddress}
                    flags={['unverified']}
                  />
                  <ApprovalLegRow
                    side="input"
                    index={1}
                    owner="yours"
                    address={galleryBitcoinAddress}
                    amount={{ value: '0.00000546', symbol: 'BTC' }}
                    flags={['inscription-or-rune']}
                  />
                  <ApprovalLegRow
                    side="input"
                    index={2}
                    owner="external"
                    address={legTaprootAddress}
                    amount={{ value: '0.00010000', symbol: 'BTC' }}
                    caption="Signed by its owner"
                  />
                </ApprovalGroup>
              </ApprovalSection>
              <ApprovalSection label="Outputs">
                <ApprovalGroup>
                  <ApprovalLegRow
                    side="output"
                    index={0}
                    owner="yours"
                    address={legTaprootAddress}
                    amount={{ value: '0.00010000', symbol: 'BTC' }}
                    caption="A script that includes your key"
                    flags={['script-path']}
                  />
                  <ApprovalLegRow
                    side="output"
                    index={1}
                    script="unreadable"
                    amount={{ value: '0.00120000', symbol: 'BTC' }}
                  />
                  <ApprovalLegRow
                    side="output"
                    index={2}
                    script="data"
                    amount={{ value: '0.00000000', symbol: 'BTC' }}
                    caption="Data only, no bitcoin"
                  />
                </ApprovalGroup>
              </ApprovalSection>
            </Box>
          </Slot>
          <Slot label="Hostile legs" width={width}>
            <Box bg="ink.background-primary" color="ink.text-primary" style={{ width }}>
              <ApprovalSection label="Outputs">
                <ApprovalGroup>
                  <ApprovalLegRow
                    side="output"
                    index={0}
                    owner="external"
                    address={legLongAddress}
                    amount={{ value: '20999999.97690000', symbol: 'BTC' }}
                    caption={`Yours ${galleryBitcoinAddress}`}
                  />
                  <ApprovalLegRow
                    side="output"
                    index={123456789}
                    owner="external"
                    address={`bc1q\u202E${longUnbroken}`}
                    amount={{ value: longUnbroken, symbol: '\u202ECTB' }}
                    caption={longUnbroken}
                    flags={['script-path', 'inscription-or-rune']}
                  />
                  <ApprovalLegRow
                    side="output"
                    index={-1}
                    owner="change"
                    address=""
                    amount={{ value: '0.00000001', symbol: 'BTC' }}
                  />
                </ApprovalGroup>
              </ApprovalSection>
            </Box>
          </Slot>
          <Slot label="200 inputs in a shell">
            <Box style={{ width, height: shellHeights[0] }}>
              <ApprovalShell
                title="Sign a transaction"
                header={
                  <ApprovalHeader
                    requester={shellSite}
                    account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                    network={shellMainnet}
                  />
                }
                footer={
                  <ApprovalFooter
                    requestKey="leg-gallery"
                    primaryLabel="Sign"
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <ApprovalSection label="Inputs">
                  <ApprovalGroup>
                    {Array.from({ length: legManyCount }, (_, index) => (
                      <ApprovalLegRow
                        key={index}
                        side="input"
                        index={index}
                        owner="yours"
                        address={galleryBitcoinAddress}
                        amount={{ value: '0.00000600', symbol: 'BTC' }}
                      />
                    ))}
                  </ApprovalGroup>
                </ApprovalSection>
              </ApprovalShell>
            </Box>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}
