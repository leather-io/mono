import { type ComponentProps, useState } from 'react';

import { Box, Flex } from 'leather-styles/jsx';

import { ApprovalFooter, ApprovalRecipientRow, Button } from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  type FooterAcknowledged,
  footerStatement,
  footerTotal,
  hostileOrigin,
  hostileSymbols,
  longUnbroken,
  rowSlotWidths,
} from './approval-gallery-fixtures';

type FooterEntry = Extract<
  NonNullable<ComponentProps<typeof ApprovalFooter>['confirmation']>,
  { mode: 'retype' }
>['entry'];

type FooterStage = 'ready' | 'warned' | 'blocked' | 'busy';

const footerStages: FooterStage[] = ['ready', 'warned', 'blocked', 'busy'];

const footerHighlight = { start: 16, length: 4 };

export function ApprovalFooterGallery() {
  const [footerStage, setFooterStage] = useState<FooterStage>('ready');
  const [footerAcknowledged, setFooterAcknowledged] = useState<FooterAcknowledged>();
  const [staticAcknowledged, setStaticAcknowledged] = useState<FooterAcknowledged>();
  const [hostileAcknowledged, setHostileAcknowledged] = useState<FooterAcknowledged>();
  const [footerEntry, setFooterEntry] = useState<FooterEntry>();
  const [hostileEntry, setHostileEntry] = useState<FooterEntry>();
  return (
    <Section
      title="Approval footer and highlighted address"
      note="ApprovalFooter in every state, the look-alike highlight on the recipient row from @leather.io/ui, at 360px and 280px. The first footer in each slot follows the state buttons."
    >
      <Flex
        gap="space.03"
        flexWrap="wrap"
        alignItems="center"
        mb="space.05"
        color="ink.text-primary"
      >
        {footerStages.map(stage => (
          <Button
            key={stage}
            size="sm"
            variant={footerStage === stage ? 'solid' : 'outline'}
            onClick={() => setFooterStage(stage)}
          >
            {stage}
          </Button>
        ))}
      </Flex>
      <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start" color="ink.text-primary">
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Footer at ${width}`}>
            <Flex direction="column" gap="space.07" style={{ width }}>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Approve"
                  total={footerTotal}
                  isBusy={footerStage === 'busy'}
                  blockedReason={
                    footerStage === 'blocked'
                      ? 'Switch networks in the app to continue.'
                      : undefined
                  }
                  confirmation={
                    footerStage === 'ready'
                      ? undefined
                      : {
                          mode: 'acknowledge',
                          statement: footerStatement,
                          acknowledged: footerAcknowledged,
                          onAcknowledgedChange: setFooterAcknowledged,
                        }
                  }
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Approve"
                  total={footerTotal}
                  confirmation={{
                    mode: 'acknowledge',
                    statement: footerStatement,
                    acknowledged: staticAcknowledged,
                    onAcknowledgedChange: setStaticAcknowledged,
                  }}
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Confirm"
                  total={{ ...footerTotal, priced: 'Priced 1 min ago' }}
                  reversibility="replaceable"
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Approve"
                  confirmation={{ mode: 'hold', holdLabel: 'Hold to approve' }}
                  total={{
                    label: 'Listed total',
                    amount: { value: '1,500.003000', symbol: 'STX' },
                  }}
                  hint="Unlisted transfers are not counted."
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <Box pb="space.06">
                  <ApprovalRecipientRow
                    address={galleryAddress}
                    addressHighlight={footerHighlight}
                    context={{ status: 'caution', label: 'Lookalike' }}
                    caption="You haven’t sent to this address before"
                  />
                </Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Send"
                  confirmation={{
                    mode: 'retype',
                    prompt: 'Type the highlighted characters from the address',
                    value: galleryAddress,
                    start: footerHighlight.start,
                    length: footerHighlight.length,
                    entry: footerEntry,
                    onEntryChange: setFooterEntry,
                  }}
                  total={footerTotal}
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Sign"
                  secondaryLabel="Reject"
                  total={{ label: 'Leaving', amount: { value: '0.00021000', symbol: 'BTC' } }}
                  blockedReason="Leather won’t sign an input it can’t verify."
                  reversibility="signed-copy"
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Sign"
                  isBusy
                  total={{
                    amount: [
                      { value: '0.01003000', symbol: 'sBTC' },
                      { value: '0.003000', symbol: 'STX' },
                    ],
                    fiat: '$1,101.07',
                  }}
                  secondaryTotal={{
                    label: 'Locked, stays in your account',
                    amount: { value: '5,000.000000', symbol: 'STX' },
                  }}
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Sign on Ledger"
                  isPrimaryDisabled
                  hint="Unlock your Ledger to continue."
                  reversibility="proposal"
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  primaryLabel="Cancel transaction"
                  secondaryLabel="Close"
                  primaryIntent="danger"
                  reversibility="cycle-end"
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  isSingle
                  primaryLabel="Close"
                  reversibility="signed-copy"
                  outcome="Nothing moves until it is broadcast."
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
              <Box>
                <ApprovalFooter
                  requestKey="gallery"
                  isSingle
                  isBusy
                  primaryLabel="Continue on Ledger"
                  secondaryLabel="Close"
                  onPrimaryClick={() => undefined}
                  onSecondaryClick={() => undefined}
                />
              </Box>
            </Flex>
          </Slot>
        ))}
        {rowSlotWidths.map(width => (
          <Slot key={width} label={`Hostile footer at ${width}`}>
            <Flex direction="column" gap="space.07" style={{ width }}>
              <ApprovalFooter
                requestKey="gallery"
                primaryLabel={longUnbroken}
                secondaryLabel={longUnbroken}
                total={{
                  label: longUnbroken,
                  amount: { value: '1,000', symbol: hostileSymbols[0] },
                  fiat: longUnbroken,
                  priced: longUnbroken,
                }}
                secondaryTotal={{
                  label: longUnbroken,
                  amount: { value: '9'.repeat(60), symbol: longUnbroken },
                }}
                hint={longUnbroken}
                outcome={`${hostileOrigin} gets the signed transaction and can send it later.`}
                confirmation={{
                  mode: 'acknowledge',
                  statement: `${hostileOrigin} ${longUnbroken}`,
                  acknowledged: hostileAcknowledged,
                  onAcknowledgedChange: setHostileAcknowledged,
                }}
                onPrimaryClick={() => undefined}
                onSecondaryClick={() => undefined}
              />
              <ApprovalFooter
                requestKey="gallery"
                primaryLabel="Approve this request for a very long action name"
                secondaryLabel="Discard both of them"
                blockedReason={`${hostileOrigin} ${longUnbroken}`}
                onPrimaryClick={() => undefined}
                onSecondaryClick={() => undefined}
              />
              <ApprovalFooter
                requestKey="gallery"
                primaryLabel="Sign"
                blockedReason=" "
                onPrimaryClick={() => undefined}
                onSecondaryClick={() => undefined}
              />
              <ApprovalFooter
                requestKey="gallery"
                primaryLabel="Send"
                confirmation={{
                  mode: 'retype',
                  prompt: longUnbroken,
                  value: galleryAddress,
                  start: 60,
                  length: 4,
                  entry: hostileEntry,
                  onEntryChange: setHostileEntry,
                }}
                onPrimaryClick={() => undefined}
                onSecondaryClick={() => undefined}
              />
              <ApprovalFooter
                requestKey="gallery"
                primaryLabel="Send"
                confirmation={{
                  mode: 'retype',
                  prompt: longUnbroken,
                  value: galleryAddress,
                  start: footerHighlight.start,
                  length: footerHighlight.length,
                  entry: hostileEntry,
                  onEntryChange: setHostileEntry,
                }}
                onPrimaryClick={() => undefined}
                onSecondaryClick={() => undefined}
              />
              <ApprovalFooter
                requestKey="gallery"
                primaryLabel="Approve"
                confirmation={{ mode: 'hold', holdLabel: longUnbroken }}
                onPrimaryClick={() => undefined}
                onSecondaryClick={() => undefined}
              />
              <ApprovalFooter
                requestKey="gallery"
                isSingle
                primaryLabel={longUnbroken}
                onPrimaryClick={() => undefined}
                onSecondaryClick={() => undefined}
              />
              <ApprovalRecipientRow
                address={galleryAddress}
                addressHighlight={{ start: 60, length: 4 }}
              />
              <ApprovalRecipientRow
                address={`${galleryAddress}.pool-v2`}
                addressHighlight={footerHighlight}
              />
            </Flex>
          </Slot>
        ))}
      </Flex>
    </Section>
  );
}
