import { type ComponentProps, useState } from 'react';

import { Box, Flex } from 'leather-styles/jsx';

import { ApprovalLedgerDevice, ApprovalOptionsProvider, Button } from '@leather.io/ui';

import { Section, Slot } from '../gallery-layout';
import { shellWidths } from './approval-gallery-fixtures';
import { SizeToolbar } from './size-toolbar';

type LedgerStage = ComponentProps<typeof ApprovalLedgerDevice>['stage'];

const ledgerStages: LedgerStage[] = [
  'connect',
  'locked',
  'opening-app',
  'chooser',
  'chooser-canceled',
  'checking',
  'policy',
  'device',
  'connected',
  'signed',
  'rejected',
  'disconnected',
  'wrong-device',
  'wrong-app',
  'busy',
  'outdated-app',
  'invalid-payload',
];

export function ApprovalLedgerGallery() {
  const [width, setWidth] = useState(shellWidths[0]);
  const [liveStage, setLiveStage] = useState<LedgerStage>('connect');

  return (
    <Section
      title="Approval Ledger device"
      note="The device picture and its fixed text for every stage, with the animation off. The live example runs the connection animation (not under reduced motion) and announces a stage change once."
    >
      <SizeToolbar width={width} onWidthChange={setWidth} />
      <Flex gap="space.06" flexWrap="wrap" alignItems="flex-start">
        <Slot label="Live example" width={width}>
          <Flex direction="column" gap="space.03" color="ink.text-primary">
            <Box bg="ink.background-primary" px="space.05" style={{ width }}>
              <ApprovalOptionsProvider>
                <ApprovalLedgerDevice stage={liveStage} />
              </ApprovalOptionsProvider>
            </Box>
            <Flex gap="space.02" flexWrap="wrap">
              {ledgerStages.map(stage => (
                <Button
                  key={stage}
                  size="sm"
                  variant={liveStage === stage ? 'solid' : 'outline'}
                  onClick={() => setLiveStage(stage)}
                >
                  {stage}
                </Button>
              ))}
            </Flex>
          </Flex>
        </Slot>
        <ApprovalOptionsProvider isSolo={false}>
          {ledgerStages.map(stage => (
            <Slot key={stage} label={stage} width={width}>
              <Box
                bg="ink.background-primary"
                color="ink.text-primary"
                px="space.05"
                style={{ width }}
              >
                <ApprovalLedgerDevice stage={stage} />
              </Box>
            </Slot>
          ))}
        </ApprovalOptionsProvider>
      </Flex>
    </Section>
  );
}
