import { Flex } from 'leather-styles/jsx';

import { Button, Caption } from '@leather.io/ui';

import type { ScreenProps } from '../../../../shared/exploration/exploration-config';
import { PrototypeAside } from '../../../../shared/exploration/prototype-aside';
import { PrototypeTarget } from '../../../../shared/exploration/prototype-target';
import { stayOnPage } from '../../shared/fixtures';
import {
  LedgerApproveSheet,
  type LedgerDeviceDetail,
  LedgerRejectedSheet,
} from '../../shared/ledger-screens';

export type LedgerSheetStep = 'approve' | 'approved' | 'rejected';
export type LedgerOperation = 'stx' | 'btc' | 'stx-commitment' | 'btc-commitment';

interface OperationContent {
  description?: string;
  details?: LedgerDeviceDetail[];
}

const commitmentHash = '3b8e5f0a2c7d91e46a1f0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e';
const firstHashPageLength = 34;

const operations: Record<LedgerOperation, OperationContent> = {
  stx: {},
  btc: {
    details: [
      { title: 'Input 1', value: '1310000 sats' },
      { title: 'Output 1', value: '1250000 sats' },
      { title: 'Output 2', value: '58308 sats' },
    ],
  },
  'stx-commitment': {
    description: 'Sign structured data on your Ledger',
    details: [
      { title: 'Chain ID', value: 'u1' },
      { title: 'Name', value: 'leather-multisig-proposal-v1' },
      { title: 'Version', value: '1' },
      { title: 'Message hash [1/2]', value: commitmentHash.slice(0, firstHashPageLength) },
      { title: 'Message hash [2/2]', value: commitmentHash.slice(firstHashPageLength) },
    ],
  },
  'btc-commitment': {
    details: [
      { title: 'Input 1', value: '0 sats' },
      { title: 'Output 1', value: '0 sats' },
    ],
  },
};

const deviceScreenText: Record<LedgerSheetStep, string> = {
  approve: 'Approve?',
  approved: 'Approved',
  rejected: 'Rejected',
};

interface LedgerDeviceProps {
  step: LedgerSheetStep | undefined;
  onApprove(): void;
  onReject(): void;
}

export function LedgerDevice({ step, onApprove, onReject }: LedgerDeviceProps) {
  const waiting = step === 'approve';
  return (
    <PrototypeAside>
      <Flex
        direction="column"
        alignItems="center"
        gap="space.02"
        opacity={step ? 1 : 0.4}
        data-ledger-device={step ?? 'idle'}
      >
        <Flex
          alignItems="center"
          gap="space.03"
          p="space.02"
          borderWidth="1px"
          borderStyle="solid"
          borderColor="ink.border-default"
          borderRadius="lg"
          bg="ink.background-secondary"
        >
          <PrototypeTarget id="ledger-reject">
            <Button variant="outline" size="sm" disabled={!waiting} onClick={onReject}>
              Reject
            </Button>
          </PrototypeTarget>
          <Flex
            alignItems="center"
            justifyContent="center"
            width="104px"
            height="32px"
            borderWidth="1px"
            borderStyle="solid"
            borderColor="ink.border-default"
            borderRadius="xs"
            bg="ink.background-primary"
            color="ink.text-primary"
            textStyle="caption.01"
            aria-live="polite"
          >
            {step ? deviceScreenText[step] : 'Ledger'}
          </Flex>
          <PrototypeTarget id="ledger-approve">
            <Button variant="outline" size="sm" disabled={!waiting} onClick={onApprove}>
              Approve
            </Button>
          </PrototypeTarget>
        </Flex>
        <Caption>Simulated device, not part of the design</Caption>
      </Flex>
    </PrototypeAside>
  );
}

interface LedgerSheetProps extends Pick<ScreenProps, 'frame'> {
  step: LedgerSheetStep;
  operation: LedgerOperation;
  onClose(): void;
}

export function LedgerSheet({ frame, step, operation, onClose }: LedgerSheetProps) {
  if (step === 'rejected') return <LedgerRejectedSheet frame={frame} onClose={onClose} />;
  const approved = step === 'approved';
  return (
    <LedgerApproveSheet
      frame={frame}
      {...operations[operation]}
      approved={approved}
      onClose={approved ? stayOnPage : onClose}
    />
  );
}
