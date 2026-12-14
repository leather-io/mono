import { type ComponentProps, useRef, useState } from 'react';

import { Box, Flex } from 'leather-styles/jsx';

import {
  ApprovalExactAmount,
  ApprovalFeePicker,
  ApprovalFeeRow,
  ApprovalFooter,
  ApprovalHeader,
  ApprovalOptionsProvider,
  ApprovalQueueBar,
  ApprovalSection,
  ApprovalShell,
  Button,
} from '@leather.io/ui';

import { galleryAddress } from '../gallery-addresses';
import { Section, Slot } from '../gallery-layout';
import {
  footerTotal,
  hostileOrigin,
  longUnbroken,
  shellHeights,
  shellMainnet,
  shellWidths,
  softwareAccount,
} from './approval-gallery-fixtures';
import { SizeToolbar } from './size-toolbar';

type QueueFeeOptions = ComponentProps<typeof ApprovalFeePicker>['options'];

const queueFeeOptions: QueueFeeOptions = [
  {
    id: 'slow',
    speed: 'slow',
    label: 'Slow',
    amount: { value: '0.001000', symbol: 'STX' },
    fiat: '< $0.01',
    caption: 'About 30 min',
  },
  {
    id: 'standard',
    speed: 'standard',
    label: 'Standard',
    amount: { value: '0.003000', symbol: 'STX' },
    fiat: '< $0.01',
    caption: 'About 10 min',
  },
  {
    id: 'fast',
    speed: 'fast',
    label: 'Fast',
    amount: { value: '9.000000', symbol: 'STX' },
    fiat: '$7.31',
    caption: 'About 1 min',
    disabledReason: 'Not enough STX in Account 1',
  },
];

const queueHostileFeeOptions: QueueFeeOptions = [
  {
    id: 'standard',
    speed: 'standard',
    label: `Standard\u202E ${longUnbroken}`,
    amount: { value: longUnbroken, symbol: '\u202EXTS' },
    fiat: longUnbroken,
    caption: longUnbroken,
  },
  {
    id: 'fast',
    speed: 'fast',
    label: 'Fast',
    amount: { value: '9.000000', symbol: 'STX' },
    disabledReason: longUnbroken,
  },
];

const queueOrigins = [
  'https://app.bitflow.finance',
  'https://app.bitflow.finance',
  'https://gamma.io',
];

function readQueueSiteChange(index: number) {
  const current = queueOrigins[index - 1];
  const earlier = queueOrigins.slice(0, index - 1);
  if (index < 2 || current === undefined || earlier.includes(current)) return undefined;
  return { earlierCount: earlier.length, earlierOrigin: earlier[0] };
}

export function ApprovalQueueGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [height, setHeight] = useState(shellHeights[0]);
  const [index, setIndex] = useState(1);
  const [fee, setFee] = useState('standard');
  const [draftFee, setDraftFee] = useState('standard');
  const [isFeeOpen, setIsFeeOpen] = useState(false);
  const [isHostile, setIsHostile] = useState(false);
  const feeTriggerRef = useRef<HTMLButtonElement>(null);
  const options = isHostile ? queueHostileFeeOptions : queueFeeOptions;
  const shownFee = queueFeeOptions.find(option => option.id === fee) ?? queueFeeOptions[1];
  const origin = queueOrigins[index - 1] ?? '';
  const requestKey = `queue:${index}:${fee}`;

  return (
    <Section
      title="Approval fee picker and queue"
      note="A shell with a queue bar above its header and a fee picker tray. Moving through the queue and applying a fee both change the footer's requestKey. The Fast option is unavailable. Beside it: queue bars at the ends, with a new site, with unreadable sites and with a bad position."
    >
      <SizeToolbar
        width={width}
        height={height}
        onWidthChange={setWidth}
        onHeightChange={setHeight}
      >
        <Button
          size="sm"
          variant={isHostile ? 'solid' : 'outline'}
          onClick={() => setIsHostile(current => !current)}
        >
          Hostile fee options
        </Button>
      </SizeToolbar>
      <ApprovalOptionsProvider isSolo={false}>
        <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
          <Slot label="Queue and fee picker">
            <Box style={{ width, height }}>
              <ApprovalShell
                title={`Send 500\u00A0STX`}
                overlay={
                  isFeeOpen && (
                    <ApprovalFeePicker
                      options={options}
                      value={draftFee}
                      returnFocusRef={feeTriggerRef}
                      onValueChange={setDraftFee}
                      onApply={id => {
                        setFee(id);
                        setIsFeeOpen(false);
                      }}
                      onDismiss={() => setIsFeeOpen(false)}
                    />
                  )
                }
                header={
                  <>
                    <ApprovalQueueBar
                      index={index}
                      total={queueOrigins.length}
                      origin={origin}
                      siteChange={readQueueSiteChange(index)}
                      onPrevious={() => setIndex(current => Math.max(1, current - 1))}
                      onNext={() => setIndex(current => Math.min(queueOrigins.length, current + 1))}
                      onRejectAll={() => undefined}
                    />
                    <ApprovalHeader
                      requester={{ origin, connection: 'connected' }}
                      account={{ ...softwareAccount, name: 'Account 1', address: galleryAddress }}
                      network={shellMainnet}
                    />
                  </>
                }
                footer={
                  <ApprovalFooter
                    requestKey={requestKey}
                    primaryLabel="Approve"
                    total={footerTotal}
                    onPrimaryClick={() => undefined}
                    onSecondaryClick={() => undefined}
                  />
                }
              >
                <ApprovalSection label="Network">
                  <ApprovalFeeRow
                    amount={
                      <ApprovalExactAmount
                        value={shownFee?.amount?.value ?? ''}
                        symbol={shownFee?.amount?.symbol ?? ''}
                      />
                    }
                    fiat={shownFee?.fiat}
                    speed={shownFee?.speed}
                    caption={shownFee?.label}
                    editTriggerRef={feeTriggerRef}
                    onEdit={() => {
                      setDraftFee(fee);
                      setIsFeeOpen(true);
                    }}
                  />
                </ApprovalSection>
              </ApprovalShell>
            </Box>
          </Slot>
          <Slot label="Queue bars: ends, new site, unreadable sites, bad position" width={width}>
            <Flex direction="column" gap="space.03">
              <ApprovalQueueBar
                index={1}
                total={1}
                origin={queueOrigins[0] ?? ''}
                onPrevious={() => undefined}
                onNext={() => undefined}
              />
              <ApprovalQueueBar
                index={12}
                total={12}
                origin="https://gamma.io"
                siteChange={{ earlierCount: 11 }}
                onPrevious={() => undefined}
                onNext={() => undefined}
                onRejectAll={() => undefined}
              />
              <ApprovalQueueBar
                index={2}
                total={3}
                origin={hostileOrigin}
                siteChange={{ earlierCount: 1, earlierOrigin: `https://${longUnbroken}.example` }}
                onPrevious={() => undefined}
                onNext={() => undefined}
                onRejectAll={() => undefined}
              />
              <ApprovalQueueBar
                index={4}
                total={3}
                origin={queueOrigins[0] ?? ''}
                onPrevious={() => undefined}
                onNext={() => undefined}
              />
            </Flex>
          </Slot>
        </Flex>
      </ApprovalOptionsProvider>
    </Section>
  );
}
